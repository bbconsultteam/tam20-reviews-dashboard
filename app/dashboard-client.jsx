"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { statusOptions } from "@/lib/rules";

const navItems = ["Overview", "Reviews", "Issues", "Branches", "Insights", "Reports", "Settings", "About"];
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const branchLabels = {
  "chaengwattana-14": "Chaengwattana 14",
  saimai: "Saimai",
  donmueang: "Don Mueang",
  "ratchada-sutthisan": "Ratchada-Sutthisan",
  "on-nut-phatthanakan": "On Nut-Phatthanakan",
  "ramintra-watcharapol": "Ramintra-Watcharapol",
  "saphan-khwai-inthamara": "Saphan Khwai-Inthamara 12",
  ratchaphruek: "Ratchaphruek",
  "kaset-nawamin": "Kaset-Nawamin"
};

const datePresets = [
  { id: "last_week", label: "Last Week", days: 7 },
  { id: "last_month", label: "Last Month", days: 30 },
  { id: "last_year", label: "Last Year", days: 365 },
  { id: "custom", label: "Custom", days: null }
];

const sentimentLabels = {
  positive: "Positive",
  neutral: "Neutral",
  mixed: "Mixed",
  negative: "Negative"
};

const replyLabels = {
  not_replied: "Not Replied",
  replied: "Replied",
  reply_pending: "Reply Pending"
};

function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value);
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

function SeverityBadge({ severity }) {
  return <span className={`badge severity-${severity}`}>{severity}</span>;
}

function SentimentBadge({ sentiment }) {
  return <span className={`badge sentiment-${sentiment}`}>{sentimentLabels[sentiment]}</span>;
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
    <article className={`review-card ${analysis.severity} ${compact ? "compact" : ""}`}>
      <button type="button" className="review-click" onClick={() => onOpen(review)}>
        <p className="review-quote">{review.text}</p>
        <div className="review-top">
          <div>
            <strong>{getBranchLabel(review.branch)}</strong>
            <span>{review.author}</span>
          </div>
          <b>{review.rating}.0</b>
        </div>
        <div className="review-meta">
          <span>{formatDate(review)}</span>
          <SentimentBadge sentiment={analysis.sentiment} />
          <SeverityBadge severity={analysis.severity} />
          {analysis.negativeSignal ? <span className="badge hot">Negative Signal</span> : null}
        </div>
        <TopicPills topics={analysis.topics} />
      </button>

      <div className="review-actions">
        <span>Score {analysis.severityScore}</span>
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
  return (
    <button type="button" className={`branch-card ${selected ? "active" : ""}`} onClick={() => onSelect(branch.id)}>
      <div>
        <span>{branch.code}</span>
        {branch.isNewBranch ? <b>New Branch</b> : null}
      </div>
      <strong>{getBranchLabel(branch)}</strong>
      <small>{branch.cluster}</small>
      <div className="branch-score">
        <span>{branch.rating.toFixed(1)}</span>
        <small>{formatNumber(branch.reviewCount)} reviews</small>
      </div>
      <meter min="0" max="100" value={branch.branchHealth} />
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
              <b>{review.rating}.0</b>
            </div>
            <TopicPills topics={review.analysis.topics} />
          </GlassPanel>

          <GlassPanel>
            <p className="eyebrow">Issue Management</p>
            <div className="field-grid">
              <span>Severity <b>{review.analysis.severity}</b></span>
              <span>Priority <b>{review.analysis.priority}</b></span>
              <span>Status <b>New</b></span>
              <span>Reply <b>{replyLabels[review.analysis.replyStatus]}</b></span>
            </div>
            <div className="note-box">
              <strong>Recommended action</strong>
              <p>{review.analysis.recommendedAction}</p>
            </div>
          </GlassPanel>

          <GlassPanel>
            <p className="eyebrow">Intelligence</p>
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

function ExportPreview({ editMode, filteredCount }) {
  return (
    <GlassPanel className="export-preview" id="reports">
      <div>
        <p className="eyebrow">Export Guardrail</p>
        <h2>Filtered export preview</h2>
        <p>View mode exports only public-safe review fields. Internal fields stay locked until edit mode is implemented server-side.</p>
      </div>
      <div className="export-box">
        <span>Estimated records</span>
        <strong>{filteredCount}</strong>
        <small>{editMode ? "Internal fields allowed" : "Public-safe fields only"}</small>
      </div>
    </GlassPanel>
  );
}

export default function DashboardClient({ data, insights, reviews, branches }) {
  const [selectedBranchId, setSelectedBranchId] = useState("all");
  const [selectedSentiment, setSelectedSentiment] = useState("all");
  const [selectedRating, setSelectedRating] = useState("all");
  const [selectedSeverity, setSelectedSeverity] = useState("all");
  const [selectedDatePreset, setSelectedDatePreset] = useState("last_month");
  const [customStartDate, setCustomStartDate] = useState("2026-06-01");
  const [customEndDate, setCustomEndDate] = useState("2026-06-23");
  const [keyword, setKeyword] = useState("");
  const [statusMap, setStatusMap] = useState(() => {
    if (typeof window === "undefined") return {};

    const saved = window.localStorage.getItem("tam20-review-status-map");
    return saved ? JSON.parse(saved) : {};
  });
  const [editMode, setEditMode] = useState(false);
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
        const sentimentOk = selectedSentiment === "all" || review.analysis.sentiment === selectedSentiment;
        const ratingOk = selectedRating === "all" || review.rating === Number(selectedRating);
        const severityOk = selectedSeverity === "all" || review.analysis.severity === selectedSeverity;
        const dateOk = review.timestamp >= start && review.timestamp <= end;
        const normalizedKeyword = keyword.trim().toLowerCase();
        const keywordOk =
          normalizedKeyword.length === 0 ||
          `${review.author} ${review.text} ${getBranchLabel(review.branch)}`
            .toLowerCase()
            .includes(normalizedKeyword);
        return branchOk && sentimentOk && ratingOk && severityOk && dateOk && keywordOk;
      });
    },
    [reviews, selectedBranchId, selectedSentiment, selectedRating, selectedSeverity, selectedDatePreset, customStartDate, customEndDate, keyword]
  );

  const filteredActionReviews = useMemo(
    () => filteredReviews.filter((review) => review.analysis.severityScore >= 40),
    [filteredReviews]
  );

  const selectedBranch =
    selectedBranchId === "all"
      ? insights.watchBranch
      : branches.find((branch) => branch.id === selectedBranchId) || branches[0];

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
          <div className="topbar-actions">
            <input
              aria-label="Keyword search"
              placeholder="Keyword search"
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
            />
            <button type="button">{selectedDatePreset === "custom" ? "Custom Range" : datePresets.find((preset) => preset.id === selectedDatePreset)?.label}</button>
            <button type="button">{selectedBranchId === "all" ? "All Branches" : getBranchLabel(selectedBranch)}</button>
            <button type="button">Export</button>
            <button type="button" className={editMode ? "edit active" : "edit"} onClick={() => setEditMode((value) => !value)}>
              {editMode ? "Exit Edit Mode" : "Enter Edit Mode"}
            </button>
          </div>
        </header>

        <section id="overview" className="hero-grid">
          <GlassPanel className="hero-card">
            <div className="hero-top">
              <div>
                <p className="eyebrow">TUM20 Review Intelligence</p>
                <h2>Live review operations for 9 branches</h2>
              </div>
              <div className="rating-orb">
                <span>Overall</span>
                <strong>{insights.weightedRating}</strong>
                <small>avg rating</small>
              </div>
            </div>
            <div className="health-strip">
              <div>
                <span>Customer Experience Health</span>
                <strong>{Math.round(branches.reduce((sum, branch) => sum + branch.branchHealth, 0) / branches.length)}%</strong>
              </div>
              <meter min="0" max="100" value={Math.round(branches.reduce((sum, branch) => sum + branch.branchHealth, 0) / branches.length)} />
            </div>
          </GlassPanel>

          <div className="kpi-grid">
            <KpiCard label="New Reviews" value={insights.newReviews} sub="Current demo period" />
            <KpiCard label="Negative Signals" value={insights.negativeSignals} sub={`${insights.mixedHighStars} high-star complaints`} tone="warning" />
            <KpiCard label="Open Issues" value={insights.openIssues} sub={`${insights.criticalIssues} critical issues`} tone="danger" />
            <KpiCard label="Resolution Rate" value={`${insights.resolutionRate}%`} sub={`${insights.avgResolutionHours}h average`} tone="positive" />
          </div>
        </section>

        <GlassPanel className="filter-panel">
          <div className="filter-row">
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
            <label>
              <span>Severity</span>
              <select value={selectedSeverity} onChange={(event) => setSelectedSeverity(event.target.value)}>
                <option value="all">All Severity</option>
                {["critical", "high", "medium", "low"].map((severity) => (
                  <option value={severity} key={severity}>{severity}</option>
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
          <div className="filter-group">
            {["all", "positive", "mixed", "negative"].map((sentiment) => (
              <FilterButton active={selectedSentiment === sentiment} onClick={() => setSelectedSentiment(sentiment)} key={sentiment}>
                {sentiment === "all" ? "All Sentiment" : sentimentLabels[sentiment]}
              </FilterButton>
            ))}
          </div>
        </GlassPanel>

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
                    <th>Branch</th>
                    <th>Sentiment</th>
                    <th>Severity</th>
                    <th>Status</th>
                    <th>Score</th>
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
                      <td>{getBranchLabel(review.branch)}</td>
                      <td><SentimentBadge sentiment={review.analysis.sentiment} /></td>
                      <td><SeverityBadge severity={review.analysis.severity} /></td>
                      <td>
                        <select value={statusMap[review.id] || "new"} onChange={(event) => setReviewStatus(review.id, event.target.value)}>
                          {statusOptions.map((option) => (
                            <option value={option.id} key={option.id}>{option.label}</option>
                          ))}
                        </select>
                      </td>
                      <td>{review.analysis.severityScore}</td>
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
              <h2>Branch Health Comparison</h2>
            </div>
            <span className="count-pill">Branch Health formula visible</span>
          </div>
          <div className="branch-grid">
            {branches.map((branch) => (
              <BranchCard branch={branch} selected={selectedBranchId === branch.id} onSelect={setSelectedBranchId} key={branch.id} />
            ))}
          </div>
          <div className="formula-note">
            Branch Health = Rating Performance 30% + Sentiment Performance 20% + Issue Resolution 20% + Response Rate 15% + Repeat Issue Rate 15%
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
              In the current demo period, {getBranchLabel(insights.topBranch)} leads branch health at
              {` ${insights.topBranch.branchHealth}%`}. {getBranchLabel(insights.watchBranch)} needs the closest watch.
              The system detected {insights.negativeSignals} negative signals and {insights.mixedHighStars} high-star reviews with complaint language.
            </p>
          </GlassPanel>
        </section>

        <ExportPreview editMode={editMode} filteredCount={filteredReviews.length} />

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
