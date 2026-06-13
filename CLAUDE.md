# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm start          # Start Expo dev server (choose platform interactively)
npm run android    # Start on Android emulator
npm run ios        # Start on iOS simulator
npm run web        # Start on web (http://localhost:8081)
npm run lint       # Run ESLint via expo lint
npm run reset-project  # Move starter code to app-example/ and reset src/app/
```

No test runner is configured yet.

## Architecture

**Expo SDK 56** app using **expo-router** for file-based routing. The entry point is `expo-router/entry` (set in `package.json` `"main"`). Source lives in `src/`, assets in `assets/`.

### Routing

`src/app/_layout.tsx` is the root layout — it wraps everything in `ThemeProvider` and renders `AppTabs` + `AnimatedSplashOverlay`. Screen files:
- `src/app/index.tsx` → Home tab
- `src/app/explore.tsx` → Explore tab

### Platform-specific files

Several components have `.web.tsx` / `.web.ts` variants that Expo's bundler resolves automatically:
- `src/components/app-tabs.tsx` (native) vs `app-tabs.web.tsx` (web) — native uses `NativeTabs` from `expo-router/unstable-native-tabs`; web uses `Tabs`/`TabList`/`TabSlot` from `expo-router/ui`
- `src/components/animated-icon.tsx` vs `animated-icon.web.tsx`
- `src/hooks/use-color-scheme.ts` vs `use-color-scheme.web.ts`

### Theming

`src/constants/theme.ts` exports everything layout/style-related:
- `Colors` — light/dark palettes (`text`, `background`, `backgroundElement`, `backgroundSelected`, `textSecondary`)
- `Fonts` — platform-selected font families (`sans`, `serif`, `rounded`, `mono`)
- `Spacing` — numeric scale (`half`=2 … `six`=64)
- `BottomTabInset`, `MaxContentWidth`

Use `useTheme()` (`src/hooks/use-theme.ts`) to get the current palette. Use `ThemedText` and `ThemedView` for themed primitives; both accept a `type` prop for variants.

### Animations

Uses `react-native-reanimated` (Keyframe API) and `react-native-worklets`. The React Compiler is enabled (`experiments.reactCompiler: true` in `app.json`).

### Path aliases

`tsconfig.json` maps `@/*` → `src/*` and `@/assets/*` → `assets/*`. Always use these aliases for imports.
