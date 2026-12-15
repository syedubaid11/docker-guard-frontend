"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { scans, getToken, type Scan, type Severity, type Vulnerability } from "../../../lib/api";
import Assistant from "../../../components/Assistant";
import Reveal from "../../../components/Reveal";

const sevColor: Record<Severity, string> = {
  CRITICAL: "border-[#3a2020] bg-[#150d0d] text-[#ff8080]",
  HIGH: "border-[#3a2a18] bg-[#140f09] text-[#ffb578]",
  MEDIUM: "border-[#33301a] bg-[#12110a] text-[#e6d179]",
  LOW: "border-[#1f2b3a] bg-[#0b0f15] text-[#8fb8e8]",
  UNKNOWN: "border-line-strong bg-surface text-dim",
};

const sevDot: Record<Severity, string> = {
  CRITICAL: "bg-[#ff8080]",
  HIGH: "bg-[#ffb578]",
  MEDIUM: "bg-[#e6d179]",
  LOW: "bg-[#8fb8e8]",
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
            "Give me a short risk-assessment summary of this scan: overall risk level, " +
            "how many vulnerabilities were found by severity, the most critical issues, " +
            "and what to fix first. Plain prose, no headings or bullet points, under 120 words.",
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

  const newsItems = scan?.status === "DONE" ? newsItemsFromScan(scan.vulnerabilities ?? []) : [];

  return (
    <div className="min-h-screen w-full bg-bg text-fg">
      <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/dashboard" className="text-[15px] font-medium tracking-tight">
            dockerguard<span className="text-dim">.</span>
          </Link>
          <Link
            href="/dashboard"
            className="text-[13px] text-muted transition-colors hover:text-fg"
          >
            ← Back to dashboard
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16">
        {error && (
          <p className="mb-8 rounded-md border border-[#3a2020] bg-[#150d0d] px-3.5 py-2.5 text-[13px] text-[#ff8080]">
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
              <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
                <span
                  className={`rounded border px-2 py-1 font-mono text-[10px] uppercase tracking-[0.14em] ${
                    scan.status === "FAILED"
                      ? "border-[#3a2020] text-[#ff8080]"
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
                <p className="mt-5 rounded-md border border-[#3a2020] bg-[#150d0d] px-3.5 py-2.5 text-[13px] text-[#ff8080]">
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
                {/* Severity summary */}
                <div className="mt-12 grid grid-cols-2 gap-px bg-line md:grid-cols-5">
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
                <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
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
                        <p className="text-[13px] leading-relaxed text-[#ff8080]">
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
                </div>

                {/* Filters */}
                <div className="mt-12 flex flex-wrap gap-2">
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
                </div>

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
  );
}
