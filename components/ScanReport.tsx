import type { Scan, Severity, Vulnerability } from "../lib/api";

const severities: Severity[] = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "UNKNOWN"];

const sevText: Record<Severity, string> = {
  CRITICAL: "text-critical",
  HIGH: "text-high",
  MEDIUM: "text-medium",
  LOW: "text-low",
  UNKNOWN: "text-muted",
};

const sevName = (sev: Severity) => sev[0] + sev.slice(1).toLowerCase();

function Heading({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-9 mb-3 break-after-avoid text-[15px] font-semibold">{children}</h2>;
}

// Print-only document: hidden on screen, replaces the dashboard when printing or saving as PDF.
export default function ScanReport({
  scan,
  score,
  verdict,
  counts,
  fixFirst,
  summary,
}: {
  scan: Scan;
  score: number;
  verdict: { title: string; body: string; text: string };
  counts: Record<Severity, number>;
  fixFirst: Vulnerability[];
  summary: string | null;
}) {
  const vulns = scan.vulnerabilities ?? [];

  return (
    <article data-theme="light" className="hidden text-[12px] leading-relaxed text-fg print:block">
      <header className="flex items-baseline justify-between border-b border-fg pb-3">
        <p className="text-[15px] font-semibold tracking-tight">dockerguard.</p>
        <p className="text-muted">Vulnerability report</p>
      </header>

      <h1 className="mt-8 font-mono text-[20px] break-all">{scan.image}</h1>
      <p className="mt-1 text-muted">
        Scanned {new Date(scan.completedAt ?? scan.createdAt).toLocaleString()}
      </p>

      <section className="mt-7 flex items-start justify-between gap-10">
        <div>
          <p className={`text-[17px] font-semibold ${verdict.text}`}>{verdict.title}</p>
          <p className="mt-1 max-w-md">{verdict.body}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[26px] leading-none font-semibold">
            {score}
            <span className="text-[13px] font-normal text-muted"> / 100</span>
          </p>
          <p className="mt-1.5 text-muted">Risk score, higher is worse</p>
        </div>
      </section>

      <dl className="mt-7 grid grid-cols-5 border-y border-line-strong py-3">
        {severities.map((sev) => (
          <div key={sev}>
            <dt className="text-muted">{sevName(sev)}</dt>
            <dd className={`text-[18px] font-semibold ${counts[sev] ? sevText[sev] : "text-muted"}`}>
              {counts[sev] ?? 0}
            </dd>
          </div>
        ))}
      </dl>

      {summary && (
        <section>
          <Heading>Summary</Heading>
          <p className="whitespace-pre-wrap">{summary}</p>
        </section>
      )}

      {fixFirst.length > 0 && (
        <section>
          <Heading>Fix first</Heading>
          <ol className="space-y-3">
            {fixFirst.map((v, i) => (
              <li key={v.id} className="flex gap-3 break-inside-avoid">
                <span className="w-3 shrink-0 text-muted">{i + 1}.</span>
                <div>
                  <p className="font-medium">
                    {v.fixedVersion
                      ? `Upgrade ${v.pkgName} from ${v.installedVersion} to ${v.fixedVersion}`
                      : `${v.pkgName} ${v.installedVersion}: no fix released yet`}
                  </p>
                  <p className="text-muted">
                    {v.vulnerabilityId}
                    {v.title && ` · ${v.title}`}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {vulns.length > 0 && (
        <section>
          <Heading>All findings ({vulns.length})</Heading>
          <table className="w-full table-fixed text-left text-[10.5px]">
            <thead>
              <tr className="border-b border-fg">
                <th className="w-[21%] py-2 pr-3 font-semibold">ID</th>
                <th className="w-[11%] py-2 pr-3 font-semibold">Severity</th>
                <th className="w-[22%] py-2 pr-3 font-semibold">Package</th>
                <th className="w-[19%] py-2 pr-3 font-semibold">Installed</th>
                <th className="w-[19%] py-2 pr-3 font-semibold">Fixed in</th>
                <th className="w-[8%] py-2 text-right font-semibold">Risk</th>
              </tr>
            </thead>
            <tbody>
              {vulns.map((v) => {
                const sev = (v.severity?.toUpperCase() as Severity) ?? "UNKNOWN";
                return (
                  <tr key={v.id} className="break-inside-avoid border-b border-line align-top">
                    <td className="py-1.5 pr-3 break-words">{v.vulnerabilityId}</td>
                    <td className={`py-1.5 pr-3 font-medium ${sevText[sev]}`}>{sevName(sev)}</td>
                    <td className="py-1.5 pr-3 break-words">{v.pkgName}</td>
                    <td className="py-1.5 pr-3 break-words">{v.installedVersion}</td>
                    <td className="py-1.5 pr-3 break-words">{v.fixedVersion ?? "No fix yet"}</td>
                    <td className="py-1.5 text-right tabular-nums">
                      {v.riskScore != null ? `${Math.round(v.riskScore * 100)}%` : "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </article>
  );
}
