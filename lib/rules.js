const topicRules = [
  { key: "service", labelTh: "การบริการ", labelEn: "Service", words: ["บริการ", "พนักงาน", "เรียกหา", "ใส่ใจ", "เหวี่ยง", "วีน"] },
  { key: "waiting_time", labelTh: "รอนาน", labelEn: "Waiting Time", words: ["รอ", "ช้า", "นาน", "ออกไว", "เสิร์ฟเร็ว"] },
  { key: "food_quality", labelTh: "คุณภาพอาหาร", labelEn: "Food Quality", words: ["ไหม้", "แห้ง", "สด", "เละ", "คุณภาพ", "บูด"] },
  { key: "taste", labelTh: "รสชาติ", labelEn: "Taste", words: ["อร่อย", "รสชาติ", "ปลาร้า", "เปรี้ยว", "เค็ม", "หวาน", "ไม่ได้รส"] },
  { key: "cleanliness", labelTh: "ความสะอาด", labelEn: "Cleanliness", words: ["สะอาด", "แมลงวัน", "ห้องน้ำ"] },
  { key: "incorrect_order", labelTh: "ออร์เดอร์ผิด", labelEn: "Incorrect Order", words: ["ลืม", "ไม่มี", "ไม่ครบ", "ผิด", "สั่ง"] },
  { key: "price_value", labelTh: "ราคาและความคุ้มค่า", labelEn: "Price & Value", words: ["ราคา", "ไม่แพง", "โปร", "คุ้ม", "บาท"] },
  { key: "environment", labelTh: "บรรยากาศ", labelEn: "Environment", words: ["บรรยากาศ", "ดนตรี", "เสียงดัง", "แอร์", "สวน"] },
  { key: "parking", labelTh: "ที่จอดรถ", labelEn: "Parking", words: ["ที่จอดรถ", "จอดรถ"] },
  { key: "delivery", labelTh: "เดลิเวอรี", labelEn: "Delivery", words: ["เดลิเวอรี", "delivery", "ส่ง", "lineman"] },
  { key: "food_safety", labelTh: "ความปลอดภัยอาหาร", labelEn: "Food Safety", words: ["บูด", "ท้องเสีย", "สิ่งแปลกปลอม", "สกปรก", "แมลงวัน", "อาหารเป็นพิษ"] }
];

const positiveWords = ["อร่อย", "บริการดี", "สะอาด", "บรรยากาศดี", "ราคาไม่แพง", "ออกไว", "เสิร์ฟเร็ว", "สด", "แนะนำ", "คุ้ม"];
const negativeWords = [
  "ไหม้",
  "แห้ง",
  "ไม่ได้รส",
  "รอนาน",
  "รอสักพัก",
  "ต้องรอ",
  "รอ 10",
  "รอ 25",
  "รอ 50",
  "รอไปอีก",
  "สะเพร่า",
  "ลืม",
  "ไม่มี",
  "ช้า",
  "เสียงดัง",
  "แมลงวัน",
  "โกง",
  "เปรี้ยว",
  "บูด",
  "ไม่ครบ",
  "ด่วน",
  "ปรับปรุง"
];
const criticalWords = ["บูด", "ท้องเสีย", "อาหารเป็นพิษ", "สิ่งแปลกปลอม", "สกปรก", "โกง", "อันตราย"];
const privacyKeywords = ["เบอร์", "โทร", "เลขบัญชี", "ไลน์", "line", "โอน"];

export const statusOptions = [
  { id: "new", label: "New", lane: "To Review" },
  { id: "acknowledged", label: "Acknowledged", lane: "To Do" },
  { id: "assigned", label: "Assigned", lane: "To Do" },
  { id: "in_progress", label: "In Progress", lane: "In Progress" },
  { id: "waiting_verification", label: "Waiting Verification", lane: "Verification" },
  { id: "resolved", label: "Resolved", lane: "Completed" }
];

export const severityRank = {
  low: 1,
  medium: 2,
  high: 3,
  critical: 4
};

function matchedWords(text, words) {
  const normalized = `${text || ""}`.toLowerCase();
  return words.filter((word) => normalized.includes(word.toLowerCase()));
}

function detectTopics(text) {
  const topics = topicRules.filter((topic) => matchedWords(text, topic.words).length > 0);
  return topics.length > 0 ? topics : [{ key: "other", labelTh: "อื่นๆ", labelEn: "Other" }];
}

function getRatingRisk(rating) {
  if (rating <= 1) return 30;
  if (rating === 2) return 24;
  if (rating === 3) return 14;
  if (rating === 4) return 5;
  return 0;
}

function getSeverity(score) {
  if (score >= 70) return "critical";
  if (score >= 40) return "high";
  if (score >= 20) return "medium";
  return "low";
}

function getSentiment(rating, positiveMatches, negativeMatches) {
  if (negativeMatches.length > 0 && positiveMatches.length > 0) return "mixed";
  if (negativeMatches.length > 0 || rating <= 2) return "negative";
  if (rating === 3) return "neutral";
  return "positive";
}

function buildRiskReasons(review, negativeMatches, criticalMatches, topics) {
  const reasons = [];

  if (review.rating <= 2) reasons.push("1-2 star review enters the review queue automatically.");
  if (review.rating >= 4 && negativeMatches.length > 0) reasons.push("High-star review contains complaint language.");
  if (criticalMatches.length > 0) reasons.push(`Critical keyword detected: ${criticalMatches.join(", ")}`);
  if (topics.some((topic) => topic.key === "food_safety")) reasons.push("Food safety or cleanliness signal detected.");
  if (reasons.length === 0) reasons.push("No strong negative signal detected by demo rules.");

  return reasons;
}

export function classifyReview(review) {
  const text = review.text || "";
  const positiveMatches = matchedWords(text, positiveWords);
  const negativeMatches = matchedWords(text, negativeWords);
  const criticalMatches = matchedWords(text, criticalWords);
  const hasPrivacyRisk = privacyKeywords.some((word) => text.toLowerCase().includes(word.toLowerCase()));
  const topics = detectTopics(text);
  const sentiment = getSentiment(review.rating, positiveMatches, negativeMatches);
  const ratingRisk = getRatingRisk(review.rating);
  const textRisk = Math.min(25, negativeMatches.length * 9 + (sentiment === "mixed" ? 8 : 0));
  const criticalRisk = Math.min(30, criticalMatches.length * 22 + (topics.some((topic) => topic.key === "food_safety") ? 12 : 0));
  const recencyRisk = Date.now() - getReviewTimestamp(review) < 1000 * 60 * 60 * 24 * 14 ? 5 : 2;
  const score = Math.min(100, ratingRisk + textRisk + criticalRisk + recencyRisk);
  const severity = hasPrivacyRisk ? "critical" : getSeverity(score);
  const negativeSignal = hasPrivacyRisk || score >= 20 || (review.rating >= 4 && negativeMatches.length > 0);

  return {
    sentiment,
    severity,
    severityScore: score,
    negativeSignal,
    priority: severity === "critical" ? "Urgent" : severity === "high" ? "High" : severity === "medium" ? "Medium" : "Low",
    confidence: Math.min(0.96, 0.62 + negativeMatches.length * 0.06 + criticalMatches.length * 0.12 + topics.length * 0.03),
    topics,
    riskReasons: buildRiskReasons(review, negativeMatches, criticalMatches, topics),
    recommendedAction:
      severity === "critical"
        ? "Create a critical issue and request store-level verification."
        : negativeSignal
          ? "Send to human review before creating or linking an issue."
          : "Mark as reviewed or use as a positive highlight.",
    internalOnly: hasPrivacyRisk || severity === "critical",
    replyStatus: review.replyStatus || "not_replied"
  };
}

export function getReviewTimestamp(review) {
  const value = review.updatedAt || review.updateTime || review.time;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function enrichReviews(reviews, branches) {
  const branchMap = new Map(branches.map((branch) => [branch.id, branch]));

  return reviews.map((review) => ({
    ...review,
    branch: branchMap.get(review.branchId),
    timestamp: getReviewTimestamp(review),
    analysis: classifyReview(review)
  }));
}

export function sortNewestReviews(reviews) {
  return [...reviews].sort((a, b) => getReviewTimestamp(b) - getReviewTimestamp(a));
}

export function sortActionReviews(reviews) {
  return [...reviews].sort((a, b) => {
    const severityDiff = (b.analysis?.severityScore || 0) - (a.analysis?.severityScore || 0);
    if (severityDiff !== 0) return severityDiff;
    return (b.timestamp || getReviewTimestamp(b)) - (a.timestamp || getReviewTimestamp(a));
  });
}

export function buildInsights(branches, reviews) {
  const enriched = enrichReviews(reviews, branches);
  const totalReviews = branches.reduce((sum, branch) => sum + branch.reviewCount, 0);
  const weightedRating = branches.reduce((sum, branch) => sum + branch.rating * branch.reviewCount, 0) / totalReviews;
  const negativeSignals = enriched.filter((review) => review.analysis.negativeSignal).length;
  const criticalReviews = enriched.filter((review) => review.analysis.severity === "critical").length;
  const mixedHighStars = enriched.filter(
    (review) => review.rating >= 4 && ["mixed", "negative"].includes(review.analysis.sentiment)
  ).length;
  const openIssues = branches.reduce((sum, branch) => sum + branch.openIssues, 0);
  const criticalIssues = branches.reduce((sum, branch) => sum + branch.criticalIssues, 0);
  const avgResolutionHours = Math.round(
    branches.reduce((sum, branch) => sum + branch.avgResolutionHours, 0) / branches.length
  );
  const resolutionRate = Math.round(branches.reduce((sum, branch) => sum + branch.resolutionRate, 0) / branches.length);
  const topBranch = [...branches].sort((a, b) => b.branchHealth - a.branchHealth)[0];
  const watchBranch = [...branches].sort((a, b) => a.branchHealth - b.branchHealth)[0];
  const topicCounts = {};

  enriched.forEach((review) => {
    review.analysis.topics.forEach((topic) => {
      if (!topicCounts[topic.labelEn]) topicCounts[topic.labelEn] = { count: 0, affectedBranches: new Set() };
      topicCounts[topic.labelEn].count += 1;
      topicCounts[topic.labelEn].affectedBranches.add(review.branchId);
    });
  });

  const topics = Object.entries(topicCounts)
    .map(([label, value]) => ({
      label,
      count: value.count,
      branches: value.affectedBranches.size
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totalBranches: branches.length,
    totalReviews,
    weightedRating: Number(weightedRating.toFixed(2)),
    newReviews: branches.reduce((sum, branch) => sum + branch.newReviews, 0),
    negativeSignals,
    criticalReviews,
    mixedHighStars,
    openIssues,
    criticalIssues,
    resolutionRate,
    avgResolutionHours,
    topBranch,
    watchBranch,
    topics,
    actionCount: enriched.filter((review) => review.analysis.severityScore >= 40).length
  };
}
