# Internet Radio — Expo prototype

This folder contains the Expo/React Native prototype supplied as a visual and functional reference for the separate native Android application in ../src.

**This is not the Android 4 build.** The native app in ../src remains the Android compatibility target; this prototype uses a modern Expo/React Native stack and is intended for modern Android/iOS development and UI review.

## Project identity

- App name: Internet Radio Prototype
- Expo slug: internet-radio-prototype
- Android application ID: ru.magix.internetradio.prototype
- Version: 0.1.0
- EAS project: not linked yet. Run `npx eas-cli@latest init` while signed in to the intended Expo account before using cloud builds.

## Run locally

Requires Node.js 22 or a version supported by the installed Expo SDK.

```bash
npm ci
npx expo start
```

## Checks and builds

```bash
npm run typecheck
npx expo-doctor
npx expo export --platform android
npm run build:apk
```

The APK command uses EAS Build and requires an Expo account plus a linked EAS project. It is not a local Gradle APK build.

## Use as a reference

Review the screens, player controls, visualizer, favorites/groups, history, settings, equalizer, sleep timer, and M3U import. Port selected behavior into the native Kotlin app under ../src using APIs compatible with its declared minimum Android API. Do not copy React Native dependencies into the native project.
