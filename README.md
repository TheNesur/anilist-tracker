# AniList Tracker

> Automatically sync your manga, manhwa, and anime progress to AniList — directly from your reading or streaming site.

![Manifest V3](https://img.shields.io/badge/Manifest-V3-blue)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)
![Version](https://img.shields.io/badge/version-0.6.1-green)
[![License](https://img.shields.io/badge/License-PolyForm%20Noncommercial-orange)](./LICENSE.md)
[![Edge Add-ons](https://img.shields.io/badge/Edge%20Add--ons-available-0078D4?logo=microsoftedge)](https://microsoftedge.microsoft.com/addons/detail/anilist-tracker)

---

<!-- Screenshot placeholder -->
<!-- ![Demo](docs/demo.gif) -->

---

## Features

- **Auto-detection** — reads title and chapter/episode directly from the page DOM, no manual input
- **Generic detection fallback** — on sites without a dedicated parser, the extension still attempts to detect the title and chapter/episode on a best-effort basis
- **Catalog progress status** (opt-in) — on supported catalog/homepage listings, titles already linked to AniList are highlighted with a color (up to date, behind, or not started) and a badge; unlinked titles get a neutral, clickable badge. Disabled by default.
- **Community title matching** — when AniList's search can't find a title automatically, corrections manually resolved by users can (opt-in) help other users hit the same title instantly, once independently confirmed by several accounts
- **One-click sync** — update your AniList progress without leaving the page
- **Progress guard** — never accidentally downgrades your progress
- **Title mapping** — remembers site title → AniList entry associations for instant future detection
- **Anime & Manga** — tracks both reading and watching progress
- **Auto-update mode** — optionally skip the confirmation step entirely
- **Dark & light theme** — follows your preference
- **EN/FR localization** — full interface in English and French
- **Secure OAuth 2.0** — your password is never stored; token exchange happens server-side
- **Privacy-conscious** — every data-sharing feature is opt-in and clearly disclosed, see [PRIVACY.md](./PRIVACY.md)

---

## Supported Sites

### Manga & Webtoon

| Site | URL |
|------|-----|
| MangaDex | mangadex.org |
| MangaPlus | mangaplus.shueisha.co.jp |
| Webtoon | webtoons.com |
| Asura Comics | asuracomic.net |
| Flame Comics | flamecomics.xyz |
| Reaper Scans | reaperscans.com |
| Raijin Scans | raijin-scans.fr |
| Aniverse | aniverse.fr |
| Anime Sama | anime-sama.fr |

### Anime

| Site | URL |
|------|-----|
| Crunchyroll | crunchyroll.com |
| Voir Anime | voir-anime.to |
| Anime Sama | anime-sama.fr |
| Aniverse | aniverse.fr |
| Aniwatch | aniwatch.cx |

> The same list is available in the extension settings.

### Any other site

If a site isn't in our supported list, the extension attempts **generic detection** — reading the page title, headings, and URL to guess the manga/anime title and chapter/episode number. It's less reliable than a dedicated parser, but it means the extension isn't limited to a fixed list of sites.

---

## Installation

### From the Store

| Store | Status |
|-------|--------|
| [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/hegknpgmdcadfdadbbadpkabndogneoi) | ✅ Available |
| [Chrome Web Store](https://chromewebstore.google.com/detail/anilist-tracker/jfpamdighodolhbeepemgphglgepgcoc) | ✅ Available |
| Opera Add-ons | ⏳ Under review |

### Manual / Development

Building and running the extension yourself for personal, noncommercial use is allowed. See [LICENSE.md](./LICENSE.md) for the terms.

**Prerequisites:** Node.js 20.19+, 22.12+ or 24+, npm

```bash
git clone https://github.com/TheNesur/anilist-tracker.git
cd anilist-tracker
npm install
```

**Configure environment** — create a `.env` file at the project root:

```env
# Client ID of your own AniList API client (https://anilist.co/settings/developer)
VITE_ANILIST_CLIENT_ID=your_anilist_client_id
# Redirect URI registered in your AniList client: the landing page served by your own backend
VITE_ANILIST_REDIRECT_URI=https://your-backend.example/oauth-return
# Endpoint of your own backend that exchanges the OAuth code for an access token
VITE_TOKEN_ENDPOINT=https://your-backend.example/callback
```

> The redirect URI points to the backend, not to the extension itself — the OAuth flow opens in a normal browser tab (sharing your existing AniList session) and the backend serves a landing page that the extension detects and closes automatically. No need to look up your extension ID.

> The `CLIENT_SECRET` is **never bundled** in the extension. Token exchange is handled server-side — see [Security](#security). The backend that powers authentication and community title matching lives in a separate repository: [anilist-tracker-backend](https://github.com/TheNesur/anilist-tracker-backend).

**Build:**

```bash
npm run build
```

For a stable local extension ID during development (useful for testing OAuth without re-registering a redirect URI on every reload), see `npm run build:dev` and `dev-key.txt` in the repository.

**Load in browser:**

1. Go to `edge://extensions/` or `chrome://extensions/`
2. Enable **Developer mode**
3. Click **Load unpacked** → select the `dist/` folder

---

## How It Works

```
You open a chapter or episode page
        ↓
Content script detects title + chapter/episode from the DOM
(or, on unsupported sites, generic detection runs on demand)
        ↓
Background worker looks up your title mapping, searches AniList,
or checks the community title-matching database as a last resort
        ↓
Your current AniList progress is fetched
        ↓
You open the popup → confirm the update (or it's automatic)
        ↓
AniList progress is updated via GraphQL API
```

On supported catalog/homepage listings, an optional, separate flow runs alongside the above: the page's title cards are matched against your existing title mappings, your full AniList manga progress is fetched in a single batched request and cached locally, and each already-mapped card is annotated with a status badge — all without leaving the page.

---

## Architecture

```
src/
├── background/         # Service worker — OAuth, AniList API, message routing, alias system
├── content/
│   ├── index.ts        # Content script — chapter/episode detection on enabled sites
│   ├── dynamic-entry.ts # Entry of the content/dynamic.js bundle injected on optional sites
│   └── catalog.ts       # Content script — optional catalog/homepage status overlay
├── parsers/
│   ├── manga/           # Site-specific DOM parsers (manga/webtoon)
│   ├── anime/            # Site-specific DOM parsers (anime)
│   ├── catalog/           # Site-specific catalog/homepage parsers (progress status overlay)
│   ├── generic.ts        # Best-effort detection for unsupported sites
│   └── index.ts          # Parser factory
├── popup/               # Extension popup UI
├── options/              # Settings page
├── onboarding/           # First-run page: choose which sites to enable (manga / anime)
├── sites/                # Site catalog, enabled-sites state, permission requests, sites page
├── types/                # Shared TypeScript types
└── utils/                # AniList GraphQL client, storage, i18n
_locales/
├── en/messages.json    # English strings
└── fr/messages.json    # French strings
```

The OAuth token exchange and community title-matching endpoints are handled by a separate backend service — see [anilist-tracker-backend](https://github.com/TheNesur/anilist-tracker-backend).

---

## Adding a New Site

1. Create a parser class in `src/parsers/manga/` or `src/parsers/anime/` implementing `SiteParser`
2. Add the site id to `SupportedSite` in `src/types/index.ts`
3. Register the parser in `src/parsers/index.ts` → `resolveParser()`
4. Add the site to `src/sites/catalog.ts` (display name, kinds, hostnames, `official`, `defaultEnabled`) with `access: "optional"`

**Do not add the site to `public/manifest.json`.** New required host permissions or content script matches make the browser disable the extension on update until the user accepts them. Sites with `access: "optional"` are declared in `optional_host_permissions` (generated from the catalog at build time), requested at runtime when the user turns the site on, and injected through `chrome.scripting.registerContentScripts` using the separate `content/dynamic.js` bundle (`vite.content.config.ts`). The existing sites keep `access: "static"` and stay in the manifest as they were in 0.6.0.

`npm run build` runs `scripts/check-permissions.mjs`, which fails if the built manifest requires anything beyond `scripts/frozen-manifest.json`.

```typescript
export class MySiteParser implements SiteParser {
  site: SupportedSite = "mysite";

  isChapterPage(): boolean {
    return /\/chapter\/\d+/.test(window.location.pathname);
  }

  detect(): MediaDetection | null {
    if (!this.isChapterPage()) return null;
    const title = document.querySelector("h1")?.textContent?.trim() ?? null;
    const chapter = parseInt(
      window.location.pathname.match(/\/chapter\/(\d+)/)?.[1] ?? ""
    );
    if (!title || isNaN(chapter)) return null;
    return {
      title,
      progress: chapter,
      mediaType: "MANGA",
      source: this.site,
      url: window.location.href,
    };
  }
}
```

### Adding catalog progress status for a site

Optional, and independent from the chapter-page parser above:

1. Create a parser class in `src/parsers/catalog/` implementing `CatalogParser` (`isCatalogPage()` + `detectEntries()`, returning each card's element, title, latest chapter, and URL)
2. Register it in `src/parsers/catalog/index.ts` → `getCatalogParser()`
3. Titles should go through the same normalization as the site's chapter-page parser (`cleanTitle` / `stripScanlationSuffix`), so lookups against existing `titleMappings` actually match

---

## Security

The AniList `CLIENT_SECRET` is **never bundled** in the extension. The OAuth token exchange happens via a dedicated backend endpoint that holds the secret server-side and returns only the `access_token` to the extension.

Additional security measures:
- CSRF state parameter on every OAuth flow
- Extension ID allowlist on the backend
- Origin enforcement middleware
- Rate limiting on the token and title-matching endpoints
- Tokens are never logged
- Community title-matching submissions are tied to a pseudonymized (HMAC-derived) identifier rather than your raw AniList account ID, and require a valid AniList access token to submit — preventing anonymous spam
- Generic detection scripts are injected on demand only, scoped to the active tab (`activeTab`), never running automatically in the background

---

## Tech Stack

- **TypeScript** + **Vite** + **CRXJS** (Manifest V3)
- **AniList GraphQL API** (OAuth 2.0 Authorization Code flow)
- **Chrome Extensions API** (`storage`, `tabs`, `alarms`, `scripting`, `activeTab`)
- **i18n** — EN/FR via `_locales`
- **Express** + **SQLite** backend on a personal VPS for authentication and community title matching

---

## Contributing

1. Fork the repository
2. Create a feature branch from `main`: `git checkout -b feature/my-feature`
3. Commit your changes
4. Open a Pull Request toward `main`

Please keep PRs focused and avoid mixing unrelated changes.

By submitting a pull request, you agree that your contribution is provided under the project's license, and that the maintainer may relicense it, including under commercial terms.

---

## Privacy

No analytics, no tracking, no ads. All data stays on your device by default; the only data-sharing feature (community title matching) is opt-in and fully disclosed.

See [PRIVACY.md](./PRIVACY.md) for the full privacy policy.

---

## License

Licensed under the [PolyForm Noncommercial License 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0) with additional terms — see [LICENSE.md](./LICENSE.md).

- Noncommercial use, personal builds and forks are allowed.
- Commercial use requires written permission.
- Publishing this software, or a modified version of it, on any extension store requires written permission.

To request a commercial license or a permission, [open an issue](https://github.com/TheNesur/anilist-tracker/issues).
