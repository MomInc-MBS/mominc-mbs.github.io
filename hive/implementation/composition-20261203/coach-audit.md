# Site audit

Action: `styles`

Scope: index.html local href/src/poster/data; styles adds inline and linked CSS url() one level; no srcset, imports, generated URLs, or nested page traversal

| Source | Reference | Resolved path | Status |
|---|---|---|---|
| html | `onboarding.css` | `onboarding.css` | present |
| html | `setup.mjs` | `setup.mjs` | present |
| html | `/tv/retro-pointer.js` | `tv/retro-pointer.js` | missing |

## External references

- None

## Coverage

CSS `url()` level examined: yes
CSS files: `onboarding.css`
