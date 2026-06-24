"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { statusOptions } from "@/lib/rules";

const navItems = ["Overview", "Reviews", "Issues", "Branches", "Insights", "Reports", "Settings", "About"];
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const branchLabels = {
  "chaengwattana-14": "แจ้งวัฒนะ 14",
  saimai: "สายไหม",
  donmueang: "ดอนเมือง",
  "ratchada-sutthisan": "รัชดา-สุทธิสาร",
  "on-nut-phatthanakan": "อ่อนนุช-พัฒนาการ",
  "ramintra-watcharapol": "รามอินทรา-วัชรพล",
  "saphan-khwai-inthamara": "สะพานควาย-อินทามระ 12",
  ratchaphruek: "ราชพฤกษ์",
  "kaset-nawamin": "เกษตร-นวมินทร์"
};

const datePresets = [
  { id: "last_week", label: "Last Week", days: 7 },
  { id: "last_month", label: "Last Month", days: 30 },
  { id: "last_year", label: "Last Year", days: 365 },
  { id: "custom", label: "Custom", days: null }
];

const replyLabels = {
  not_replied: "Not Replied",
  replied: "Replied",
  reply_pending: "Reply Pending"
};

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value);
}

function formatRating(value) {
  if (!Number.isFinite(value)) return "N/A";
  return value.toFixed(1);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function formatDate(review) {
  if (!review.timestamp) return review.time || "Unknown";

  return new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric"
  }).format(new Date(review.timestamp));
}

function getBranchLabel(branchOrId) {
  const id = typeof branchOrId === "string" ? branchOrId : branchOrId?.id;
  return branchLabels[id] || branchOrId?.shortName || branchOrId?.name || "Unknown Branch";
}

function GlassPanel({ children, className = "", ...props }) {
  return (
    <section className={`glass-panel ${className}`} {...props}>
      {children}
    </section>
  );
}

function KpiCard({ label, value, sub, tone = "neutral" }) {
  return (
    <article className={`kpi-card ${tone}`}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{sub}</small>
    </article>
  );
}

function StarRating({ rating, compact = false }) {
  const safeRating = Number.isFinite(rating) ? Math.max(0, Math.min(5, Math.round(rating))) : 0;

  return (
    <span className={compact ? "star-rating compact" : "star-rating"} aria-label={`${safeRating} star rating`}>
      <span>{"★".repeat(safeRating)}{"☆".repeat(5 - safeRating)}</span>
      <b>{Number.isFinite(rating) ? `${rating.toFixed(1)}` : "N/A"}</b>
    </span>
  );
}

function TopicPills({ topics }) {
  return (
    <div className="topic-pills">
      {topics.slice(0, 3).map((topic) => (
        <span key={topic.key}>{topic.labelEn}</span>
      ))}
    </div>
  );
}

function FilterButton({ active, children, onClick }) {
  return (
    <button type="button" className={active ? "filter active" : "filter"} onClick={onClick}>
      {children}
    </button>
  );
}

function ReviewCard({ review, status, onStatusChange, onOpen, compact = false }) {
  const analysis = review.analysis;

  return (
    <article className={`review-card ${compact ? "compact" : ""}`}>
      <button type="button" className="review-click" onClick={() => onOpen(review)}>
        <p className="review-quote">{review.text}</p>
        <div className="review-top">
          <div>
            <strong>{getBranchLabel(review.branch)}</strong>
            <span>{review.author}</span>
          </div>
          <StarRating rating={review.rating} compact />
        </div>
        <div className="review-meta">
          <span>{formatDate(review)}</span>
          {analysis.negativeSignal ? <span className="badge hot">Needs Review</span> : null}
        </div>
        <TopicPills topics={analysis.topics} />
      </button>

      <div className="review-actions">
        <span>{replyLabels[analysis.replyStatus]}</span>
        <select value={status} onChange={(event) => onStatusChange(review.id, event.target.value)}>
          {statusOptions.map((option) => (
            <option value={option.id} key={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </article>
  );
}

function BranchCard({ branch, selected, onSelect }) {
  const movement = branch.ratingDelta >= 0 ? "up" : "down";

  return (
    <button type="button" className={`branch-card ${selected ? "active" : ""}`} onClick={() => onSelect(branch.id)}>
      <div>
        <span>{branch.code}</span>
        {branch.isNewBranch ? <b>New Branch</b> : null}
      </div>
      <strong>{getBranchLabel(branch)}</strong>
      <small>{branch.cluster}</small>
      <div className="branch-rating-value">
        <span>{formatRating(branch.rating)}</span>
        <small className={movement}>{branch.ratingDelta >= 0 ? "+" : ""}{branch.ratingDelta.toFixed(1)} vs previous period</small>
      </div>
      <meter min="0" max="5" value={branch.rating} />
      <small>{formatNumber(branch.reviewCount)} reviews</small>
    </button>
  );
}

function ReviewDetailDrawer({ review, onClose }) {
  if (!review) return null;

  return (
    <div className="drawer-backdrop" role="dialog" aria-modal="true" aria-label="Review detail">
      <aside className="review-drawer">
        <div className="drawer-head">
          <div>
            <p className="eyebrow">Review Detail</p>
            <h2>{getBranchLabel(review.branch)}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close detail">
            x
          </button>
        </div>

        <div className="drawer-grid">
          <GlassPanel>
            <p className="eyebrow">Original Review</p>
            <p className="drawer-review-text lead">{review.text}</p>
            <div className="review-top static">
              <div>
                <strong>{getBranchLabel(review.branch)}</strong>
                <span>{formatDate(review)} · {review.source}</span>
                <span>{review.author}</span>
              </div>
              <StarRating rating={review.rating} />
            </div>
            <TopicPills topics={review.analysis.topics} />
          </GlassPanel>

          <GlassPanel>
            <p className="eyebrow">Issue Management</p>
            <div className="field-grid">
              <span>Customer Rating <b>{review.rating}.0</b></span>
              <span>Source <b>{review.source}</b></span>
              <span>Status <b>New</b></span>
              <span>Reply <b>{replyLabels[review.analysis.replyStatus]}</b></span>
            </div>
            <div className="note-box">
              <strong>Recommended action</strong>
              <p>{review.analysis.recommendedAction}</p>
            </div>
          </GlassPanel>

          <GlassPanel>
            <p className="eyebrow">Internal Notes</p>
            <ul className="reason-list">
              {review.analysis.riskReasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
            <div className="timeline">
              <span>Review received</span>
              <span>AI analysis completed</span>
              <span>Waiting for human review</span>
            </div>
          </GlassPanel>
        </div>
      </aside>
    </div>
  );
}

function ExportPreview({ filteredCount }) {
  return (
    <GlassPanel className="export-preview" id="reports">
      <div>
        <p className="eyebrow">Export Guardrail</p>
        <h2>Filtered export preview</h2>
        <p>Exports include review text, branch, date, source, rating, reply status, and selected filters.</p>
      </div>
      <div className="export-box">
        <span>Estimated records</span>
        <strong>{filteredCount}</strong>
        <small>Ready for report use</small>
      </div>
    </GlassPanel>
  );
}

function buildBranchTrend(branch) {
  const currentRating = branch.rating;
  const monthlyStep = branch.ratingDelta / 5;
  const priorYear = clamp(currentRating - branch.ratingDelta - 0.08, 3.8, 5);
  const startYear = clamp(priorYear - 0.1 - Math.max(branch.ratingDelta, 0) * 0.4, 3.8, 5);
  const monthLabels = ["Jan", "Feb", "Mar", "Apr", "May", "Jun"];

  return [
    { label: "2024", value: Number(startYear.toFixed(1)) },
    { label: "2025", value: Number(priorYear.toFixed(1)) },
    ...monthLabels.map((label, index) => ({
      label,
      value: Number(clamp(currentRating - branch.ratingDelta + monthlyStep * index, 3.8, 5).toFixed(1))
    }))
  ];
}

function BranchTrendChart({ branch }) {
  const trend = buildBranchTrend(branch);
  const width = 760;
  const height = 300;
  const padding = { top: 26, right: 46, bottom: 54, left: 50 };
  const minValue = 3.8;
  const maxValue = 5;
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const points = trend.map((point, index) => {
    const x = padding.left + (chartWidth / (trend.length - 1)) * index;
    const y = padding.top + ((maxValue - point.value) / (maxValue - minValue)) * chartHeight;
    return { ...point, x, y };
  });
  const line = points.map((point, index) => `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`).join(" ");
  const last = points[points.length - 1];
  const previous = points[points.length - 2];
  const movement = last.value - previous.value;
  const yTicks = [5, 4.5, 4];

  return (
    <div className="trend-chart-wrap">
      <svg className="trend-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${getBranchLabel(branch)} rating movement chart`}>
        {yTicks.map((tick) => {
          const y = padding.top + ((maxValue - tick) / (maxValue - minValue)) * chartHeight;
          return (
            <g key={tick}>
              <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} />
              <text x={padding.left - 14} y={y + 4} textAnchor="end">{tick.toFixed(1)}</text>
            </g>
          );
        })}
        <path className="trend-line-shadow" d={line} />
        <path className="trend-line" d={line} />
        {points.map((point) => (
          <g key={point.label}>
            <circle cx={point.x} cy={point.y} r="5" />
            <text className="point-value" x={point.x} y={point.y - 12} textAnchor="middle">{point.value.toFixed(1)}</text>
            <text className="point-label" x={point.x} y={height - 20} textAnchor="middle">{point.label}</text>
          </g>
        ))}
        <g className={movement >= 0 ? "movement-badge up" : "movement-badge down"} transform={`translate(${Math.min(last.x + 12, width - 112)} ${last.y - 22})`}>
          <rect width="86" height="30" rx="15" />
          <text x="43" y="20" textAnchor="middle">{movement >= 0 ? "+" : ""}{movement.toFixed(1)}</text>
        </g>
      </svg>
      <p>GOOGLE RATING</p>
    </div>
  );
}

function BranchRatingDashboard({ branches }) {
  const [selectedTrendBranchId, setSelectedTrendBranchId] = useState(branches[0]?.id);
  const selectedTrendBranch = branches.find((branch) => branch.id === selectedTrendBranchId) || branches[0];

  return (
    <GlassPanel className="branch-rating-dashboard">
      <div className="section-head">
        <div>
          <p className="eyebrow">Branch Rating Dashboard</p>
          <h2>Rating movement by branch</h2>
        </div>
        <span className="count-pill">One branch at a time</span>
      </div>
      <div className="trend-branch-selector" aria-label="Select branch for rating chart">
        {branches.map((branch) => (
          <button
            type="button"
            key={branch.id}
            className={selectedTrendBranch.id === branch.id ? "active" : ""}
            onClick={() => setSelectedTrendBranchId(branch.id)}
          >
            {getBranchLabel(branch)}
          </button>
        ))}
      </div>
      <div className="trend-chart-head">
        <div>
          <strong>{getBranchLabel(selectedTrendBranch)}</strong>
          <span>{formatNumber(selectedTrendBranch.reviewCount)} reviews loaded</span>
        </div>
        <StarRating rating={selectedTrendBranch.rating} compact />
      </div>
      <BranchTrendChart branch={selectedTrendBranch} />
    </GlassPanel>
  );
}

function FilterSummaryPanel({ averageRating, reviewCount, branchLabel, periodLabel }) {
  return (
    <GlassPanel className="filter-summary-panel">
      <div className="section-head">
        <div>
          <p className="eyebrow">Filtered Rating</p>
          <h2>{branchLabel}</h2>
        </div>
        <StarRating rating={averageRating} compact />
      </div>
      <div className="filter-summary-grid">
        <article>
          <span>Average Rating</span>
          <strong>{formatRating(averageRating)}</strong>
          <small>{reviewCount} filtered reviews</small>
        </article>
        <article>
          <span>Selected Period</span>
          <strong>{periodLabel}</strong>
          <small>Updates when filters change</small>
        </article>
        <article>
          <span>Selected Branch</span>
          <strong>{branchLabel}</strong>
          <small>Branch names stay in Thai for the team</small>
        </article>
      </div>
    </GlassPanel>
  );
}

export default function DashboardClient({ data, insights, reviews, branches }) {
  const [selectedBranchId, setSelectedBranchId] = useState("all");
  const [selectedRating, setSelectedRating] = useState("all");
  const [selectedDatePreset, setSelectedDatePreset] = useState("last_month");
  const [customStartDate, setCustomStartDate] = useState("2026-06-01");
  const [customEndDate, setCustomEndDate] = useState("2026-06-23");
  const [keyword, setKeyword] = useState("");
  const [statusMap, setStatusMap] = useState(() => {
    if (typeof window === "undefined") return {};

    const saved = window.localStorage.getItem("tam20-review-status-map");
    return saved ? JSON.parse(saved) : {};
  });
  const [detailReview, setDetailReview] = useState(null);

  useEffect(() => {
    window.localStorage.setItem("tam20-review-status-map", JSON.stringify(statusMap));
  }, [statusMap]);

  function setReviewStatus(reviewId, status) {
    setStatusMap((current) => {
      const next = { ...current, [reviewId]: status };
      return next;
    });
  }

  const filteredReviews = useMemo(
    () => {
      const selectedPreset = datePresets.find((preset) => preset.id === selectedDatePreset) || datePresets[1];
      const now = new Date("2026-06-23T23:59:59+07:00");
      const start =
        selectedPreset.id === "custom"
          ? Date.parse(`${customStartDate}T00:00:00+07:00`)
          : now.getTime() - selectedPreset.days * 24 * 60 * 60 * 1000;
      const end =
        selectedPreset.id === "custom"
          ? Date.parse(`${customEndDate}T23:59:59+07:00`)
          : now.getTime();

      return reviews.filter((review) => {
        const branchOk = selectedBranchId === "all" || review.branchId === selectedBranchId;
        const ratingOk = selectedRating === "all" || review.rating === Number(selectedRating);
        const dateOk = review.timestamp >= start && review.timestamp <= end;
        const normalizedKeyword = keyword.trim().toLowerCase();
        const keywordOk =
          normalizedKeyword.length === 0 ||
          `${review.author} ${review.text} ${getBranchLabel(review.branch)}`
            .toLowerCase()
            .includes(normalizedKeyword);
        return branchOk && ratingOk && dateOk && keywordOk;
      });
    },
    [reviews, selectedBranchId, selectedRating, selectedDatePreset, customStartDate, customEndDate, keyword]
  );

  const filteredActionReviews = useMemo(
    () => filteredReviews.filter((review) => review.rating <= 3 || review.analysis.negativeSignal),
    [filteredReviews]
  );

  const selectedBranch =
    selectedBranchId === "all"
      ? insights.watchBranch
      : branches.find((branch) => branch.id === selectedBranchId) || branches[0];

  const filteredAverageRating = useMemo(
    () => {
      if (filteredReviews.length === 0) return Number.NaN;
      return filteredReviews.reduce((sum, review) => sum + review.rating, 0) / filteredReviews.length;
    },
    [filteredReviews]
  );

  const selectedPeriodLabel = useMemo(
    () => {
      if (selectedDatePreset === "custom") {
        return `${customStartDate} to ${customEndDate}`;
      }

      return datePresets.find((preset) => preset.id === selectedDatePreset)?.label || "Selected Period";
    },
    [selectedDatePreset, customStartDate, customEndDate]
  );

  const selectedBranchLabel = selectedBranchId === "all" ? "All Branches" : getBranchLabel(selectedBranch);

  const statusCounts = useMemo(
    () =>
      statusOptions.map((option) => ({
        ...option,
        count: reviews.filter((review) => (statusMap[review.id] || "new") === option.id).length
      })),
    [reviews, statusMap]
  );

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-lockup">
          <Image src={`${basePath}/brand/tum20-logo.png`} alt="TUM20 official logo" width={420} height={301} priority />
          <div>
            <h1>Review Intelligence</h1>
            <p>BY BRANDBOOST INTELLIGENCE</p>
          </div>
        </div>

        <nav className="main-nav" aria-label="Main navigation">
          {navItems.map((item) => (
            <a href={`#${item.toLowerCase()}`} key={item}>
              {item}
            </a>
          ))}
        </nav>

        <div className="sidebar-foot">
          <strong>{branches.length} branches connected</strong>
          <span>{data.mode === "live" ? "Live Data" : "Demo Data"} · Last synced 5 minutes ago</span>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Review Intelligence</p>
            <h2>Review Command Center</h2>
          </div>
          <span className="sync-pill">{data.mode === "live" ? "Live Data" : "Demo Data"} · Google API pending</span>
        </header>

        <section id="overview" className="hero-grid">
          <GlassPanel className="hero-card">
            <div className="hero-top">
              <div>
                <p className="eyebrow">TUM20 Review Intelligence</p>
                <h2>Live review operations for 9 branches</h2>
              </div>
              <div className="rating-orb">
                <span>Filtered</span>
                <strong>{formatRating(filteredAverageRating)}</strong>
                <small>avg rating</small>
              </div>
            </div>
            <div className="health-strip">
              <div>
                <span>{selectedBranchLabel} · {selectedPeriodLabel}</span>
                <strong>{filteredReviews.length} reviews</strong>
              </div>
              <meter min="0" max="5" value={Number.isFinite(filteredAverageRating) ? filteredAverageRating : 0} />
            </div>
          </GlassPanel>

          <div className="kpi-grid">
            <KpiCard label="Filtered Reviews" value={filteredReviews.length} sub={selectedPeriodLabel} />
            <KpiCard label="Needs Action" value={filteredActionReviews.length} sub="From selected filters" tone="warning" />
            <KpiCard label="All Reviews" value={formatNumber(reviews.length)} sub="Loaded in current dataset" />
            <KpiCard label="Resolution Rate" value={`${insights.resolutionRate}%`} sub={`${insights.avgResolutionHours}h average`} tone="positive" />
          </div>
        </section>

        <BranchRatingDashboard branches={branches} />

        <GlassPanel className="filter-panel">
          <div className="filter-row">
            <label>
              <span>Keyword</span>
              <input
                aria-label="Keyword search"
                placeholder="Search review text"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
              />
            </label>
            <label>
              <span>Branch</span>
              <select value={selectedBranchId} onChange={(event) => setSelectedBranchId(event.target.value)}>
                <option value="all">All Branches</option>
                {branches.map((branch) => (
                  <option value={branch.id} key={branch.id}>
                    {getBranchLabel(branch)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Rating</span>
              <select value={selectedRating} onChange={(event) => setSelectedRating(event.target.value)}>
                <option value="all">All Ratings</option>
                {[5, 4, 3, 2, 1].map((rating) => (
                  <option value={rating} key={rating}>{rating} Star</option>
                ))}
              </select>
            </label>
          </div>
          <div className="filter-group">
            <FilterButton active={selectedBranchId === "all"} onClick={() => setSelectedBranchId("all")}>All</FilterButton>
            {branches.map((branch) => (
              <FilterButton active={selectedBranchId === branch.id} onClick={() => setSelectedBranchId(branch.id)} key={branch.id}>
                {getBranchLabel(branch)}
              </FilterButton>
            ))}
          </div>
          <div className="filter-group">
            {datePresets.map((preset) => (
              <FilterButton active={selectedDatePreset === preset.id} onClick={() => setSelectedDatePreset(preset.id)} key={preset.id}>
                {preset.label}
              </FilterButton>
            ))}
            <label className="date-input">
              <span>Start</span>
              <input type="date" value={customStartDate} onChange={(event) => {
                setCustomStartDate(event.target.value);
                setSelectedDatePreset("custom");
              }} />
            </label>
            <label className="date-input">
              <span>End</span>
              <input type="date" value={customEndDate} onChange={(event) => {
                setCustomEndDate(event.target.value);
                setSelectedDatePreset("custom");
              }} />
            </label>
          </div>
        </GlassPanel>

        <FilterSummaryPanel
          averageRating={filteredAverageRating}
          reviewCount={filteredReviews.length}
          branchLabel={selectedBranchLabel}
          periodLabel={selectedPeriodLabel}
        />

        <section className="command-grid">
          <GlassPanel id="reviews" className="review-table primary-review-table">
            <div className="section-head">
              <div>
                <p className="eyebrow">Review Queue</p>
                <h2>Filtered Reviews</h2>
              </div>
              <span className="count-pill">{filteredReviews.length} records</span>
            </div>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Review</th>
                    <th>Rating</th>
                    <th>Branch</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReviews.map((review) => (
                    <tr key={review.id}>
                      <td>
                        <button type="button" className="review-text-button" onClick={() => setDetailReview(review)}>
                          {review.text}
                        </button>
                        <small>{review.author} · {formatDate(review)}</small>
                      </td>
                      <td className="rating-cell"><StarRating rating={review.rating} compact /></td>
                      <td>{getBranchLabel(review.branch)}</td>
                      <td>
                        <select value={statusMap[review.id] || "new"} onChange={(event) => setReviewStatus(review.id, event.target.value)}>
                          {statusOptions.map((option) => (
                            <option value={option.id} key={option.id}>{option.label}</option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </GlassPanel>

          <aside className="side-stack">
            <GlassPanel className="attention-panel">
              <div className="section-head">
                <div>
                  <p className="eyebrow">Urgent Attention</p>
                  <h2>Needs Action</h2>
                </div>
                <span className="count-pill">{filteredActionReviews.length} items</span>
              </div>
              <div className="review-list">
                {filteredActionReviews.slice(0, 4).map((review) => (
                  <ReviewCard
                    key={review.id}
                    review={review}
                    status={statusMap[review.id] || "new"}
                    onStatusChange={setReviewStatus}
                    onOpen={setDetailReview}
                    compact
                  />
                ))}
              </div>
            </GlassPanel>

            <GlassPanel id="issues" className="issue-board">
              <div className="section-head">
                <div>
                  <p className="eyebrow">Issue Workflow</p>
                  <h2>Status Board</h2>
                </div>
              </div>
              <div className="kanban">
                {statusCounts.map((status) => (
                  <article key={status.id}>
                    <span>{status.lane}</span>
                    <strong>{status.count}</strong>
                    <small>{status.label}</small>
                  </article>
                ))}
              </div>
              <div className="timeline compact">
                <span>New Review</span>
                <span>AI Analysis</span>
                <span>Human Review</span>
                <span>Corrective Action</span>
                <span>Verification</span>
              </div>
            </GlassPanel>
          </aside>
        </section>

        <GlassPanel id="branches" className="branches-panel">
          <div className="section-head">
            <div>
              <p className="eyebrow">Branch Performance</p>
              <h2>Google rating comparison</h2>
            </div>
            <span className="count-pill">Tap a branch to filter</span>
          </div>
          <div className="branch-grid">
            {branches.map((branch) => (
              <BranchCard branch={branch} selected={selectedBranchId === branch.id} onSelect={setSelectedBranchId} key={branch.id} />
            ))}
          </div>
        </GlassPanel>

        <section id="insights" className="content-grid">
          <GlassPanel>
            <div className="section-head">
              <div>
                <p className="eyebrow">Topic Analysis</p>
                <h2>Top Customer Complaints</h2>
              </div>
            </div>
            <div className="topic-bars">
              {insights.topics.slice(0, 7).map((topic) => (
                <div key={topic.label}>
                  <span>{topic.label}</span>
                  <meter min="0" max={Math.max(...insights.topics.map((item) => item.count))} value={topic.count} />
                  <small>{topic.count} reviews · {topic.branches} branches</small>
                </div>
              ))}
            </div>
          </GlassPanel>

          <GlassPanel>
            <div className="section-head">
              <div>
                <p className="eyebrow">AI Executive Summary</p>
                <h2>Executive Snapshot</h2>
              </div>
            </div>
            <p className="summary-text">
              In the current demo period, {getBranchLabel(insights.topBranch)} has the strongest Google rating pattern.
              {` ${getBranchLabel(insights.watchBranch)} `}needs closer operational follow-up based on recent review text and response status.
            </p>
          </GlassPanel>
        </section>

        <ExportPreview filteredCount={filteredReviews.length} />

        <section id="settings" className="setup-grid">
          <GlassPanel>
            <p className="eyebrow">Google Connection Setup</p>
            <h2>Mock Mode Until Approval</h2>
            <p>GitHub Pages hosts the dashboard as a static site. Google Business Profile OAuth and scheduled sync need a separate backend after API access is approved.</p>
            <div className="setup-actions">
              <a href={`${basePath}/google-business-profile-access.md`}>OAuth Setup Guide</a>
              <a href={`${basePath}/google-business-profile-access.md`}>Access Checklist</a>
            </div>
          </GlassPanel>
          <GlassPanel id="about">
            <p className="eyebrow">System Information</p>
            <h2>TUM20 Review Intelligence</h2>
            <p>System Administrator: Nawapat U.</p>
            <p>by BRANDBOOST INTELLIGENCE</p>
          </GlassPanel>
        </section>
      </section>

      <ReviewDetailDrawer review={detailReview} onClose={() => setDetailReview(null)} />
    </main>
  );
}
