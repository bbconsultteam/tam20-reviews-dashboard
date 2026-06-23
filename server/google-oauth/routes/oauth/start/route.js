import { NextResponse } from "next/server";

const GBP_SCOPE = "https://www.googleapis.com/auth/business.manage";

function getRedirectUri(request) {
  return process.env.GOOGLE_OAUTH_REDIRECT_URI || new URL("/api/google/oauth/callback", request.url).toString();
}

export async function GET(request) {
  const clientId = process.env.GOOGLE_CLIENT_ID;

  if (!clientId) {
    return NextResponse.json(
      {
        status: "missing_configuration",
        message: "Set GOOGLE_CLIENT_ID and GOOGLE_OAUTH_REDIRECT_URI before starting Google OAuth."
      },
      { status: 500 }
    );
  }

  const state = crypto.randomUUID();
  const redirectUri = getRedirectUri(request);
  const authorizeUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");

  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("response_type", "code");
  authorizeUrl.searchParams.set("scope", GBP_SCOPE);
  authorizeUrl.searchParams.set("access_type", "offline");
  authorizeUrl.searchParams.set("prompt", "consent");
  authorizeUrl.searchParams.set("include_granted_scopes", "true");
  authorizeUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authorizeUrl);
  response.cookies.set("gbp_oauth_state", state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 10 * 60,
    path: "/"
  });

  return response;
}
