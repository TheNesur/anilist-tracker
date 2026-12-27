# Privacy Policy — AniList Tracker

**Last updated:** December 27, 2026

## Overview

AniList Tracker is a browser extension that detects manga, manhwa, and anime titles on supported reading and streaming sites — and, on a best-effort basis, on other sites too — then syncs your progress to your AniList account. This policy explains what data the extension accesses, what is sent to our servers, and how it is handled.

## Data stored locally on your device

The extension stores the following data **locally on your device** using the browser's built-in storage API. This data never leaves your device unless stated otherwise below.

- **AniList OAuth access token** — used to authenticate API requests to AniList on your behalf
- **AniList user ID and username** — used to fetch and update your progress
- **Title mappings** — associations between titles on reading/streaming sites and their corresponding AniList entries
- **Cached AniList progress** — a local, periodically refreshed copy of your own manga progress (chapter numbers only), used to power the optional catalog status feature described below without re-fetching it from AniList on every page. It is a cache of data already fetched for your account, never new data, and is never sent anywhere.
- **Preferences** — theme, auto-update, auto-map, catalog status display, and title-matching contribution settings

## Data sent to our servers

### Authentication (always required)

To sign in, the extension exchanges an OAuth authorization code for an access token via our authentication endpoint (`auth.mraitchkovitch.fr`). This endpoint does not store your token, your code, or any personal data — it performs the exchange and returns the result to the extension.

### Generic title detection (when a site is not on our supported list)

If you open a page on a site we don't have a dedicated parser for, the extension attempts to detect the title and chapter/episode number directly from the page (title tag, headings, URL) — this processing happens **entirely on your device**, nothing is sent anywhere for this step.

### Catalog progress status (opt-in, disabled by default)

On supported catalog/homepage listings, the extension can optionally highlight titles you've already linked to AniList with a color and status label (up to date, behind, or not started), plus a neutral badge for titles it doesn't recognize yet. This feature is **off by default** and only activates if you enable "Show progress status on catalog pages" in the extension's settings.

When enabled:
- The extension reads the titles and latest chapter numbers already visible on the page — this happens **entirely on your device**, nothing about the page content or which titles you're browsing is sent anywhere
- To know whether each title is up to date, it fetches your own manga progress from the AniList API (the same API already used elsewhere in the extension, see [Third-party services](#third-party-services)) in a single batched request rather than one per title, and caches the result locally for a short time to avoid repeated requests
- No new data is sent to AniList beyond what's already required to authenticate and read your own list — this feature only changes how that existing data is fetched (in bulk) and reused (cached locally)
- Nothing related to this feature is sent to our own servers (`auth.mraitchkovitch.fr`)

### Community title matching

#### Looking up a title (automatic)

When you are signed in and AniList's search returns no result for a detected title, the extension asks our server whether a correction is already known for it. This happens even if you have not enabled contributions. The request contains the title **as detected on the page** and the media type (manga or anime). It does not contain your AniList token or account ID. The server normalizes the title to search for it, and neither stores nor logs it.

#### Contributing a correction (opt-in, disabled by default)

If you enable "Contribute title matches", a correction is sent only when AniList's first search for the detected title returned no result and you then pick the entry yourself, or change the community suggestion made for it.

The extension sends:
- The title as detected on the page
- The media type (manga or anime)
- The AniList entry you selected (its ID and title)
- The **hostname only** of the site you were on (e.g. `example.com`), never the full page URL or any content of the page itself
- Your AniList access token, so that the server can ask AniList for your account ID. The server does not store or log the token

The server stores:
- The title both as detected and in a normalized form (lowercase, without punctuation or accents)
- The media type, the AniList entry ID and title, and the hostname
- A pseudonymized identifier derived from your AniList account ID with a keyed one-way function (HMAC), used to limit abuse without storing your account ID
- The date of the submission

Submitting another correction for the same title replaces your previous one. A correction is suggested to other users once several different accounts have submitted it. The maintainer can review submitted titles and hostnames, remove them, and add corrections that are suggested without that threshold.

### Reporting problems

The popup lets you report a problem: a wrong title match, a title that can't be found on AniList, a title or chapter detected wrongly, or a site where detection doesn't work. Reports are sent only when you press "Send", and work independently of the "Contribute title matches" setting.

A report sends:
- The type of problem you selected and the optional note you typed
- The **hostname only** of the site you were on (e.g. `example.com`), never the full page URL or any content of the page itself
- The detected title and media type when there is one, and the AniList entry involved (its ID and title) when the report is about a specific match
- For reports that are not about a specific match, which part of the popup you reported from (for example, "detection failed")
- Your AniList access token, used only to derive the same pseudonymized identifier as above. The server does not store or log the token

The server stores the report with the title both as detected and in normalized form, the pseudonymized identifier and the date. Reports are reviewed by the maintainer to fix detection on sites and to correct bad title matches. A match reported as wrong by several different accounts is temporarily no longer suggested to other users until it is reviewed. Please don't include personal information in the note.

### How long we keep it

Contributions and reports do not expire automatically. They are kept until the maintainer removes them or resolves the report.

## Third-party services

The extension communicates with the following services:

- **AniList API** (`https://graphql.anilist.co`) — to authenticate your account, search for media entries, read your current progress (individually or in bulk for the catalog status feature), and update it
- **Authentication endpoint** (`https://auth.mraitchkovitch.fr`) — to exchange the OAuth authorization code for an access token, and to handle the community title-matching and problem reporting features described above

Our server runs behind **Cloudflare**, so requests to it pass through Cloudflare's network. The server uses your IP address to limit the number of requests; the application keeps it in memory only and does not store it in its database.

No analytics, tracking, or advertising services are used.

## Data sharing

Your data is **never sold or shared** with third parties for their own purposes. The services listed above only receive what is needed to run the features described here. Community title-matching data (when you opt in) is used exclusively to power the title-suggestion feature within the extension itself, and is never published, exported, or made accessible outside of that purpose.

## Permissions

- **Storage**: to save your authentication token, user ID, title mappings, and cached progress locally
- **Tabs**: to detect the URL of the active tab, determine whether the current page is on a supported site, and open the AniList login page in a normal browser tab during authentication
- **Alarms**: to schedule badge clearing on the extension icon after a progress update
- **Scripting** and **activeTab**: on sites not covered by our supported list, to detect the title only when you open the extension popup on that tab. **Scripting** is also used to inject the content script automatically on the optional sites you turn on, including in tabs of those sites that are already open
- **Host permissions** (`graphql.anilist.co`, `auth.mraitchkovitch.fr`, supported reading/streaming sites): to communicate with the AniList API, our authentication endpoint, and to inject the content script on supported pages
- **Optional host permissions** (specific supported sites, listed explicitly, never all websites): requested only when you turn a site on in the extension, and removable by turning it off. Sites that were already supported before version 0.6.1 stay declared as host permissions, and you can still turn tracking off for each of them in the extension settings (the content script then does nothing on that site)

## Data deletion

You can remove all data stored **locally on your device** at any time by:

1. Right-clicking the extension icon → "Remove extension", or
2. Going to your browser's extension settings and clearing the extension's data

You can also revoke the extension's access to your AniList account at [AniList App Settings](https://anilist.co/settings/apps).

If you want your past contributions or reports removed from our server, open an issue on the GitHub repository (see [Contact](#contact)) — we can locate and delete entries tied to your account using your AniList user ID.

## Contact

For any questions regarding this privacy policy, please open an issue on the [GitHub repository](https://github.com/TheNesur/anilist-tracker/issues).