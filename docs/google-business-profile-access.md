# Google Business Profile API Access Checklist

Use this checklist before switching TUM20 Review Intelligence from Demo Mode to Live Mode.

## What This Dashboard Needs

- Read review data for all connected TUM20 branches.
- Refresh review data on a scheduled sync.
- Keep the first production phase read-only.
- Avoid scraping Google Maps.
- Store Google credentials only in server-side environment variables.

## Google Cloud Setup

1. Create or select a Google Cloud project for TUM20 Review Intelligence.
2. Configure the OAuth consent screen.
3. Create a Web OAuth Client.
4. Add the callback URL:

```text
http://127.0.0.1:3020/api/google/oauth/callback
```

For production, GitHub Pages cannot be the OAuth callback because it cannot run backend code. Add the callback URL for the separate backend that will own OAuth and token refresh:

```text
https://<backend-domain>/api/google/oauth/callback
```

5. Request or enable the Business Profile APIs needed for account, location, notification, and review workflows.
6. Make sure the Google Account authorizing OAuth is an Owner or Manager of the target Business Profiles.

## OAuth Scope

```text
https://www.googleapis.com/auth/business.manage
```

## Local Token Capture

Use this only on a trusted local machine.

```bash
GOOGLE_CLIENT_ID=<client-id>
GOOGLE_CLIENT_SECRET=<client-secret>
GOOGLE_OAUTH_REDIRECT_URI=http://127.0.0.1:3020/api/google/oauth/callback
ALLOW_LOCAL_OAUTH_CAPTURE=true
```

Then open:

```text
http://127.0.0.1:3020/api/google/oauth/start
```

After authorization, copy the refresh token into the secure runtime environment as `GOOGLE_REFRESH_TOKEN`.

## Required Live Environment Variables

```text
GOOGLE_PLACES_API_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REFRESH_TOKEN=
GOOGLE_OAUTH_REDIRECT_URI=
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
```

## Suggested Access Request Copy

```text
We are building an internal review intelligence dashboard for TUM20, a multi-branch restaurant business in Thailand.

The system will read Google Business Profile review data across verified TUM20 locations to help the operations and marketing teams monitor customer feedback, detect recurring service or food-quality issues, and prepare branch-level review reports.

Initial production use is read-only. The dashboard will not publish replies, posts, or location updates until a separate internal approval workflow is implemented.

Requested API usage:
- List Google Business Profile accounts and locations connected to the authorized owner or manager account.
- Read location review data for connected TUM20 branches.
- Refresh review data on a scheduled basis for internal reporting.

Data handling:
- OAuth credentials and refresh tokens will be stored only in server-side environment variables.
- Review content will be displayed only inside the internal dashboard.
- No Google Maps scraping will be used.
```

## Official References

- Google Business Profile APIs: https://developers.google.com/my-business
- Work with review data: https://developers.google.com/my-business/content/review-data
- Implement OAuth: https://developers.google.com/my-business/content/implement-oauth
