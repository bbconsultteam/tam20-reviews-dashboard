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

function matchedWords(text, words) {
  const normalized = `${text || ""}`.toLowerCase();
  return words.filter((word) => normalized.includes(word.toLowerCase()));
}

function detectTopics(text) {
  const topics = topicRules.filter((topic) => matchedWords(text, topic.words).length > 0);
  return topics.length > 0 ? topics : [{ key: "other", labelTh: "อื่นๆ", labelEn: "Other" }];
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
  const negativeMatches = matchedWords(text, negativeWords);
  const criticalMatches = matchedWords(text, criticalWords);
  const hasPrivacyRisk = privacyKeywords.some((word) => text.toLowerCase().includes(word.toLowerCase()));
  const topics = detectTopics(text);
  const hasFoodSafetyTopic = topics.some((topic) => topic.key === "food_safety");
  const needsReview = hasPrivacyRisk || review.rating <= 3 || negativeMatches.length > 0 || criticalMatches.length > 0 || hasFoodSafetyTopic;
  const actionRank =
    hasPrivacyRisk || criticalMatches.length > 0 || hasFoodSafetyTopic || review.rating <= 1
      ? 4
      : review.rating <= 2 || negativeMatches.length > 1
        ? 3
        : needsReview
          ? 2
          : 1;

  return {
    negativeSignal: needsReview,
    actionRank,
    topics,
    riskReasons: buildRiskReasons(review, negativeMatches, criticalMatches, topics),
    recommendedAction: needsReview
      ? "Review with the branch team before replying to the customer."
      : "Mark as reviewed or keep as a positive customer highlight.",
    internalOnly: hasPrivacyRisk,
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
    const actionDiff = (b.analysis?.actionRank || 0) - (a.analysis?.actionRank || 0);
    if (actionDiff !== 0) return actionDiff;
    return (b.timestamp || getReviewTimestamp(b)) - (a.timestamp || getReviewTimestamp(a));
  });
}

export function buildInsights(branches, reviews) {
  const enriched = enrichReviews(reviews, branches);
  const totalReviews = branches.reduce((sum, branch) => sum + branch.reviewCount, 0);
  const weightedRating = branches.reduce((sum, branch) => sum + branch.rating * branch.reviewCount, 0) / totalReviews;
  const needsReviewCount = enriched.filter((review) => review.analysis.negativeSignal).length;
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
    needsReviewCount,
    openIssues,
    criticalIssues,
    resolutionRate,
    avgResolutionHours,
    topBranch,
    watchBranch,
    topics
  };
}
