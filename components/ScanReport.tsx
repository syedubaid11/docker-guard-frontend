import type { Scan, Severity, Vulnerability } from "../lib/api";

const severities: Severity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"];

const sevText: Record<Severity, string> = {
  CRITICAL: "text-critical",
  HIGH: "text-high",
  MEDIUM: "text-medium",
  LOW: "text-low",
  UNKNOWN: "text-muted",
};

const MAX_FIXES = 5;
const MAX_MAJOR = 8;

const sevOf = (v: Vulnerability) => (v.severity?.toUpperCase() as Severity) ?? "UNKNOWN";
const sevRank = (v: Vulnerability) => severities.indexOf(sevOf(v));
const riskOf = (v: Vulnerability) => v.riskScore ?? -1;

// Scanner titles often repeat the package name, e.g. "curl: curl: never-ending loop".
const cleanTitle = (title: string) => title.replace(/^(\S+: )\1/, "$1");

function listNames(names: Set<string>) {
  const all = [...names];
  return all.length > 3 ? `${all.slice(0, 3).join(", ")} +${all.length - 3} more` : all.join(", ");
}

// One CVE is reported once per affected package, so rows that mean the same thing are merged.
function mergeBy(vulns: Vulnerability[], key: (v: Vulnerability) => string) {
  const groups = new Map<string, { first: Vulnerability; pkgs: Set<string>; cves: Set<string> }>();
  for (const v of vulns) {
    const k = key(v);
    const group = groups.get(k) ?? { first: v, pkgs: new Set<string>(), cves: new Set<string>() };
    group.pkgs.add(v.pkgName);
    group.cves.add(v.vulnerabilityId);
    groups.set(k, group);
  }
  return [...groups.values()];
}

function Box({
  title,
  note,
  className = "",
  children,
}: {
  title: string;
  note?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`break-inside-avoid rounded-lg border border-line-strong p-4 ${className}`}>
      <div className="mb-2.5 flex items-baseline justify-between gap-4">
        <h2 className="text-[14px] font-semibold">{title}</h2>
        {note && <p className="text-[10.5px] text-muted">{note}</p>}
      </div>
      {children}
    </section>
  );
}

// Print-only document: hidden on screen, replaces the dashboard when printing or saving as PDF.
export default function ScanReport({
  scan,
  verdict,
  counts,
  gauge,
  summary,
}: {
  scan: Scan;
  verdict: { title: string; body: string; text: string };
  counts: Record<Severity, number>;
  gauge: React.ReactNode;
  summary: string | null;
}) {
  const vulns = scan.vulnerabilities ?? [];
  const byRisk = [...vulns].sort((a, b) => riskOf(b) - riskOf(a) || sevRank(a) - sevRank(b));

  const top = byRisk[0];
  const topPkgs = new Set(
    vulns.filter((v) => v.vulnerabilityId === top?.vulnerabilityId).map((v) => v.pkgName),
  );

  const fixes = mergeBy(
    byRisk.filter((v) => v.fixedVersion),
    (v) => `${v.installedVersion}|${v.fixedVersion}`,
  ).slice(0, MAX_FIXES);

  const major = mergeBy(
    byRisk.filter((v) => sevRank(v) <= 1).sort((a, b) => sevRank(a) - sevRank(b)),
    (v) => `${v.vulnerabilityId}|${v.fixedVersion}`,
  );

  const breakdown = severities
    .filter((sev) => counts[sev])
    .map((sev) => `${counts[sev]} ${sev.toLowerCase()}`)
    .join(", ");

  return (
    <article
      data-theme="light"
      className="scan-report hidden text-[11.5px] leading-relaxed text-fg print:block"
    >
      <header className="flex items-baseline justify-between border-b border-fg pb-3">
        <p className="text-[15px] font-semibold tracking-tight">dockerguard.</p>
        <p className="text-muted">Vulnerability report</p>
      </header>

      <h1 className="mt-6 font-mono text-[19px] break-all">{scan.image}</h1>
      <p className="mt-1 text-muted">
        Scanned {new Date(scan.completedAt ?? scan.createdAt).toLocaleString()}
        {vulns.length > 0 && ` · ${vulns.length} findings: ${breakdown}`}
      </p>

      <p className={`mt-5 text-[16px] font-semibold ${verdict.text}`}>{verdict.title}</p>
      <p>{verdict.body}</p>

      <div className="mt-5 flex gap-4">
        <Box title="Risk score" className={top ? "w-[41%] shrink-0" : "w-full"}>
          {gauge}
        </Box>
        {top && (
          <Box title="Top vulnerability" note={top.riskScore != null ? "Most likely to be exploited" : undefined} className="min-w-0 flex-1">
            <p className="text-[13px] font-medium">
              {top.title ? cleanTitle(top.title) : top.vulnerabilityId}
            </p>
            <p className="mt-1 text-muted">
              {top.vulnerabilityId} in {listNames(topPkgs)}
            </p>
            <p className="mt-2">
              <span className={`font-medium ${sevText[sevOf(top)]}`}>
                {sevOf(top)[0] + sevOf(top).slice(1).toLowerCase()} severity
              </span>
              {top.riskScore != null && ` · ${Math.round(top.riskScore * 100)}% exploit risk`}
              {` · ${top.fixedVersion ? `Fixed in ${top.fixedVersion}` : "No fix released yet"}`}
            </p>
          </Box>
        )}
      </div>

      {summary && (
        <Box title="Summary" className="mt-4">
          <p className="whitespace-pre-wrap">{summary}</p>
        </Box>
      )}

      {vulns.length > 0 && (
        <Box title="Fix first" note={fixes.length > 0 ? "Updates available now" : undefined} className="mt-4">
          {fixes.length === 0 ? (
            <p>No updates have been released for these findings yet.</p>
          ) : (
            <ol className="space-y-1.5">
              {fixes.map(({ first, pkgs, cves }, i) => (
                <li key={first.id} className="flex gap-2">
                  <span className="w-3 shrink-0 text-muted">{i + 1}.</span>
                  <p className="min-w-0 flex-1 font-medium">
                    Upgrade {listNames(pkgs)} to {first.fixedVersion}
                  </p>
                  <p className="shrink-0 text-muted">
                    Fixes {first.vulnerabilityId}
                    {cves.size > 1 && ` and ${cves.size - 1} more`}
                  </p>
                </li>
              ))}
            </ol>
          )}
        </Box>
      )}

      {major.length > 0 && (
        <Box
          title="Major findings"
          note={
            major.length > MAX_MAJOR
              ? `Top ${MAX_MAJOR} of ${major.length} critical and high`
              : "Critical and high severity"
          }
          className="mt-4"
        >
          <table className="w-full table-fixed text-left text-[10.5px]">
            <thead>
              <tr className="border-b border-line-strong text-muted">
                <th className="w-[21%] py-1.5 pr-3 font-medium">ID</th>
                <th className="w-[11%] py-1.5 pr-3 font-medium">Severity</th>
                <th className="w-[36%] py-1.5 pr-3 font-medium">Package</th>
                <th className="w-[24%] py-1.5 pr-3 font-medium">Fixed in</th>
                <th className="w-[8%] py-1.5 text-right font-medium">Risk</th>
              </tr>
            </thead>
            <tbody>
              {major.slice(0, MAX_MAJOR).map(({ first, pkgs }) => (
                <tr key={first.id} className="border-b border-line align-top last:border-b-0">
                  <td className="py-1.5 pr-3 break-words">{first.vulnerabilityId}</td>
                  <td className={`py-1.5 pr-3 font-medium ${sevText[sevOf(first)]}`}>
                    {sevOf(first) === "CRITICAL" ? "Critical" : "High"}
                  </td>
                  <td className="py-1.5 pr-3 break-words">{listNames(pkgs)}</td>
                  <td className="py-1.5 pr-3 break-words">{first.fixedVersion ?? "No fix yet"}</td>
                  <td className="py-1.5 text-right tabular-nums">
                    {first.riskScore != null ? `${Math.round(first.riskScore * 100)}%` : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Box>
      )}
    </article>
  );
}
