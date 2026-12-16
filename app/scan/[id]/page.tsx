"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { scans, getToken, type Scan, type Severity, type Vulnerability } from "../../../lib/api";
import Assistant from "../../../components/Assistant";
import Reveal from "../../../components/Reveal";
import ScanReport from "../../../components/ScanReport";

const sevColor: Record<Severity, string> = {
  CRITICAL: "border-critical-line bg-critical-bg text-critical",
  HIGH: "border-high-line bg-high-bg text-high",
  MEDIUM: "border-medium-line bg-medium-bg text-medium",
  LOW: "border-low-line bg-low-bg text-low",
  UNKNOWN: "border-line-strong bg-surface text-dim",
};

const sevDot: Record<Severity, string> = {
  CRITICAL: "bg-critical",
  HIGH: "bg-high",
  MEDIUM: "bg-medium",
  LOW: "bg-low",
  UNKNOWN: "bg-dim",
};

// Colour band for the model's risk score. shortcut: fixed cut-offs, not tuned on data; revisit after model evaluation.
function riskTone(risk: number): Severity {
  return risk >= 0.5 ? "CRITICAL" : risk >= 0.2 ? "HIGH" : "LOW";
}

function RiskBadge({ risk }: { risk: number }) {
  return (
    <span
      title="Exploit risk predicted by the ML model"
      className={`inline-block shrink-0 rounded border px-2 py-1 font-mono text-[10px] tracking-[0.14em] ${sevColor[riskTone(risk)]}`}
    >
      {Math.round(risk * 100)}%
    </span>
  );
}

function AttackTag({ type }: { type: string }) {
  return (
    <span
      title="Attack type predicted from the description by the NLP classifier"
      className="ml-2 inline-block rounded border border-line-strong px-1.5 py-0.5 font-mono text-[10px] text-muted"
    >
      {type}
    </span>
  );
}

// Aggregate exploit risk into a single 0-100 score: weighted toward the worst finding,
// since one critical hole matters more than ten harmless ones.
// The weights here and the cut-offs in verdictFor are explained to users on /how-scores-work; change both together.
function computeOverallRisk(vulns: Vulnerability[]): number {
  if (vulns.length === 0) return 0;
  const scored = vulns.filter((v) => v.riskScore != null).map((v) => v.riskScore as number);
  if (scored.length > 0) {
    const avg = scored.reduce((s, r) => s + r, 0) / scored.length;
    const max = Math.max(...scored);
    return Math.round(Math.min(1, avg * 0.4 + max * 0.6) * 100);
  }
  const weight: Record<Severity, number> = {
    CRITICAL: 1,
    HIGH: 0.7,
    MEDIUM: 0.4,
    LOW: 0.15,
    UNKNOWN: 0.05,
  };
  const worst = vulns.reduce((acc, v) => {
    const sev = (v.severity?.toUpperCase() as Severity) ?? "UNKNOWN";
    return Math.max(acc, weight[sev] ?? 0);
  }, 0);
  return Math.round(worst * 100);
}

function RiskGauge({ score }: { score: number }) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - score / 100);
  const tone = score >= 70 ? "var(--critical)" : score >= 35 ? "var(--high)" : "var(--low)";
  const label = score >= 70 ? "High risk" : score >= 35 ? "Moderate risk" : "Low risk";

  return (
    <div className="flex items-center gap-5">
      <svg width="100" height="100" viewBox="0 0 104 104" className="-rotate-90 shrink-0">
        <circle cx="52" cy="52" r={radius} fill="none" strokeWidth="8" style={{ stroke: "var(--line)" }} />
        <circle
          cx="52"
          cy="52"
          r={radius}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          style={{ stroke: tone }}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div>
        <p className="text-3xl font-medium tracking-tight">
          {score}
          <span className="text-base text-dim">/100</span>
        </p>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.16em] text-dim">
          {label}
        </p>
      </div>
    </div>
  );
}

// A one-glance, jargon-free verdict for someone who doesn't know what a CVE is.
// Low exploit scores never read as "safe" while critical or high findings are listed.
function verdictFor(score: number, counts: Record<Severity, number>) {
  return score >= 70
      ? {
          icon: "⚠",
          border: "border-critical-line",
          bg: "bg-critical-bg",
          text: "text-critical",
          title: "Not safe to use yet",
          body: "This image has serious security problems. Fix them before it goes anywhere near real users.",
        }
      : score >= 35 || counts.CRITICAL || counts.HIGH
        ? {
            icon: "⚠",
            border: "border-high-line",
            bg: "bg-high-bg",
            text: "text-high",
            title: "Use with caution",
            body: "Some issues were found that should be fixed soon, starting with the ones listed under Fix first.",
          }
        : {
            icon: "✓",
            border: "border-low-line",
            bg: "bg-low-bg",
            text: "text-low",
            title: "Looks safe",
            body: "No serious problems were found in this image.",
          };
}

function Verdict({ tone }: { tone: ReturnType<typeof verdictFor> }) {
  return (
    <div
      className={`mt-12 flex items-center gap-4 rounded-md border px-6 py-5 ${tone.border} ${tone.bg}`}
    >
      <span aria-hidden className={`text-2xl ${tone.text}`}>
        {tone.icon}
      </span>
      <div>
        <p className={`text-[15px] font-medium ${tone.text}`}>{tone.title}</p>
        <p className="mt-1 text-[13px] text-muted">{tone.body}</p>
      </div>
    </div>
  );
}

// Severity breakdown as a donut, with everyday words instead of CRITICAL/HIGH/MEDIUM/LOW.
function SeverityDonut({ counts }: { counts: Record<Severity, number> }) {
  const order: Severity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"];
  const total = order.reduce((sum, sev) => sum + (counts[sev] ?? 0), 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  const color: Record<Severity, string> = {
    CRITICAL: "var(--critical)",
    HIGH: "var(--high)",
    MEDIUM: "var(--medium)",
    LOW: "var(--low)",
    UNKNOWN: "var(--dim)",
  };
  const plainLabel: Record<Severity, string> = {
    CRITICAL: "serious",
    HIGH: "important",
    MEDIUM: "moderate",
    LOW: "minor",
    UNKNOWN: "unclassified",
  };

  let drawn = 0;
  const segments = order
    .filter((sev) => (counts[sev] ?? 0) > 0)
    .map((sev) => {
      const dash = ((counts[sev] ?? 0) / total) * circumference;
      const seg = { sev, dash, offset: -drawn };
      drawn += dash;
      return seg;
    });

  return (
    <div className="flex items-center gap-6">
      <svg width="100" height="100" viewBox="0 0 104 104" className="-rotate-90 shrink-0">
        <circle cx="52" cy="52" r={radius} fill="none" strokeWidth="14" style={{ stroke: "var(--line)" }} />
        {segments.map(({ sev, dash, offset }) => (
          <circle
            key={sev}
            cx="52"
            cy="52"
            r={radius}
            fill="none"
            strokeWidth="14"
            style={{ stroke: color[sev] }}
            strokeDasharray={`${dash} ${circumference - dash}`}
            strokeDashoffset={offset}
          />
        ))}
      </svg>
      <ul className="space-y-1.5">
        {total === 0 ? (
          <li className="text-[13px] text-muted">No issues found</li>
        ) : (
          segments.map(({ sev }) => (
            <li key={sev} className="flex items-center gap-2 text-[13px] text-muted">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color[sev] }} />
              {counts[sev]} {plainLabel[sev]}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}

function newsItemsFromScan(vulns: Vulnerability[]) {
  // The API already returns vulnerabilities ranked by exploit risk ("Fix First"), unscored ones last.
  if (vulns.some((v) => v.riskScore != null)) return vulns.slice(0, 5);
  // Older scans have no risk scores: fall back to ranking by severity.
  const ordered = [...vulns].sort((a, b) => {
    const order: Record<string, number> = {
      CRITICAL: 0,
      HIGH: 1,
      MEDIUM: 2,
      LOW: 3,
      UNKNOWN: 4,
    };
    return (
      (order[(a.severity?.toUpperCase() ?? "UNKNOWN")] ?? 4) -
      (order[(b.severity?.toUpperCase() ?? "UNKNOWN")] ?? 4)
    );
  });
  return ordered.slice(0, 5);
}

export default function ScanDetail() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const [scan, setScan] = useState<Scan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Severity | "ALL">("ALL");
  const [showSummary, setShowSummary] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/signin");
      return;
    }

    let stopped = false;
    async function poll() {
      try {
        const s = await scans.get(params.id);
        if (stopped) return;
        setScan(s);
        if (s.status === "DONE" || s.status === "FAILED") return;
        setTimeout(poll, 3000);
      } catch (err) {
        if (stopped) return;
        setError(err instanceof Error ? err.message : "Failed to load scan");
      }
    }
    poll();
    return () => {
      stopped = true;
    };
  }, [params.id, router]);

  async function handleGenerateSummary() {
    if (!scan) return;
    setShowSummary(true);
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const { reply } = await scans.chat(scan.id, [
        {
          role: "user",
          content:
            "Explain this scan's results to someone with no security background. " +
            "Cover: is this image safe to use overall, roughly how many problems were found and how serious, " +
            "what the worst one could let an attacker do (in everyday terms, not jargon), and the one thing " +
            "to fix first. Avoid acronyms and technical terms where possible; if you must use one, explain it " +
            "in a few plain words right after. Plain prose, no headings or bullet points, under 120 words.",
        },
      ]);
      setSummary(reply);
    } catch (e) {
      setSummaryError(e instanceof Error ? e.message : "Failed to generate summary");
    } finally {
      setSummaryLoading(false);
    }
  }

  const counts = (scan?.vulnerabilities ?? []).reduce(
    (acc, v) => {
      const sev = (v.severity?.toUpperCase() as Severity) ?? "UNKNOWN";
      acc[sev] = (acc[sev] ?? 0) + 1;
      return acc;
    },
    {} as Record<Severity, number>,
  );

  const filtered = (scan?.vulnerabilities ?? []).filter(
    (v) => filter === "ALL" || (v.severity?.toUpperCase() as Severity) === filter,
  );

  const score = computeOverallRisk(scan?.vulnerabilities ?? []);
  const verdict = verdictFor(score, counts);

  function savePdf() {
    // Browsers use the page title as the suggested PDF file name.
    const title = document.title;
    document.title = `dockerguard-${scan?.image.replace(/[^\w.-]+/g, "-")}`;
    window.addEventListener("afterprint", () => (document.title = title), { once: true });
    window.print();
  }

  const newsItems = scan?.status === "DONE" ? newsItemsFromScan(scan.vulnerabilities ?? []) : [];

  return (
    <>
    {scan?.status === "DONE" && (
      <ScanReport
        scan={scan}
        verdict={verdict}
        counts={counts}
        gauge={<RiskGauge score={score} />}
        summary={summary}
      />
    )}
    <div className={`min-h-screen w-full bg-bg text-fg ${scan?.status === "DONE" ? "print:hidden" : ""}`}>
      <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/dashboard" className="text-[15px] font-medium tracking-tight">
            dockerguard<span className="text-dim">.</span>
          </Link>
          <div className="flex items-center gap-5">
            <Link
              href="/dashboard"
              className="text-[13px] text-muted transition-colors hover:text-fg"
            >
              ← Back<span className="hidden sm:inline"> to dashboard</span>
            </Link>
            {scan?.status === "DONE" && (
              <button
                onClick={savePdf}
                className="rounded-md bg-fg px-3.5 py-2 text-[13px] font-medium text-bg transition-opacity hover:opacity-90"
              >
                Export PDF
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16">
        {error && (
          <p className="mb-8 rounded-md border border-critical-line bg-critical-bg px-3.5 py-2.5 text-[13px] text-critical">
            {error}
          </p>
        )}

        {!scan ? (
          <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-dim">
            Loading…
          </p>
        ) : (
          <>
            {/* Image header */}
            <div className="border-b border-line pb-10">
              <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-dim">
                Image
              </p>
              <h1 className="mt-4 font-mono text-xl break-all">{scan.image}</h1>

              {newsItems[0] && (
                <div className="mt-4 rounded-md border border-line-strong bg-surface p-4">
                  <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
                    Last recorded vulnerability
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <a
                      href={`https://nvd.nist.gov/vuln/detail/${newsItems[0].vulnerabilityId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-[13px] text-fg hover:underline"
                    >
                      {newsItems[0].vulnerabilityId}
                    </a>
                    {newsItems[0].attackType && <AttackTag type={newsItems[0].attackType} />}
                    {newsItems[0].riskScore != null ? (
                      <RiskBadge risk={newsItems[0].riskScore} />
                    ) : (
                      <span
                        className={`inline-block rounded border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] ${
                          sevColor[(newsItems[0].severity?.toUpperCase() as Severity) ?? "UNKNOWN"]
                        }`}
                      >
                        {newsItems[0].severity}
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-[13px] text-muted">
                    {newsItems[0].title ??
                      `Affects ${newsItems[0].pkgName} ${newsItems[0].installedVersion}`}
                  </p>
                  {newsItems[0].fixedVersion && (
                    <p className="mt-1.5 font-mono text-[12px] text-dim">
                      Fix → {newsItems[0].fixedVersion}
                    </p>
                  )}
                  {newsItems[0].riskReasons?.length > 0 && (
                    <p className="mt-1.5 text-[12px] text-dim">
                      Why it matters: {newsItems[0].riskReasons.join(" · ")}
                    </p>
                  )}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
                <span
                  className={`rounded border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] ${
                    scan.status === "FAILED"
                      ? "border-critical-line text-critical"
                      : "border-line-strong text-muted"
                  }`}
                >
                  {scan.status}
                </span>
                <span className="text-dim">
                  Started {new Date(scan.createdAt).toLocaleString()}
                </span>
                {scan.completedAt && (
                  <span className="text-dim">
                    Completed {new Date(scan.completedAt).toLocaleString()}
                  </span>
                )}
              </div>
              {scan.errorMessage && (
                <p className="mt-5 rounded-md border border-critical-line bg-critical-bg px-3.5 py-2.5 text-[13px] text-critical">
                  {scan.errorMessage}
                </p>
              )}
            </div>

            {scan.status !== "DONE" && scan.status !== "FAILED" && (
              <div className="mt-12 rounded-md border border-dashed border-line-strong px-6 py-16 text-center">
                <span className="mx-auto block h-8 w-8 animate-spin rounded-full border-2 border-line-strong border-t-fg" />
                <p className="mt-5 font-mono text-[12px] uppercase tracking-[0.16em] text-dim">
                  {scan.status === "PENDING" ? "Queued" : "Scanning"}
                </p>
                <p className="mt-2 text-[13px] text-muted">
                  {scan.status === "PENDING"
                    ? "Waiting for a scanner slot to open up."
                    : "Running Trivy, Grype and Snyk, then triaging the results."}
                </p>
                <div className="loader-track mx-auto mt-6 h-1 w-48 rounded-full bg-line">
                  <div className="loader-bar rounded-full bg-fg" />
                </div>
              </div>
            )}

            {scan.status === "DONE" && (
              <>
                {/* Plain-language verdict */}
                <Verdict tone={verdict} />

                {/* Overall risk + breakdown */}
                <Reveal className="mt-6 flex flex-wrap items-center justify-between gap-8 rounded-md border border-line bg-surface p-6">
                  <div>
                    <RiskGauge score={score} />
                    {/* New tab, so a generated summary or chat on this page is not lost. */}
                    <Link
                      href="/how-scores-work"
                      target="_blank"
                      className="mt-4 inline-block text-[13px] text-muted underline underline-offset-4 transition-colors hover:text-fg"
                    >
                      How is this calculated?
                    </Link>
                  </div>
                  <SeverityDonut counts={counts} />
                </Reveal>

                {/* Severity summary */}
                <div className="mt-6 grid grid-cols-2 gap-px bg-line md:grid-cols-5">
                  {(["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"] as Severity[]).map((sev, i) => (
                    <Reveal key={sev} delay={i * 60} className="bg-bg">
                      <div className="p-5">
                        <p className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-dim">
                          <span className={`h-1.5 w-1.5 rounded-full ${sevDot[sev]}`} />
                          {sev}
                        </p>
                        <p className="mt-3 text-2xl font-medium tracking-tight">
                          {counts[sev] ?? 0}
                        </p>
                      </div>
                    </Reveal>
                  ))}
                </div>

                {/* AI summary + advisories */}
                <Reveal className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
                  {/* Left column: summary, then the assistant filling the height beside "Fix first" */}
                  <div className="flex flex-col gap-6">
                  <div className="rounded-md border border-line bg-surface p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
                        AI summary
                      </h2>
                      {!showSummary && (
                        <button
                          onClick={handleGenerateSummary}
                          className="rounded-md border border-line-strong px-2.5 py-1.5 text-[12px] text-muted transition-colors hover:border-dim hover:text-fg"
                        >
                          Generate
                        </button>
                      )}
                    </div>

                    {!showSummary && (
                      <p className="text-[13px] leading-relaxed text-muted">
                        Generate a risk assessment of this image based on the
                        detected vulnerabilities, with remediation guidance.
                      </p>
                    )}

                    {showSummary && summaryLoading && (
                      <div className="flex items-center gap-2.5 py-3 text-[13px] text-dim">
                        <span className="inline-block h-3 w-3 animate-spin rounded-full border-2 border-dim border-t-transparent" />
                        Analysing scan results…
                      </div>
                    )}

                    {showSummary && !summaryLoading && summaryError && (
                      <>
                        <p className="text-[13px] leading-relaxed text-critical">
                          {summaryError}
                        </p>
                        <button
                          onClick={handleGenerateSummary}
                          className="mt-4 text-[12px] text-dim transition-colors hover:text-fg"
                        >
                          Try again
                        </button>
                      </>
                    )}

                    {showSummary && !summaryLoading && summary && (
                      <>
                        <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-muted">
                          {summary}
                        </p>
                        <button
                          onClick={() => {
                            setShowSummary(false);
                            setSummary(null);
                          }}
                          className="mt-4 text-[12px] text-dim transition-colors hover:text-fg"
                        >
                          Dismiss
                        </button>
                      </>
                    )}
                  </div>

                  <Assistant scanId={scan.id} />
                  </div>

                  <div className="rounded-md border border-line bg-surface p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
                        Fix first
                      </h2>
                      <span className="font-mono text-[11px] text-dim">
                        ranked by exploit risk
                      </span>
                    </div>

                    {newsItems.length === 0 ? (
                      <p className="text-[13px] text-muted">
                        No vulnerabilities to report.
                      </p>
                    ) : (
                      <ul className="space-y-4">
                        {newsItems.map((v) => {
                          const sev = (v.severity?.toUpperCase() as Severity) ?? "UNKNOWN";
                          return (
                            <li key={v.id} className="flex items-start gap-3">
                              <span
                                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${sevDot[sev]}`}
                              />
                              <div className="min-w-0 flex-1">
                                <a
                                  href={`https://nvd.nist.gov/vuln/detail/${v.vulnerabilityId}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-mono text-[12px] text-fg hover:underline"
                                >
                                  {v.vulnerabilityId}
                                </a>
                                {v.attackType && <AttackTag type={v.attackType} />}
                                <p className="truncate text-[12px] text-muted">
                                  {v.title ?? `Affects ${v.pkgName} ${v.installedVersion}`}
                                </p>
                                {v.fixedVersion && (
                                  <p className="mt-1 font-mono text-[11px] text-dim">
                                    Fix → {v.fixedVersion}
                                  </p>
                                )}
                                {v.riskReasons?.length > 0 && (
                                  <p className="mt-1 text-[11px] text-dim">
                                    Why: {v.riskReasons.join(" · ")}
                                  </p>
                                )}
                              </div>
                              {v.riskScore != null ? (
                                <RiskBadge risk={v.riskScore} />
                              ) : (
                                <span
                                  className={`shrink-0 rounded border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] ${sevColor[sev]}`}
                                >
                                  {sev}
                                </span>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </Reveal>

                {/* Filters */}
                <Reveal className="mt-12 flex flex-wrap gap-2">
                  {(["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`rounded-md border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors ${
                        filter === f
                          ? "border-fg bg-fg text-bg"
                          : "border-line text-muted hover:border-line-strong hover:text-fg"
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </Reveal>

                {/* Vulnerability table */}
                {filtered.length === 0 ? (
                  <div className="mt-6 rounded-md border border-dashed border-line-strong px-6 py-16 text-center">
                    <p className="text-[14px] text-muted">
                      No vulnerabilities in this view.
                    </p>
                  </div>
                ) : (
                  <div className="mt-6 overflow-x-auto rounded-md border border-line">
                    <table className="w-full min-w-3xl text-left">
                      <thead>
                        <tr className="border-b border-line">
                          {["CVE", "Risk", "Package", "Installed", "Fixed in", "Severity"].map((h) => (
                            <th
                              key={h}
                              className="px-5 py-3.5 font-mono text-[11px] font-normal uppercase tracking-[0.16em] text-dim"
                            >
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {filtered.map((v) => {
                          const sev = (v.severity?.toUpperCase() as Severity) ?? "UNKNOWN";
                          return (
                            <tr
                              key={v.id}
                              className="border-b border-line/70 transition-colors last:border-b-0 hover:bg-fg/2"
                            >
                              <td className="px-5 py-4">
                                <a
                                  href={`https://nvd.nist.gov/vuln/detail/${v.vulnerabilityId}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="font-mono text-[12px] text-fg hover:underline"
                                >
                                  {v.vulnerabilityId}
                                </a>
                                {v.attackType && <AttackTag type={v.attackType} />}
                              </td>
                              <td className="px-5 py-4" title={v.riskReasons?.join("\n")}>
                                {v.riskScore != null ? (
                                  <RiskBadge risk={v.riskScore} />
                                ) : (
                                  <span className="font-mono text-[12px] text-dim">—</span>
                                )}
                              </td>
                              <td className="px-5 py-4 font-mono text-[12px] text-muted">
                                {v.pkgName}
                              </td>
                              <td className="px-5 py-4 font-mono text-[12px] text-muted">
                                {v.installedVersion}
                              </td>
                              <td className="px-5 py-4 font-mono text-[12px] text-muted">
                                {v.fixedVersion ?? "—"}
                              </td>
                              <td className="px-5 py-4">
                                <span
                                  className={`inline-block rounded border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] ${sevColor[sev]}`}
                                >
                                  {sev}
                                </span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
    </>
  );
}
