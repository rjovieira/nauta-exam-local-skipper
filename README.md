# Carta de Patrão Local ⚓

An interactive mobile and web application designed to help users study and prepare for the Portuguese **Patrão Local** (Local Skipper) recreational boating license exam. 

Built with **Expo (SDK 56)**, **React Native Web**, and **TypeScript**, the app provides a highly polished, responsive, and animated user interface optimized for iOS, Android, and Web browsers.

---

## 📱 Application Features

* **Exam Simulation:** Simulates the official exam structure (40 questions weighted across the official syllabus areas, timed, with instant grading and the real pass rule — 60% overall *and* every subject above its own minimum).
* **Study & Drill Modes:** Practise by topic with immediate explanations, or run a **"repetir erradas"** drill built from the questions you have actually been getting wrong.
* **Question Bank:** Search all 294 questions by text, subject, difficulty, bookmarks, or "previously failed", each with the correct answer and the underlying regulation.
* **Report a Question:** Flag a wrong answer, bad explanation, ambiguity, typo or outdated rule from the study feedback, the results review, or the bank. Reports queue on-device and flush to the backend when available.
* **Progress & Evolution:** Score trend over time, per-subject mastery against each subject's minimum, a 4-week study streak, a readiness estimate, and full attempt history.
* **Accounts (optional):** Sign in with **Google** or **Microsoft** to sync results, bookmarks and mastery across devices. Local history is adopted into the account on first sign-in.
* **Light & Dark themes:** System-aware with a manual override, plus responsive layouts for phone, tablet and desktop browsers (multi-column grids, hover states, keyboard shortcuts during an exam).
* **Offline-first:** Everything works with no network and no account; the cloud is purely additive.

---

## ☁️ Optional: Cloud Sync & Sign-In Setup

The app is **fully functional without any of this** — skip it and everything stays on the device.

1. Create a free project at [supabase.com](https://supabase.com).
2. Run [`supabase/schema.sql`](supabase/schema.sql) in the SQL editor. It creates the tables and the
   row-level security policies that scope every row to its owner.
3. **Authentication → Providers:** enable **Google** and **Azure** (Microsoft), supplying each
   provider's client ID and secret.
4. **Authentication → URL Configuration:** add the redirect URLs —
   `https://<your-domain>/nauta` for web and `nautaexam://auth/callback` for native.
5. Copy `.env.example` to `.env.local` and fill in:

   ```bash
   EXPO_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   ```

Both variables are `EXPO_PUBLIC_` and ship in the client bundle — that is by design. The anon key is
meant to be public, and access is enforced by the RLS policies, not by hiding the key.

Question reports land in the `question_reports` table with a `review_status` column
(`open` / `accepted` / `rejected` / `fixed`) for triage from the Supabase dashboard.

---
## 🏗️ Architecture & Directory Structure

The application follows a clean modular React Native architecture leveraging Expo's file-based router:

```text
src/
├── app/                  # Expo Router (file-based navigation)
│   ├── _layout.tsx       # ThemeProvider → AuthProvider → ExamProvider
│   ├── (tabs)/           # Início, Estudo, Progresso, Conta
│   ├── exam/             # setup, [mode] runner, results
│   ├── questions.tsx     # Question bank browser
│   └── history.tsx       # Full attempt history
│
├── theme/                # Semantic light/dark tokens + validated data palette
├── components/
│   ├── ui/               # Screen, Grid, Card, Button, Sheet, StatTile, …
│   ├── charts/           # Score trend, subject mastery, streak strip
│   ├── exam/             # QuestionCard, AnswerOption, FeedbackCard, ResultsChart
│   ├── report/           # Report-a-question sheet
│   └── auth/             # Google / Microsoft provider buttons
│
├── contexts/             # ExamContext (quiz engine), AuthContext (identity)
├── services/             # cloud.ts, sync.ts, reports.ts, keys.ts
├── lib/supabase.ts       # Client — null when unconfigured
├── data/                 # questions.json, subjects.ts
├── hooks/use-responsive.ts
└── utils/                # examEngine.ts, stats.ts, storage.ts

supabase/schema.sql       # Tables + row-level security policies
```

### Key Subsystems
* **Exam engine (`src/utils/examEngine.ts`)** — pure. Weighted subject allocation via the Hamilton
  largest-remainder method, optional weak-question prioritisation, and the official pass rule.
* **Exam state (`src/contexts/ExamContext.tsx`)** — one reducer owning selection, answers, the
  countdown, and persistence. `startExam` is async (it consults the mastery table) so callers await
  it before navigating.
* **Storage & sync** — `utils/storage.ts` is local-first and never throws; `services/sync.ts` merges
  device and account data by id when a user is signed in.
* **Theme (`src/theme/`)** — semantic tokens for both schemes. Subject colours come from
  `theme.subject(key)`, a palette whose hues *and order* were validated for colour-vision separation
  on both surfaces.

---

## 🛠️ Local Development (Dev Mode)

To run the application locally in development mode, follow these steps:

### Prerequisites
* **Node.js:** version `20.x` or later.
* **Expo Go** app installed on your physical iOS/Android device (if testing on physical hardware).

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Start the Expo Development Server
```bash
npx expo start
```

### Running on Targets
Once the server is running, use the interactive terminal shortcuts to launch:
* **Web:** Press `w` to open the web version in your browser.
* **Android:** Press `a` (requires Android Emulator or connected device running ADB).
* **iOS:** Press `i` (requires macOS with Xcode iOS Simulator installed).
* **Physical Device (Expo Go):** Scan the generated terminal QR code with your phone camera (iOS) or the Expo Go App (Android).

---

## 🐳 Running on Docker & Docker Compose

Containerized setups are provided for running both the hot-reloading development server and a high-performance production build.

### 1. Development Mode (Hot-Reloading in Docker)
Run the development container to test changes instantly within a Dockerized Node environment:
```bash
docker compose up dev
```
* The dev server runs at **`http://localhost:8081`**.
* Chokidar file polling is enabled for stable Hot Module Replacement (HMR) across container volumes.

### 2. Production Mode (Serving Web via Nginx)

#### Option A: Build and run from local source files
To compile and run the production container locally:
```bash
docker compose up --build app
```
* **How it works:** A multi-stage `Dockerfile` compiles the production static web bundle (`npx expo export --platform web`) and copies it to the `/usr/share/nginx/html/nauta` directory inside a default Nginx Alpine container.
* The application is served at **`http://localhost:8085/nauta`**.

#### Option B: Run using the published Docker Hub image
To run the container using the official prebuilt image published on Docker Hub (`rjovieira/nauta:1.0`):
```bash
docker compose -f docker-compose.hub.yml up
```
* The application is served at **`http://localhost:8085/nauta`**.
* No local compilation or building of source files is required.

---

## 🚀 Building for Production

### 1. Web Production Build
Export the web application to a static folder for deployment:
```bash
npx expo export --platform web
```
This builds static client assets (HTML, CSS, JS) into the local `/dist` directory, which can be uploaded to hosting services like Netlify, Vercel, or AWS S3.

---

### 2. Android Mobile Build

There are two primary methods to build native Android applications (`.apk` or `.aab`):

#### Method A: EAS Build (Recommended & Cloud-based)
Expo Application Services (EAS) handles the native SDK configuration and keystore files.

1. **Install EAS CLI globally:**
   ```bash
   npm install -g eas-cli
   ```
2. **Log into your Expo account:**
   ```bash
   eas login
   ```
3. **Initialize the EAS project configuration:**
   ```bash
   eas build:configure
   ```
4. **Trigger the build:**
   * For testing (generate an installable `.apk`):
     ```bash
     eas build --platform android --profile preview
     ```
   * For Google Play Console release (generates an `.aab`):
     ```bash
     eas build --platform android --profile production
     ```

#### Method B: Local Build (Using Android Studio)
Compile the binary directly on your machine without cloud services.

1. **Prebuild the native project:**
   ```bash
   npx expo prebuild --platform android
   ```
   *This generates the `android/` directory containing native Gradle files.*
2. **Compile the app:**
   * Open the generated `android/` directory in **Android Studio** to run/build, OR
   * Build using Gradle in your terminal:
     ```bash
     cd android
     ./gradlew assembleRelease
     ```
   *The built `.apk` will be outputted to `android/app/build/outputs/apk/release/`.*

---

### 3. iOS Mobile Build

> [!NOTE]
> Building for iOS requires a macOS machine and an active Apple Developer Program membership.

#### Method A: EAS Build (Recommended & Cloud-based)
1. **Install EAS CLI and configure project (if not already done):**
   ```bash
   npm install -g eas-cli
   eas login
   eas build:configure
   ```
2. **Trigger the build:**
   * For simulator testing (generates a `.tar` payload):
     ```bash
     eas build --platform ios --profile development
     ```
   * For TestFlight / App Store submission:
     ```bash
     eas build --platform ios --profile production
     ```

#### Method B: Local Build (Using Xcode)
1. **Prebuild the native project:**
   ```bash
   npx expo prebuild --platform ios
   ```
   *This generates the `ios/` directory and installs CocoaPods dependencies.*
2. **Open Workspace in Xcode:**
   ```bash
   open ios/Carta de Patrão Local.xcworkspace
   ```
3. **Compile the App:**
   * In Xcode, select **Product > Archive** to build the production build for signing and submission.
   * Alternatively, run locally via EAS CLI on your Mac machine:
     ```bash
     eas build --platform ios --local
     ```

---

## 📄 License

This project is licensed under the terms of the MIT License. See the [LICENSE](file:///Users/vieirri2/GitHub/githubcom/new/nauta-exam-local-skipper/LICENSE) file for details.
