const required = [
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  "GOOGLE_OAUTH_REDIRECT_URI",
  "GBP_ACCOUNT_ID"
];

const locationVars = [
  "GBP_LOCATION_CHAENGWATTANA_14",
  "GBP_LOCATION_SAIMAI",
  "GBP_LOCATION_DONMUEANG",
  "GBP_LOCATION_RATCHADA_SUTTHISAN",
  "GBP_LOCATION_ON_NUT_PHATTHANAKAN",
  "GBP_LOCATION_RAMINTRA_WATCHARAPOL",
  "GBP_LOCATION_SAPHAN_KHWAI_INTHAMARA",
  "GBP_LOCATION_RATCHAPHRUEK",
  "GBP_LOCATION_KASET_NAWAMIN"
];

function hasValue(key) {
  return typeof process.env[key] === "string" && process.env[key].trim().length > 0;
}

function statusLine(key) {
  return `${hasValue(key) ? "OK" : "MISSING"} ${key}`;
}

const missingRequired = required.filter((key) => !hasValue(key));
const configuredLocations = locationVars.filter(hasValue);
const missingLocations = locationVars.filter((key) => !hasValue(key));

console.log("Google Business Profile API preflight");
console.log("");
required.forEach((key) => console.log(statusLine(key)));
console.log(`${hasValue("GOOGLE_REFRESH_TOKEN") ? "OK" : "MISSING"} GOOGLE_REFRESH_TOKEN`);
console.log("");
console.log(`Configured locations: ${configuredLocations.length}/${locationVars.length}`);
missingLocations.forEach((key) => console.log(`MISSING ${key}`));
console.log("");

if (missingRequired.length > 0 || configuredLocations.length === 0) {
  console.log("Result: NOT READY");
  console.log("Next: add the missing environment variables, then run this preflight again.");
  process.exitCode = 1;
} else if (!hasValue("GOOGLE_REFRESH_TOKEN")) {
  console.log("Result: OAUTH REQUIRED");
  console.log("Next: run `npm run gbp:oauth-url`, open the URL, approve with the GBP owner/admin account, then store the refresh token securely.");
  process.exitCode = 2;
} else {
  console.log("Result: READY FOR LIVE REVIEW SYNC");
}
