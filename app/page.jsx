import DashboardClient from "@/app/dashboard-client";
import { getReviewDashboardData } from "@/lib/google";
import { buildInsights, enrichReviews, sortNewestReviews } from "@/lib/rules";

export default async function Home() {
  const data = await getReviewDashboardData();
  const reviews = enrichReviews(data.reviews, data.branches);
  const insights = buildInsights(data.branches, data.reviews);
  const newestReviews = sortNewestReviews(reviews);
  const ratingSortedBranches = [...data.branches]
    .sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount)
    .map(({ id, code, cluster, isNewBranch, rating, ratingDelta, reviewCount }) => ({
      id,
      code,
      cluster,
      isNewBranch,
      rating,
      ratingDelta,
      reviewCount
    }));
  const clientReviews = newestReviews.map((review) => ({
    id: review.id,
    branchId: review.branchId,
    author: review.author,
    rating: review.rating,
    time: review.time,
    text: review.text,
    source: review.source,
    timestamp: review.timestamp,
    branch: { id: review.branch?.id },
    analysis: {
      negativeSignal: review.analysis.negativeSignal,
      topics: review.analysis.topics.map(({ key, labelEn }) => ({ key, labelEn })),
      riskReasons: review.analysis.negativeSignal
        ? ["Review text may need branch follow-up before replying."]
        : ["No urgent follow-up detected from the visible review content."],
      recommendedAction: review.analysis.negativeSignal
        ? "Review with the branch team before replying to the customer."
        : "Mark as reviewed or keep as a positive customer highlight.",
      replyStatus: review.analysis.replyStatus
    }
  }));
  const clientInsights = {
    newReviews: insights.newReviews,
    resolutionRate: insights.resolutionRate,
    avgResolutionHours: insights.avgResolutionHours,
    topBranch: { id: insights.topBranch.id },
    watchBranch: { id: insights.watchBranch.id },
    topics: insights.topics
  };

  return (
    <DashboardClient
      data={{ mode: data.mode }}
      insights={clientInsights}
      reviews={clientReviews}
      branches={ratingSortedBranches}
    />
  );
}
