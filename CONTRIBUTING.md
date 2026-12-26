# Contributing

Thanks for your interest in contributing to AniList Tracker! This is a
solo/small-team project maintained in spare time, so please be patient with
review times.

## Getting started

1. Fork the repository (or, if you have write access, clone it directly)
2. Install dependencies (Node.js 20.19+, 22.12+ or 24+):
   ```bash
   npm ci
   ```
3. Copy `.env.example` to `.env` and fill in the required values (see the
   [README](./README.md) for details on the OAuth setup and the backend
   service)
4. For a stable extension ID during local development (useful for testing
   OAuth without re-registering a redirect URI on every reload), use:
   ```bash
   npm run build:dev
   ```
   This uses `dev-key.txt` to keep a consistent extension ID across reloads.

## Branch workflow

- `main` is protected. All changes land there via pull request only — no
  direct pushes, no force pushes.
- Base your feature branches on `main` and open pull requests against it.
- Releases are tagged on `main` (`vX.Y.Z`).

## Code style

- **TypeScript**, strict mode.
- Favor clear naming and structure over comments that just restate what
  the code does. Comments are welcome (and encouraged) when they explain a
  non-obvious *why* — a workaround for a specific site's quirky DOM, a
  constraint from the AniList API, a browser-specific gotcha, etc.
- Keep parsers consistent with the existing `SiteParser` interface pattern
  in `src/parsers/`. If you're adding support for a new site, see the
  "Adding a New Site" section in the README.
- Run the type checker and the tests before opening a PR:
  ```bash
  npm run typecheck
  npm test
  ```

## Changing dependencies

Use npm 11 to add, remove or update dependencies. npm 10 (bundled with Node.js
20 and 22) crashes with `Cannot read properties of null` on `npm update` and
when regenerating `package-lock.json`:

```bash
npx npm@11 install --save-dev <package>
npx npm@11 update
```

Installing from the lockfile with `npm ci` works with npm 10.

## Pull requests

- Every PR triggers CI (`typecheck`, `test` and `build`) — make sure all
  three pass.
- Keep PRs focused on a single change (one site parser, one bug fix, one
  feature) where possible; it makes review much faster.
- Describe **what** changed and **why**, and mention which site(s) you
  tested on if relevant (DOM-based parsers are easy to break silently).

## Adding support for a new reading/streaming site

See the "Adding a New Site" section in the [README](./README.md) for the
exact steps (parser class, `SupportedSite` registration, catalog entry in
`src/sites/catalog.ts`). New sites must be `access: "optional"`; never add
them to `public/manifest.json`.

Only officially licensed sites are listed publicly in the README/store
descriptions — scanlation site support may still be accepted but won't be
advertised.

## Reporting bugs / requesting features

Please use the issue templates. For anything security-related, see
[SECURITY.md](./SECURITY.md) instead of opening a public issue.
