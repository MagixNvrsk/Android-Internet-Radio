# Android Internet Radio

Самостоятельное нативное Android-приложение для прослушивания интернет-радиостанций из Radio Browser.

## Текущее состояние
Исходный архив `InternetRadio-v0.2.zip` сохранён в корне репозитория. Его содержимое распаковано в [src/](src/) — там находится Gradle-проект с приложением, ресурсами, тестами и технической документацией.

- Package: `ru.magix.internetradio`; версия **0.2.0 (development)**.
- Kotlin, Kotlin DSL, Gradle 8.7, AGP 8.5.2, Kotlin plugin 1.9.24.
- MVVM + Repository + ручной ServiceLocator; Room; Retrofit/OkHttp.
- Каталог Radio Browser (M3U + JSON fallback); Android MediaPlayer в foreground service.
- SDK конфигурация: min 15 / target 34 / compile 34.

## Структура
```text
.
├── InternetRadio-v0.2.zip
├── internetradio.zip
├── README.md
├── agent.md
├── prototype-expo/           # Expo/React Native UI/feature prototype
└── src/                       # native Kotlin Android application
    ├── app/src/main/       # Kotlin, Manifest, ресурсы
    ├── app/src/test/       # unit-тесты
    ├── app/build.gradle.kts
    ├── gradle/wrapper/
    ├── build.gradle.kts
    ├── settings.gradle.kts
    ├── gradlew
    └── README.md           # технические подробности и ограничения
```

## Сборка
Нужны JDK 17 и Android SDK Platform 34. Команды запускать из `src/`:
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
v0.2 — development-состояние, не подтверждённый релиз. Наличие исходников и unit-тестов не подтверждает успешную сборку или работу на API 15/34. Необходимо выполнить Gradle build/test с Android SDK, устранить ошибки и проверить приложение на устройствах/эмуляторах.
