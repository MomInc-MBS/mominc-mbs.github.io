# Site audit

Action: `styles`

Scope: index.html local href/src/poster/data; styles adds inline and linked CSS url() one level; no srcset, imports, generated URLs, or nested page traversal

| Source | Reference | Resolved path | Status |
|---|---|---|---|
| css:gala.css | `/handborne/fonts/anton.ttf` | `handborne/fonts/anton.ttf` | missing |
| css:gala.css | `/handborne/fonts/vt323.ttf` | `handborne/fonts/vt323.ttf` | missing |
| html | `armory.css?v=menus1` | `armory.css` | present |
| html | `gala.css?v=menus1` | `gala.css` | present |
| html | `/gala/weapon-station.css?v=training1` | `gala/weapon-station.css` | missing |
| html | `/play/djscratch/` | `play/djscratch` | missing |
| html | `/shader-effects.css` | `shader-effects.css` | missing |
| html | `/shader-entry.mjs` | `shader-entry.mjs` | missing |
| html | `/tv/?ch=goon` | `tv` | missing |
| html | `/tv/assets/mom-inc-mark.png` | `tv/assets/mom-inc-mark.png` | missing |
| html | `/tv/dj-identity.js` | `tv/dj-identity.js` | missing |
| html | `/tv/game-loader.js?v=1` | `tv/game-loader.js` | missing |
| html | `/tv/mbs-channels.js` | `tv/mbs-channels.js` | missing |
| html | `/tv/phone-layout.js` | `tv/phone-layout.js` | missing |
| html | `/tv/retro-pointer.js` | `tv/retro-pointer.js` | missing |
| html | `/tv/run-progress.js` | `tv/run-progress.js` | missing |
| html | `/tv/state.js?mbs-rev=visit-hour-2` | `tv/state.js` | missing |

## External references

- None

## Coverage

CSS `url()` level examined: yes
CSS files: `armory.css`, `gala.css`
