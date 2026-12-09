# Android Internet Radio

Самостоятельное нативное Android-приложение для прослушивания интернет-радиостанций из Radio Browser.

## Текущее состояние
Исходный архив `InternetRadio-v0.2.zip` сохранён в корне репозитория. Его содержимое распаковано в [src/](src/) — там находится Gradle-проект с приложением, ресурсами, тестами и технической документацией.

- Package: `ru.magix.internetradio`; версия **0.2.0 (development)**.
- Kotlin, Kotlin DSL, Gradle 8.7, AGP 8.5.2, Kotlin plugin 1.9.24.
- MVVM + Repository + ручной ServiceLocator; Room; Retrofit/OkHttp.
- Каталог Radio Browser (M3U + JSON fallback); Android MediaPlayer в foreground service.
- SDK конфигурация: min 15 / target 34 / compile 34.

## Сборка через GitHub Actions

В репозитории добавлены два workflow:

| Workflow | Назначение | Результат |
|---|---|---|
| **Native Android APK** | Нативный Kotlin-проект из `src/`, Gradle 8.7, Android SDK 34, unit-тесты | APK для нативного приложения |
| **Expo Prototype Android APK** | Expo-прототип из `prototype-expo/`, генерация Android-проекта и debug-сборка | APK-прототипа (не Android 4) |

**Как запустить вручную:**
1. Открой вкладку [Actions](https://github.com/MagixNvrsk/Android-Internet-Radio/actions).
2. Выбери **Native Android APK** (для основного приложения) или **Expo Prototype Android APK**.
3. Нажми **Run workflow** → **Run workflow**.
4. Открой завершившийся запуск и скачай APK в разделе **Artifacts**.

Сборка также автоматически запускается при изменениях соответствующих папок в ветке `main`. Артефакты хранятся 14 дней. Первая успешная нативная сборка и unit-тесты завершились: [открыть последний успешный запуск №48393139286](https://github.com/MagixNvrsk/Android-Internet-Radio/actions/runs/48393139286), артефакт `internet-radio-native-debug` доступен до 23.12.2026. Expo workflow проходит проверки и генерацию Android-проекта; APK-сборка ещё выполняется.

**Важно:** нативная сборка запускает установленный на runner Gradle 8.7 напрямую, поскольку в `src/gradle/wrapper/` сейчас отсутствует `gradle-wrapper.jar`. Это позволяет CI собирать проект, но локальный запуск через `./gradlew` пока требует восстановления wrapper JAR. Успешный запуск workflow ещё не означает совместимость приложения с Android 4/API 15 — нужна отдельная проверка на устройстве.

## Структура
```text
.
├── InternetRadio-v0.2.zip
├── internetradio.zip
├── README.md
├── agent.md
├── .github/workflows/
│   ├── android-native.yml
│   └── android-expo-prototype.yml
├── prototype-expo/           # Expo/React Native UI/feature prototype
└── src/                      # native Kotlin Android application
    ├── app/src/main/          # Kotlin, Manifest, ресурсы
    ├── app/src/test/          # unit-тесты
    ├── app/build.gradle.kts
    ├── gradle/wrapper/
    ├── build.gradle.kts
    ├── settings.gradle.kts
    ├── gradlew
    └── README.md              # технические подробности и ограничения
```

## Локальная сборка
Нужны JDK 17 и Android SDK Platform 34. После восстановления официального Gradle wrapper JAR команды запускать из `src/`:
```bash
./gradlew assembleDebug
./gradlew test
```
Windows: `gradlew.bat assembleDebug` и `gradlew.bat test`.
APK: `src/app/build/outputs/apk/debug/app-debug.apk`.

## Функции исходной версии 0.2
Radio Browser с зеркалами/fallback, M3U parser, кэш и SAF импорт; поиск и сортировка; Room (станции, избранное, группы, история, настройки); фоновый MediaPlayer, notification/MediaSession, AudioFocus и reconnect; визуализатор с четырьмя режимами; sleep timer, equalizer, запись потока, widget, темы и RU/EN ресурсы.

Подробности — в [src/README.md](src/README.md). Задание, статус и план следующих работ — в [agent.md](agent.md).

## Expo-прототип интерфейса
В [prototype-expo/](prototype-expo/) распакована отдельная версия Expo/React Native. Она нужна как образец экранов и функций для последующего переноса в нативное Kotlin-приложение. Это **не** Android 4-сборка: Expo SDK 57 / React Native 0.86 рассчитаны на современные платформы. Конфигурация очищена от чужого Expo owner/project ID и получила собственные имя, slug и Android application ID. См. [инструкцию прототипа](prototype-expo/README.md).

## Статус качества
v0.2 — development-состояние, не подтверждённый релиз. Нативный debug APK успешно собран в GitHub Actions, unit-тесты в этом запуске прошли. Это не подтверждает совместимость с API 15 и работу на реальном Android 4.0.3; необходимы отдельные испытания на устройствах/эмуляторах. Expo APK пока не считать готовым до завершения соответствующего workflow.
