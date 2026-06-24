# TUM20 Review Intelligence

Internal unlisted dashboard prototype for monitoring, analyzing, and managing Google Reviews across 9 TUM20 branches.

Credit: by BRANDBOOST INTELLIGENCE

## Current Stage

This build is Stage 1-2 from the master brief:

- Demo Mode with 9 branches
- Liquid-glass visual prototype
- Official TUM20 logo asset
- Overview, Reviews, Issues, Branches, Insights, Reports guardrail, Settings, and About sections
- Branch rating movement dashboard
- Filtered average rating by branch and selected time range
- Review queue focused on customer review text, actual star rating, branch, and workflow status
- Mock issue workflow, review detail drawer, and export guardrail
- `noindex, nofollow` metadata

Google Business Profile sync is intentionally not enabled yet. It requires Google approval, verified account access, OAuth setup, and production data retention review.

## GitHub Pages Deployment

This project is configured for GitHub Pages static hosting.

```bash
npm run build
```

The static site is exported to:

```text
out/
```

GitHub Actions workflow:

```text
.github/workflows/deploy-github-pages.yml
```

After the repository is created on GitHub, enable Pages with **GitHub Actions** as the source. Every push to `main` will build and deploy the dashboard.

## Run Locally

```bash
npm install
npm run dev
```

If the machine does not expose `npm` on PATH, use the bundled Node runtime from the Company OS workspace:

```bash
PATH=/Users/mkt/Downloads/MEEN_Company/.tools/node-v22.16.0-darwin-arm64/bin:$PATH npm run dev
```

## Environment Variables

Demo Mode works without credentials. GitHub Pages cannot use these server-side variables directly because it is static hosting. Keep them for the future backend or local/server testing only.

```bash
GOOGLE_PLACES_API_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REFRESH_TOKEN=
GBP_ACCOUNT_ID=
GBP_LOCATION_CHAENGWATTANA_14=
GBP_LOCATION_SAIMAI=
GBP_LOCATION_DONMUEANG=
GBP_LOCATION_RATCHADA_SUTTHISAN=
GBP_LOCATION_ON_NUT_PHATTHANAKAN=
GBP_LOCATION_RAMINTRA_WATCHARAPOL=
GBP_LOCATION_SAPHAN_KHWAI_INTHAMARA=
GBP_LOCATION_RATCHAPHRUEK=
GBP_LOCATION_KASET_NAWAMIN=
ADMIN_EDIT_PIN=
CRON_SECRET=
```

## Google Business Profile API Preflight

The live API path is prepared, but GitHub Pages is static and cannot store secrets, run OAuth callbacks, or refresh tokens. Use these commands only in a secure local or backend environment:

```bash
npm run gbp:preflight
npm run gbp:oauth-url
```

`gbp:preflight` checks whether the OAuth client, account id, and branch location ids are configured. `gbp:oauth-url` generates the Google consent URL for the `https://www.googleapis.com/auth/business.manage` scope.

## Security Notes

- Do not put Google credentials in frontend code.
- GitHub Pages should stay frontend-only.
- Any future write or reply action must be checked server-side before mutation is built.
- Google-sourced review content needs retention configuration before production.
- Current UI actions are prototype/local-state only.

## Google Business Profile Access Flow

GitHub Pages cannot run Google OAuth callbacks, cron jobs, or server-side token refresh. Use GitHub Pages for the client dashboard, then connect Google Business Profile through a separate backend after access is approved.

The old server route drafts are kept under:

```text
server/google-oauth/
```

Use the checklist and request copy in:

```text
docs/google-business-profile-access.md
```

Official references:

- Google Business Profile APIs: https://developers.google.com/my-business
- Work with review data: https://developers.google.com/my-business/content/review-data
- Implement OAuth: https://developers.google.com/my-business/content/implement-oauth

## Build Check

```bash
npm run build
```

Known residual risk: `npm audit` reports a moderate `postcss` advisory through the current Next.js release line. `npm audit fix --force` suggests a breaking downgrade path, so this should be revisited when Next.js publishes a patched compatible version.
