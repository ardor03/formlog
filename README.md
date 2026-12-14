# Formlog

Formlog is an offline workout planner for Android 8.0+ and iPhone with iOS 16+. Choose a calendar day to add exercises, adjust sets, reps, and load in kilograms, and start the session. A session saves your entries as you go. Finishing it adds the checked sets to History and updates weekly and monthly goals.

Each date holds one workout with any number of exercises. The first launch adds an editable starter workout for today and a goal of three workouts per week. Weeks begin on Monday. App data stays on the device and is erased when the app is uninstalled.

## Screenshots

Formlog on the iPhone simulator, using the starter workout.

| Training plan | Saved workouts | Workout history |
| --- | --- | --- |
| [![Training plan with a scheduled full-body workout](docs/screenshots/plan.png)](docs/screenshots/plan.png) | [![Saved workout library with the full-body routine](docs/screenshots/workouts.png)](docs/screenshots/workouts.png) | [![History showing one logged set of ten reps and the CSV export button](docs/screenshots/history.png)](docs/screenshots/history.png) |

## Schedules and exercise imports

In **Workouts**, create a named routine, enter exercises or import a CSV, and tap **Save to library**. Tap a saved workout to edit it. On **Plan**, select a date and tap **Choose workout** to use the routine that day. Editing a linked day also updates the saved workout the next time you choose it. Clear **Also update saved workout for future use** for a one-day change. Previously scheduled days keep their own copies. The app asks before replacing a planned workout and protects sessions already started or logged. Updating from v1.1 adds one library entry for each distinct planned routine.

From **Plan**, tap **Create schedule**, name the workout, and choose a start date. Select **Once** for a single workout or **Weekly** to choose weekdays and the number of weeks. Saving adds a separate workout on each matching date. You can edit an individual day afterward. If a date already has a workout, the app shows the conflict before saving any dates.

In a new schedule or an existing workout editor, tap **Import exercises**. Choose a CSV or text file, paste spreadsheet columns, or enter one exercise name per line. Tap **Add to workout**, review the exercises, then save. Sets, reps, and load default to 3, 10, and 0 kg when omitted.

```csv
name,sets,reps,kg
Goblet squat,3,10,12.5
Push-up,3,8,0
```

## Export workout history

Open **History → Export history (CSV)** and choose where to save the file. It includes every completed workout on this device, with one row per logged set in date order. Each row contains the date, workout name, exercise number and name, logged set number, reps, and weight in kilograms. Exercise and set numbers start at 1.

## Build

### iPhone

On a Mac with Xcode, open `ios/Formlog.xcodeproj` from the complete repository, choose the **Formlog** scheme and an iPhone simulator, and press **Run**. For your own iPhone, select your Apple team in **Signing & Capabilities**, choose a unique bundle identifier if prompted, select your connected iPhone, and press **Run**. TestFlight distribution requires Apple Developer Program signing and an App Store Connect app record.

The iPhone app bundles the shared workout screens and stores its own data on the device. Use the file chooser to import exercise CSVs and **History → Export history (CSV)** to save workout history to Files. Android and iPhone maintain separate histories.

### Android

Open this folder in Android Studio with Android SDK Platform 34 and JDK 17. Sync the project, then run the app on a device or build the debug APK. The project uses Android Gradle Plugin 8.5.2 and Gradle 8.7.

The Android activity serves the bundled HTML, JavaScript, font, and artwork to a WebView. The manifest requests no permissions. The Barlow Condensed font license is included alongside the font in the assets directory.
