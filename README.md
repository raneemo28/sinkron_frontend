# Sinkron Frontend

React Native / Expo mobile application built with Expo SDK 57 and React Native 0.86.

## Prerequisites

- Node.js 22.13+
- JDK 17
- Android Studio with Android SDK 36
- Windows 11 (tested)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Prebuild native Android project:
   ```bash
   npx expo prebuild --platform android
   ```

3. Open in Android Studio:
   - Open `android/` folder in Android Studio
   - Wait for Gradle sync to complete

## Running

### From command line:
```bash
npx expo run:android
```

### From Android Studio:
- Click Run > Run 'app'
- Select a connected device or emulator

## Important Notes for Windows

This project includes fixes for common Windows/Gradle build issues:

1. **Parallel builds disabled** (`gradle.properties`):
   - `org.gradle.parallel=false`
   - Prevents file locking issues with Windows Defender during concurrent Gradle tasks

2. **Isolated Gradle cache** (`gradle.properties`):
   - `org.gradle.user.home=C:\\Users\\Asus\\.gradle-expo`
   - Uses a project-specific Gradle cache to avoid corruption in the default user cache

3. **Fixed dependency versions**:
   - `react-native-gesture-handler` updated to `~2.32.0` for Expo SDK 57 / React Native 0.86 compatibility

## Project Structure

```
sinkron_frontend/
├── android/           # Android native project (open in Android Studio)
├── src/              # Source code
├── assets/           # Images, fonts, models
├── App.tsx           # App entry point
├── app.json          # Expo configuration
├── babel.config.js   # Babel configuration
├── metro.config.js   # Metro bundler configuration
├── package.json      # Dependencies
├── tsconfig.json     # TypeScript configuration
└── .env              # Environment variables
```

## Tech Stack

- Expo SDK 57
- React Native 0.86
- React 18.3.1
- TypeScript 5.7
- React Navigation 7
- React Query 5
- Reanimated 4.5
- Worklets 0.11

## Troubleshooting

If you encounter Gradle build errors:

1. Stop all Gradle daemons:
   ```bash
   cd android && ./gradlew --stop
   ```

2. Clean the project:
   ```bash
   cd android && ./gradlew clean
   ```

3. Delete corrupted transform cache (if present):
   ```powershell
   Remove-Item -LiteralPath "$env:USERPROFILE\.gradle\caches\8.13\transforms" -Recurse -Force -ErrorAction SilentlyContinue
   ```

4. Rebuild:
   ```bash
   npx expo run:android
   ```
