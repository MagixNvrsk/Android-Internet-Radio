# Agent instructions — Android Internet Radio

## Назначение
Развивать отдельное нативное Android-приложение Internet Radio, package `ru.magix.internetradio`. Не смешивать его с MagixRadio ESP32, PhotoFrame или Fusebox. Работать последовательно, без ожидания подтверждения после каждого этапа. Сначала изучать код, затем вносить небольшие проверяемые изменения.

## Технологии
- Kotlin, Kotlin DSL, Gradle 8.x, AGP 8.x, JDK 17.
- compileSdk/targetSdk 34; требуемый minSdk 15.
- AndroidX/AppCompat с проверкой minSdk прямых и транзитивных зависимостей.
- MVVM, Repository/DataSource, coroutines + Flow, Retrofit/OkHttp, Room.
- MediaPlayer допустим для поддержки старых API, если ExoPlayer не подходит; решение документировать.
- Русский и английский интерфейс; строки — в ресурсах.
- Архив `InternetRadio-v0.2.zip` сохранять. Рабочий Gradle-проект — в `src/`.
- Отдельный Expo/React Native прототип находится в `prototype-expo/`. Использовать его только как reference для дизайна и сценариев; не переносить его зависимости в Kotlin-приложение и не считать его совместимым с Android 4.

## Требования к приложению

### Каталог
- M3U: `https://de1.api.radio-browser.info/m3u/stations/bycountry/Russia`.
- JSON fallback: `https://de1.api.radio-browser.info/json/stations/search?country=Russia&order=clickcount&reverse=true&hidebroken=true&limit=500`.
- Зеркала de1/nl1/at1 с fallback.
- EXTINF parser: tvg-id, group-title, tvg-logo, duration; пропуск пустых URL и дубликатов.
- Кэш 24 часа, обновление свайпом, offline fallback, SAF импорт M3U.
- Поиск по имени/тегам, сортировка, понятные сетевые ошибки.

### Данные
- Room: stations, history (последние 50), favorites, groups, settings.
- Миграции без потери пользовательских данных.

### Плеер
- Foreground Service, MediaPlayer/подходящий backend, уведомление play/pause/stop.
- MediaSessionCompat/MediaStyle, metadata, Bluetooth/media buttons.
- AudioFocus, AUDIO_BECOMING_NOISY, reconnect до 5 попыток с exponential backoff.
- MP3/AAC/AAC+ в рамках возможностей системных декодеров; WakeLock только при buffering и с timeout.
- Автоподключение к последней станции по настройке; корректное освобождение ресурсов.

### Визуализаторы и UI
- Четыре Canvas режима: FFT spectrum, waveform oscilloscope, circular, particles.
- Android Visualizer, permission RECORD_AUDIO с объяснением; честно маркированный demo fallback.
- Целевой ориентир около 30 FPS, контроль нагрузки и API guards для API 15.
- Список станций с favicon, поиск/сортировка, избранное с группами, история, экран плеера с metadata/controls.
- Светлая/тёмная/системная темы, адаптивность и доступность.
- Sleep timer с fade последних 30 секунд, Equalizer, LoudnessEnhancer только API 19+, запись эфира (MediaStore API 29+, legacy ветка ранее), RemoteViews widget.

## Что уже есть в v0.2
По составу архива и его техническому README (наличие не означает end-to-end проверку):
- Gradle-проект: AGP 8.5.2, Gradle 8.7, Kotlin 1.9.24, Java target 17; min/target/compile SDK 15/34/34.
- MainActivity, Manifest, RU/EN ресурсы, темы.
- Radio Browser API, M3U parser, JSON fallback, зеркала, repository, cache, SAF import.
- Room: станции, история, избранное, группы, настройки; миграция 1→2.
- MVVM ViewModel/StateFlow и ServiceLocator.
- MediaPlayer foreground service, media button receiver, notification/MediaSession, AudioFocus/noisy route, reconnect.
- Очередь станций, запись потока, Canvas visualizer с четырьмя режимами и demo fallback.
- Favicon loader, RemoteViews widget, sleep timer, equalizer.
- Unit-тесты M3U parser.

Перед изменениями проверять конкретные реализации в `src/app/src/main/java/`; README не заменяет code review.

## Что осталось сделать

### P0 — сборка
1. В `src/gradle/wrapper/` отсутствует `gradle-wrapper.jar`. Добавить официальный JAR, чтобы локальные `./gradlew` и `gradlew.bat` работали без обходных путей.
2. Проверить workflow **Native Android APK**: он устанавливает Gradle 8.7 напрямую, Android SDK 34 и выполняет `gradle assembleDebug test` из `src/`. Исправить найденные ошибки компиляции/ресурсов/зависимостей.
3. Проверить workflow **Expo Prototype Android APK** отдельно; он собирает только reference-прототип из `prototype-expo/`, не Android 4 приложение.
4. Проверить minSdk транзитивных зависимостей. Если зависимость требует API выше 15 — подобрать совместимую версию или заменить. Декларация minSdk сама по себе не доказывает совместимость.
5. Проверить runtime permissions и foreground-service поведение на API 26/28/29/31/33/34.

### P0 — воспроизведение
1. Проверить play/pause/stop, смену станции, выход из приложения, notification и lock screen.
2. Проверить reconnect и stop/смену станции во время reconnect.
3. Проверить AudioFocus, звонки, Bluetooth, проводную гарнитуру и отключение наушников.
4. Проверить реальные MP3/AAC/AAC+ URL, redirects, headers и долгие потоки.
5. Проверить metadata, освобождение MediaPlayer, audio effects, WakeLock и callbacks.

### P1 — каталог и БД
1. Протестировать все зеркала, HTTPS/HTTP fallback, JSON fallback и offline cache.
2. Расширить parser tests: BOM, CRLF/LF, кавычки/запятые, Unicode, отсутствующие атрибуты, URL query, повреждённые строки.
3. Проверить cache TTL, пустой ответ, ошибки сервера, повторное обновление.
4. Проверить SAF import, отмену выбора и повторный импорт.
5. Проверить Room миграции и сохранность данных.

### P1 — visualizer/UI/функции
1. Проверить привязку Visualizer к активной audio session и освобождение при смене потока.
2. Проверить реальные FFT/waveform данные, RECORD_AUDIO grant/deny, demo fallback и устройства без эффекта.
3. Проверить FPS на слабом Android 4.x; проверить поворот, большие шрифты и темы.
4. Проверить sleep timer/fade/cancel, Equalizer на разных OEM, запись/прерывание/место/разрешения, widget после reboot/update.
5. Проверить автоподключение и отключение этой настройки.

### P2 — выпуск
- UI polish и onboarding разрешений.
- Repository/Room/Service и instrumentation tests.
- Пользовательская инструкция и скриншоты.
- Release build, versioning, changelog.
- Android TV — отдельный backlog, не блокировать основной релиз.

## Перенос дизайна Expo → Kotlin (ветка ui/port-expo-design)

Эталон интерфейса: `prototype-expo/`. Expo остаётся только визуальным/UX-образцом; зависимости React Native не добавлять в нативный APK.

### Уже перенесено
- Hi-Fi цветовые токены для светлой и тёмной темы: графитовый фон, янтарный акцент, зелёный индикатор сигнала, контрастные поверхности.
- Новый экран каталога: фирменная шапка, статус каталога, поле поиска, жанровые чипы, Hi-Fi подборка станций от 192 kbps, сортировка и карточки станций с favicon/жанром/кодеком/битрейтом.
- Нижняя панель разделов и компактный мини-плеер.
- Карточки избранного и истории в едином стиле; вместо стандартного списка открывается прокручиваемый экран с обложками станций.
- Экран настроек переработан в карточный интерфейс с выбором темы, автоподключением, усилением, визуализатором, эквалайзером и действиями каталога.
- Окно плеера оформлено в Hi-Fi палитре с крупной обложкой/визуализатором и стилизованными действиями.
- Стили карточек и ресурсы цветов синхронизированы с Expo tokens.

### Осталось перенести/проверить
- Довести экран PlayerModal до точного соответствия Expo: единая композиция обложки/визуализатора, крупные транспортные кнопки и компактные панели действий.
- Сверить функциональность нижней навигации с Expo: активное состояние разделов и переходы без лишних диалогов.
- Сверить тексты и размеры на узких экранах, проверить длинные кириллические названия и крупный системный шрифт.
- Проверить runtime на API 15: новые визуальные API должны быть защищены проверками SDK.
- Не считать дизайн-перенос завершённым до сборки APK и визуальной проверки на устройстве/эмуляторе.

## Известные ограничения
- GitHub Actions: нативный debug APK и unit-тесты успешно собраны в запусках [48392701614](https://github.com/MagixNvrsk/Android-Internet-Radio/actions/runs/48392701614) и [48393139286](https://github.com/MagixNvrsk/Android-Internet-Radio/actions/runs/48393139286); артефакт `internet-radio-native-debug` доступен до 23.12.2026. Следующие запуски после последних изменений workflow ещё проверяются.
- Expo workflow прошёл npm ci, Expo dependency alignment, TypeScript check, Expo Doctor и prebuild; Gradle APK build на момент последней проверки ещё выполнялся.
- В workflow нативного проекта Gradle запускается напрямую из-за отсутствующего wrapper JAR.
- API 15 и API 34 эмуляторы/устройства не проверялись.
- TLS на старых прошивках зависит от системных CA и MediaPlayer; HTTP fallback небезопасен.
- Доступность MP3/AAC/AAC+ и Visualizer зависит от прошивки.
- Запись сохраняет байты потока без перекодирования; расширение неизвестного кодека может быть условным.
- Android Auto и OEM Bluetooth/notification требуют тестирования.

## Правила агента
1. Перед этапом изучать актуальное дерево и diff; не полагаться на устаревшие заметки.
2. Приоритет P0 → P1 → P2.
3. Не переписывать проект целиком без технической причины.
4. Сохранять API guards, добавлять тесты к исправляемой логике.
5. Отмечать задачу выполненной только после фактической проверки и указывать команду/результат.
6. Не удалять архив и не менять package name без запроса.
7. Обновлять этот файл после значимого этапа: выполнено / заблокировано / осталось.
8. Если нет SDK, устройства или сети — фиксировать блокер, не заявлять успешную проверку.

## Отдельный Expo-прототип (`prototype-expo/`)
- Распакован из `internetradio.zip`; исходники, экраны, компоненты, ресурсы, `package.json` и lockfile сохранены отдельно от Kotlin-проекта.
- Конфигурация обновлена: app name `Internet Radio Prototype`, slug `internet-radio-prototype`, version `0.1.0`, Android application ID `ru.magix.internetradio.prototype`.
- Удалены чужие Expo `owner`, EAS `projectId` и OTA updates URL. EAS-проект не требуется для локальной APK-сборки на GitHub Actions.
- `.github/workflows/android-expo-prototype.yml` устанавливает Node.js 22/JDK 17/Android SDK, запускает `npm ci`, TypeScript check, Expo Doctor, `expo prebuild` и Gradle debug APK build.
- README с командами запуска и сборки находится в `prototype-expo/README.md`.
- Ранее проверены `npm ci` и `npx expo config --type public --json`; это не подтверждает APK-сборку или runtime.
