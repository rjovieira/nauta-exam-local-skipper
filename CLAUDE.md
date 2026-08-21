# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## What this is

Expo SDK 56 / React Native 0.85 / React 19 app (iOS, Android, and Web) that drills the Portuguese
**Patrão Local** recreational skipper licence exam. All user-facing copy is **Portuguese (pt-PT)** —
keep it that way when adding screens, labels, or questions.

## Commands

```bash
npm install
npx expo start          # dev server; press w / a / i to target web, Android, iOS
npm run web             # expo start --web
npm run lint            # expo lint (ESLint 9 flat config, eslint-config-expo)
npx tsc --noEmit        # typecheck — there is no npm script for this
npx expo export --platform web   # static web build into dist/
docker compose up dev   # dev server in Docker on :8081
docker compose up app   # nginx-served production web build on :8085
```

There is **no test framework** — no jest, no vitest, no test files. Verify with `npx tsc --noEmit`,
`npm run lint`, and `npx expo export --platform web` (static rendering executes every screen's render
path, so it catches a lot). For visual checks, serve `dist/` under a `/nauta` path, not at the root —
`app.json` sets `baseUrl: "/nauta"` and assets 404 otherwise.

## Architecture

**Routing** is expo-router file-based over `src/app/`. Import alias `@/*` → `src/*`. `app.json`
enables `typedRoutes`, `reactCompiler`, and `baseUrl: "/nauta"` (the Dockerfile mirrors that subpath).

Four tabs — `index` (dashboard), `study`, `progress`, `account` — plus stack routes `/questions`,
`/history`, `/exam/setup`, `/exam/[mode]`, `/exam/results`.

**Provider order in `src/app/_layout.tsx` is load-bearing**: `ThemeProvider` → `AuthProvider` →
`ExamProvider`. Exam persistence reads the signed-in user, and the sign-in UI needs the theme.

### Exam engine

`src/utils/examEngine.ts` is pure and owns the rules:
- `selectQuestions` allocates the question count across subjects **proportionally to
  `SUBJECT_WEIGHTS`** (Hamilton largest-remainder), guarantees ≥1 per active subject, then shuffles.
  `options.restrictToIds` bypasses subject weighting entirely for drill/bookmark sessions;
  `options.prioritiseWeak` stable-partitions previously-missed questions to the front of each
  subject pool after shuffling.
- `calculateResults` applies the real pass rule: **≥60% overall AND every subject at or above its own
  `minPass`** (RIEAM and Navegação need 75%).

`src/data/subjects.ts` is the single source of truth for the seven subjects (name, icon, `minPass`,
weight). Adding or reweighting one means touching only that file and the `SubjectKey` union.

**`ExamContext.startExam` is async and must be awaited before navigating** — it reads the mastery
table to weight selection. Callers await it, then `router.push('/exam/<mode>')`; the exam screen
renders a preparing state if it mounts early. Answers are keyed by *question index*, not id.
Finishing writes history, folds the attempt into per-question mastery, and mirrors to the cloud.

### Data layer

Local-first, always. `src/utils/storage.ts` is the only AsyncStorage surface (history, settings,
reports, bookmarks, mastery); every function swallows errors and returns a safe default, so callers
never handle storage failure. Keys live in `src/services/keys.ts`.

Cloud sync is **optional and additive**. `src/lib/supabase.ts` exports `null` when
`EXPO_PUBLIC_SUPABASE_URL` / `EXPO_PUBLIC_SUPABASE_ANON_KEY` are unset, and every service no-ops in
that state — the app is fully functional offline. `src/services/cloud.ts` is the table mapping,
`src/services/sync.ts` the reconciliation (merge by id, device wins for new data, `syncOnSignIn`
adopts local history into a freshly authenticated account). `supabase/schema.sql` must be applied to
the project; every table is row-level secured to `auth.uid()`.

Auth (`src/contexts/AuthContext.tsx`) always has an identity: a local anonymous profile when signed
out, a Supabase user when signed in. Google and Microsoft (`azure`) go through PKCE — a browser
redirect on web, `expo-web-browser` + `exchangeCodeForSession` on native.

### Theme

`src/theme/` is the only styling system. `useAppTheme()` returns semantic tokens
(`colors.surface`, `colors.textMuted`, `spacing`, `type`, `shadow()`, `alpha()`, `subject()`), and
screens build styles with `useMemo(() => StyleSheet.create({...}), [theme])` — static `StyleSheet`
at module scope cannot follow a theme change. Mode is system/light/dark, persisted, set in the
account screen.

**Subject colours must come from `theme.subject(key)`, never `SUBJECTS[key].color`.** The brand
hexes in `subjects.ts` are not a usable data palette — several were invisible against one surface and
the brown/gold pair was indistinguishable even with normal colour vision. The palette in
`src/theme/palettes.ts` and **its order** were validated so every adjacent pair clears the CVD and
normal-vision separation floors on both surfaces; reordering the subjects means re-validating. Three
light-mode slots sit just under 3:1, which is only acceptable because every bar, badge and legend
entry is directly labelled — keep it that way. Continuous magnitude (the streak strip) uses
`theme.ramp()`, the single-hue sequential ramp, never the categorical palette.

Layout goes through `Screen` (safe area, responsive gutter, max-width measure) and `Grid` (wrap grid
that pads the last row with invisible fillers, so a lone trailing card doesn't stretch full-width).
`useResponsive()` is the only place that branches on viewport width.

## Platform-specific gotchas

- Reanimated shared-value writes trip React Compiler's `react-hooks/immutability` lint even inside
  stable callbacks. `Button`, `Card` and `AnswerOption` carry a file-level disable for exactly this;
  wrapping handlers in `useCallback` does **not** silence it.
- `.web.tsx` siblings are Metro platform overrides — edit both halves or the platforms diverge.
- `metro.config.js` has a required `tslib` → `tslib/tslib.es6.js` shim; removing it breaks web.
- `Alert.alert` is a no-op on web; use the `confirmAction` pattern in `(tabs)/account.tsx`.
- `src/constants/theme.ts` plus `themed-text` / `themed-view` / `app-tabs*` / `hint-row` /
  `web-badge` / `collapsible` / `animated-icon` / `use-theme` are **leftover Expo template
  scaffolding**, unreachable from any route. Don't build on them.
