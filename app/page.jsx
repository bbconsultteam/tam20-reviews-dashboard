import DashboardClient from "@/app/dashboard-client";
import { getReviewDashboardData } from "@/lib/google";
import { buildInsights, enrichReviews, sortNewestReviews } from "@/lib/rules";

export default async function Home() {
  const data = await getReviewDashboardData();
  const reviews = enrichReviews(data.reviews, data.branches);
  const insights = buildInsights(data.branches, data.reviews);
  const newestReviews = sortNewestReviews(reviews);
  const ratingSortedBranches = [...data.branches].sort(
    (a, b) => b.branchHealth - a.branchHealth || b.rating - a.rating
  );

  return (
    <DashboardClient
      data={data}
      insights={insights}
      reviews={newestReviews}
      branches={ratingSortedBranches}
    />
  );
}
