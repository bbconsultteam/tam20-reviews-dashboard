import { branches, sampleReviews } from "@/data/branches";

const GBP_SCOPE = "https://www.googleapis.com/auth/business.manage";

async function refreshAccessToken() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } = process.env;

  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) {
    return null;
  }

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: GOOGLE_REFRESH_TOKEN,
      grant_type: "refresh_token",
      scope: GBP_SCOPE
    })
  });

  if (!response.ok) {
    throw new Error(`Google OAuth refresh failed: ${response.status}`);
  }

  const data = await response.json();
  return data.access_token;
}

function getConfiguredLocations() {
  return branches
    .map((branch) => ({
      ...branch,
      gbpLocationId: process.env[`GBP_LOCATION_${branch.id.toUpperCase().replaceAll("-", "_")}`]
    }))
    .filter((branch) => branch.gbpLocationId);
}

function normalizeGbpReview(review, branchId) {
  const reviewer = review.reviewer || {};
  const starRating = review.starRating || "";
  const ratingMap = {
    ONE: 1,
    TWO: 2,
    THREE: 3,
    FOUR: 4,
    FIVE: 5
  };

  return {
    id: review.reviewId,
    branchId,
    author: reviewer.displayName || "Google user",
    rating: ratingMap[starRating] || 0,
    time: review.updateTime || review.createTime || "",
    text: review.comment || "",
    source: "Google Business Profile",
    reviewReply: review.reviewReply || null
  };
}

export async function fetchBusinessProfileReviews() {
  const accountId = process.env.GBP_ACCOUNT_ID;
  const locations = getConfiguredLocations();
  const accessToken = await refreshAccessToken();

  if (!accountId || !accessToken || locations.length === 0) {
    return {
      mode: "demo",
      reviews: sampleReviews,
      message: "Demo mode: add Google Business Profile env vars to enable live review sync."
    };
  }

  const allReviews = [];

  for (const branch of locations) {
    const url = new URL(
      `https://mybusiness.googleapis.com/v4/accounts/${accountId}/locations/${branch.gbpLocationId}/reviews`
    );
    url.searchParams.set("pageSize", "50");
    url.searchParams.set("orderBy", "updateTime desc");

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${accessToken}`
      },
      next: { revalidate: 3600 }
    });

    if (!response.ok) {
      throw new Error(`GBP reviews failed for ${branch.name}: ${response.status}`);
    }

    const data = await response.json();
    allReviews.push(...(data.reviews || []).map((review) => normalizeGbpReview(review, branch.id)));
  }

  return {
    mode: "live",
    reviews: allReviews,
    message: "Live mode: reviews synced from Google Business Profile."
  };
}

export async function fetchPlacesSummary() {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY;

  if (!apiKey) {
    return {
      mode: "demo",
      branches
    };
  }

  const results = await Promise.all(
    branches.map(async (branch) => {
      const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "places.id,places.displayName,places.formattedAddress,places.nationalPhoneNumber,places.rating,places.userRatingCount"
        },
        body: JSON.stringify({
          textQuery: `${branch.name} ${branch.address}`,
          languageCode: "th",
          regionCode: "TH"
        }),
        next: { revalidate: 21600 }
      });

      if (!response.ok) {
        return branch;
      }

      const data = await response.json();
      const place = data.places?.[0];

      if (!place) {
        return branch;
      }

      return {
        ...branch,
        placeId: place.id ?? branch.placeId,
        rating: place.rating ?? branch.rating,
        reviewCount: place.userRatingCount ?? branch.reviewCount,
        address: place.formattedAddress ?? branch.address,
        phone: place.nationalPhoneNumber ?? branch.phone
      };
    })
  );

  return {
    mode: "live",
    branches: results
  };
}

export async function getReviewDashboardData() {
  const [reviewResult, placeResult] = await Promise.all([
    fetchBusinessProfileReviews(),
    fetchPlacesSummary()
  ]);

  return {
    mode: reviewResult.mode === "live" || placeResult.mode === "live" ? "live" : "demo",
    branches: placeResult.branches,
    reviews: reviewResult.reviews,
    syncMessage: reviewResult.message,
    updatedAt: new Date().toISOString()
  };
}
