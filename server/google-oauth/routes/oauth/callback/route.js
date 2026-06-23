import { NextResponse } from "next/server";

function textResponse(message, status = 200) {
  return new NextResponse(message, {
    status,
    headers: { "Content-Type": "text/plain; charset=utf-8" }
  });
}

function getRedirectUri(request) {
  return process.env.GOOGLE_OAUTH_REDIRECT_URI || new URL("/api/google/oauth/callback", request.url).toString();
}

async function exchangeCodeForTokens(code, redirectUri) {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: "authorization_code"
    })
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`Google token exchange failed: ${response.status} ${detail}`);
  }

  return response.json();
}

export async function GET(request) {
  const url = new URL(request.url);
  const error = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const savedState = request.cookies.get("gbp_oauth_state")?.value;

  if (error) {
    return textResponse(`Google OAuth was not completed: ${error}`, 400);
  }

  if (!code) {
    return textResponse("Google OAuth callback did not include an authorization code.", 400);
  }

  if (!state || !savedState || state !== savedState) {
    return textResponse("Google OAuth state check failed. Please restart the connection flow.", 400);
  }

  const captureEnabled = process.env.ALLOW_LOCAL_OAUTH_CAPTURE === "true";
  const hasClientSecret = process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET;

  if (process.env.NODE_ENV === "production" || !captureEnabled || !hasClientSecret) {
    return textResponse(
      [
        "Google OAuth authorization code received.",
        "",
        "Token exchange is disabled in this environment to avoid exposing refresh tokens.",
        "To capture the refresh token safely, run locally with:",
        "ALLOW_LOCAL_OAUTH_CAPTURE=true",
        "GOOGLE_CLIENT_ID=<client-id>",
        "GOOGLE_CLIENT_SECRET=<client-secret>",
        "GOOGLE_OAUTH_REDIRECT_URI=http://127.0.0.1:3020/api/google/oauth/callback"
      ].join("\n")
    );
  }

  const tokens = await exchangeCodeForTokens(code, getRedirectUri(request));
  const response = textResponse(
    [
      "Google OAuth token exchange completed locally.",
      "",
      "Add this to your secure environment variables. Do not commit it:",
      `GOOGLE_REFRESH_TOKEN=${tokens.refresh_token || "(Google did not return a refresh token; revoke access and retry with prompt=consent.)"}`,
      "",
      `Access token expires in ${tokens.expires_in || "unknown"} seconds.`
    ].join("\n")
  );

  response.cookies.delete("gbp_oauth_state");
  return response;
}
