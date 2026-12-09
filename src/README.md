# Internet Radio — 0.2.0 (development build)

Самостоятельное нативное Android-приложение для интернет-радио из Radio Browser. Package: `ru.magix.internetradio`.

## Сборка

Требования к машине сборки:

- JDK 17;
- Android SDK Platform 34 и Build Tools;
- доступ к Google Maven и Maven Central при первой сборке.

```bash
./gradlew assembleDebug
```

Windows:

```bat
gradlew.bat assembleDebug
```

В архиве присутствуют `gradlew`, `gradlew.bat` и `gradle-wrapper.properties`, но отсутствует `gradle/wrapper/gradle-wrapper.jar`. Поэтому wrapper пока неполный: перед сборкой нужно добавить официальный wrapper JAR для Gradle 8.7 (или восстановить wrapper командой `gradle wrapper --gradle-version 8.7`). APK после успешной сборки: `app/build/outputs/apk/debug/app-debug.apk`.

## Стек и версии

| Компонент | Версия |
|---|---:|
| Android Gradle Plugin | 8.5.2 |
| Gradle | 8.7 |
| Kotlin Gradle Plugin / stdlib | 1.9.24 |
| compileSdk / targetSdk / minSdk | 34 / 34 / 15 |
| AppCompat | 1.6.1 |
| Material Components (minSdk 14) | 1.9.0 |
| AndroidX Core KTX | 1.12.0 |
| AndroidX Media (MediaSessionCompat / MediaStyle) | 1.6.0 |
| SwipeRefreshLayout | 1.1.0 |
| Palette KTX | 1.0.0 |
| ConstraintLayout | 2.1.4 |
| Retrofit + Gson converter | 2.9.0 |
| OkHttp | 3.12.13 |
| Coroutines | 1.8.1 |
| Room | 2.6.1 |
| Lifecycle ViewModel / Runtime | 2.4.1 |
| Core library desugaring | desugar_jdk_libs 2.0.4 |

`MediaPlayer` выбран вместо ExoPlayer: он входит в платформу и не требует API 16+. OkHttp 3.12.13 оставлен как legacy-ветка для старых Android. AndroidX Media используется для совместимой медиасессии и MediaStyle.

Material Components 1.9.0 проверен по исходному `lib/build.gradle` тега `1.9.0`: `minSdkVersion 14`, поэтому он совместим с minSdk 15 и включён в зависимости. В UI сохранены AppCompatActivity и AppCompat/штатные View, без привязки визуализатора или плеера к Material-библиотеке. Справка: https://github.com/material-components/material-components-android/blob/1.9.0/lib/build.gradle

## Каталог и импорт

1. Основной каталог — `https://{de1|nl1|at1}.api.radio-browser.info/m3u/stations/bycountry/Russia`.
2. M3U parser обрабатывает `#EXTINF`, длительность, `tvg-id`, `group-title`, `tvg-logo`, пропускает комментарии, пустые/не-HTTP URL и дубликаты.
3. Если M3U зеркала не отвечают или не содержат станций, используется JSON `/json/stations/search` с метаданными Radio Browser.
4. Порядок зеркал: de1, nl1, at1. Для каждого сначала HTTPS, затем явный HTTP fallback.
5. Каталог кэшируется во внутреннем cache storage на 24 часа; свайп запускает принудительное обновление. При недоступности сети используется последний кэш.
6. Импорт `.m3u` доступен через системный SAF document picker. Импортированные станции добавляются к каталогу.
7. Поиск работает по названию и тегам; сортировка — популярность, алфавит, жанр.

## TLS и Android 4.x

Выбран вариант деградации на HTTP-зеркала после неудачи HTTPS. При HTTP-загрузке каталога приложение показывает предупреждение, а у HTTP-потока предупреждение выводится в карточке станции. HTTP не шифрует данные и не подтверждает подлинность ответа.

Android 4.x может не иметь современных корневых CA и TLS-наборов шифров. OkHttp 3.12.13 снижает риск несовместимости сетевого слоя, но не обновляет системное хранилище сертификатов. Для HTTPS-аудиопотоков, открываемых непосредственно `MediaPlayer`, TLS остаётся зависимым от прошивки устройства. Conscrypt/ProviderInstaller в этот профиль не включены.

## Реализованные функции в текущем исходном состоянии

- MVVM: `RadioViewModel` + `StateFlow`, Repository, ручной `ServiceLocator`.
- Room v2: таблицы stations, history, favorites, station_groups, settings; миграция 1→2; история ограничивается 50 последними записями.
- Избранное с пользовательскими папками; экран списка избранного и истории.
- Foreground playback service на `MediaPlayer`; play/pause/stop; уведомление; MediaSessionCompat и MediaStyle API 21+.
- Audio focus: legacy API для старых Android и `AudioFocusRequest` с API 26; ducking, пауза при потере фокуса и `AUDIO_BECOMING_NOISY`.
- Reconnect до пяти попыток с экспоненциальной задержкой; счётчик сбрасывается после устойчивого воспроизведения.
- WakeLock удерживается только во время буферизации и имеет таймаут на API 17+.
- Четыре Canvas-визуализатора через `android.media.audiofx.Visualizer`: спектр, волна, круговой и частицы. Запрос `RECORD_AUDIO`; при отказе/недоступности эффекта используется помеченный DEMO fallback.
- Choreographer на API 16+; ограниченный 33 ms Handler loop на API 15.
- Таймер сна с затуханием громкости на последних 30 секундах.
- Equalizer с системными preset-ами; LoudnessEnhancer показывается только на API 19+.
- Запись исходного сжатого потока без перекодирования: MediaStore на API 29+, публичная Music/InternetRadio с WRITE_EXTERNAL_STORAGE на API 15–28.
- Домашний RemoteViews widget с play/pause/next.
- Автоподключение к последней выбранной станции.
- Русская и английская строки; светлая/тёмная/системная темы.

## Ограничения и статус проверки

- В этой среде нет Android SDK и нет сетевого доступа к `services.gradle.org`. Попытка `./gradlew assembleDebug` остановилась на скачивании Gradle с DNS-ошибкой; это не ошибка Kotlin/Gradle-проекта, но и не подтверждение успешной сборки. Сборку необходимо выполнить на машине с JDK 17 и Android SDK 34.
- Эмуляторы API 15 и API 34 в этой среде недоступны. Реальный FPS визуализатора на слабом устройстве не измерен; рендер ограничен Choreographer/33 ms Handler, но целевые 30 FPS требуют проверки на устройстве.
- Набор аппаратных декодеров MP3/AAC/HE-AAC и доступность `Visualizer` зависят от прошивки. Некоторые устройства запрещают audio effect для отдельных потоков.
- HTTPS на старых прошивках может не пройти TLS handshake; HTTP fallback небезопасен. HTTPS-поток самого радио может не открыться даже при успешной загрузке каталога.
- Запись сохраняет байты исходного потока. Для потока с неизвестным кодеком расширение выбирается как MP3; контейнер не перекодируется и не исправляется.
- MediaSessionCompat и Bluetooth transport controls реализованы; полноценный Android Auto browse service и подтверждённая работа с каждым OEM-устройством требуют отдельной проверки.
- Material Components 1.9.0 включён и совместим с minSdk 15; текущие экраны преимущественно собраны на AppCompat и штатных View.

## Тесты

Добавлены unit-тесты `M3uParserTest` для атрибутов, BOM, дубликатов и повреждённых строк. В среде разработки дополнительно выполнен изолированный Kotlin smoke-test парсера. Gradle unit tests и Android instrumentation tests здесь не запускались.

## Оставшиеся задачи для следующего прохода

- Полная компиляция и исправление ошибок, выявленных реальным Gradle/Android SDK build.
- Проверка установки и запуска на API 15 и API 34; профилирование 30 FPS.
- Полировка экрана плеера и notification metadata/artwork; проверка Android Auto.
- Тесты MediaPlayer на реальных MP3/AAC/HE-AAC URL, записи и TLS fallback.
