# Formlog

Formlog is an offline Android workout planner for Android 8.0 and later. Choose a calendar day to add exercises, adjust sets, reps, and load in kilograms, and start the session. A session saves your entries as you go. Finishing it adds the checked sets to History and updates weekly and monthly goals.

Each date holds one workout with any number of exercises. The first launch adds an editable starter workout for today and a goal of three workouts per week. Weeks begin on Monday. App data stays on the device and is erased when the app is uninstalled.

## Build

Open this folder in Android Studio with Android SDK Platform 34 and JDK 17. Sync the project, then run the app on a device or build the debug APK. The project uses Android Gradle Plugin 8.5.2 and Gradle 8.7.

The Android activity serves the bundled HTML, JavaScript, font, and artwork to a WebView. The manifest requests no permissions. The Barlow Condensed font license is included alongside the font in the assets directory.
