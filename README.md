# MineMath

A free, static, installable maths-learning PWA designed around calm, encouraging practice in a friendly block-built world.

## Included in this first build

- Five selectable learning bands: 4–7, 7–11, 11–14, 14–16 and 16+.
- A daily session of 20 activities with hints, explanations and retries.
- Local calendar and progress tracking.
- A small block-building bonus game unlocked after 20 activities.
- Accessibility settings: softer colours, larger text, reduced motion, optional speech.
- Local-only storage and JSON progress export.
- PWA manifest and service worker for offline use.

## Publish on GitHub Pages

1. Create a new **public** GitHub repository named `maths-adventure`.
2. Upload all files and folders in this project to the repository root (not the ZIP file itself).
3. In the repository, open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Select `main` and `/ (root)`, then Save.
6. After GitHub Pages publishes, open the Pages URL once while online so the service worker can cache the app.

## Install on a device

- **iPhone/iPad:** open the published site in Safari → Share → Add to Home Screen.
- **Android:** open the site in Chrome → menu → Install app / Add to Home screen.
- **Desktop:** use the install icon or browser menu where supported.

The first visit must be online to download the app shell. After that, the cached app and bundled activities work offline. Progress is saved only in the browser storage on that device. It is not synced between devices. Export a JSON backup from Settings before clearing browser data.

## Curriculum note

The activity engine is a starter set of generated practice activities using broad England National Curriculum topic areas. It is **not yet a complete or formally validated curriculum scheme of work**. Before using it as a school's full homework provision, each age-band topic sequence and question bank should be reviewed against the relevant programme of study, and the 16+ band should be treated as a transition/foundations extension rather than a single defined national curriculum key stage.

## Important implementation notes

- No account, analytics, external database or third-party runtime library is required.
- A Google font is optionally requested while online; system fonts are used if unavailable. For a fully self-contained offline build, remove the `@import` at the top of `styles.css`.
- The service worker caches same-origin app files. Keep the cache version updated when publishing substantial changes.
- The previous app title was Maths Adventure; the internal local-storage key is retained so existing learning progress is not lost by this rename.
