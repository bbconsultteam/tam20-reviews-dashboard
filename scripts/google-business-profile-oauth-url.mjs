const scope = "https://www.googleapis.com/auth/business.manage";

const clientId = process.env.GOOGLE_CLIENT_ID;
const redirectUri = process.env.GOOGLE_OAUTH_REDIRECT_URI || "http://127.0.0.1:3020/api/google/oauth/callback";

if (!clientId) {
  console.error("Missing GOOGLE_CLIENT_ID. Add it to your local environment before generating the OAuth URL.");
  process.exit(1);
}

const authorizeUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
authorizeUrl.searchParams.set("client_id", clientId);
authorizeUrl.searchParams.set("redirect_uri", redirectUri);
authorizeUrl.searchParams.set("response_type", "code");
authorizeUrl.searchParams.set("scope", scope);
authorizeUrl.searchParams.set("access_type", "offline");
authorizeUrl.searchParams.set("prompt", "consent");
authorizeUrl.searchParams.set("include_granted_scopes", "true");
authorizeUrl.searchParams.set("state", "local-gbp-setup");

console.log(authorizeUrl.toString());
