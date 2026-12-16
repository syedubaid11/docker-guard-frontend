import Link from "next/link";
import { FiLayers, FiCpu, FiEye, FiTerminal } from "react-icons/fi";
import type { IconType } from "react-icons";
import { allBreakages } from "../lib/constants";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";

const feed = allBreakages.slice(0, 10);

const severityTone: Record<string, string> = {
  Critical: "text-fg",
  High: "text-muted",
  Medium: "text-dim",
};

const capabilities: { icon: IconType; title: string; body: string }[] = [
  {
    icon: FiLayers,
    title: "Multi-engine scanning",
    body: "Trivy, Grype and Snyk run against every image. One reconciled result, no conflicting reports.",
  },
  {
    icon: FiCpu,
    title: "AI triage",
    body: "Findings are ranked by real exposure in your image, not by raw severity score alone.",
  },
  {
    icon: FiEye,
    title: "Continuous watch",
    body: "Images you have already scanned are re-checked as new advisories land.",
  },
  {
    icon: FiTerminal,
    title: "Pipeline API",
    body: "The same scan behind a single HTTP call, ready to gate a build in CI.",
  },
];

const steps = [
  { n: "1", title: "Paste image", body: "Any public or private registry reference." },
  { n: "2", title: "Scan", body: "Engines run in parallel in the cloud." },
  { n: "3", title: "Triage", body: "Results are deduplicated and ranked." },
  { n: "4", title: "Act", body: "Read the fix, not the JSON." },
];

const today = [
  "Install and maintain three scanners locally",
  "Reconcile conflicting output by hand",
  "Read thousands of lines of raw JSON",
  "Wait on slow, brittle CI integrations",
];

const instead = [
  "One hosted scan, nothing to install",
  "Deduplicated findings from every engine",
  "Plain-language explanation and fix",
  "A single API call inside your pipeline",
];

const backend = [
  { title: "API + queue", body: "Checks your login and queues the scan in Redis." },
  { title: "Scanner", body: "Trivy lists every known CVE in the image." },
  { title: "AI engine", body: "Scores exploit risk, tags the attack type, explains why." },
];

const results = ["Risk score per CVE", "Attack type", "Fix-first list"];

function Arrow() {
  return (
    <span aria-hidden className="flex items-center justify-center font-mono text-dim">
      <span className="lg:hidden">↓</span>
      <span className="hidden lg:inline">→</span>
    </span>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-dim">
      {children}
    </p>
  );
}

export default function Home() {
  return (
    <div className="relative min-h-screen bg-bg text-fg">
      <div
        aria-hidden
        className="grid-backdrop pointer-events-none fixed inset-0 z-0"
      />

      <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="text-[15px] font-medium tracking-tight">
            dockerguard<span className="text-dim">.</span>
          </Link>
          <nav className="flex items-center gap-2">
            <Link
              href="/how-scores-work"
              className="hidden rounded-md px-3.5 py-2 text-[13px] text-muted transition-colors hover:text-fg sm:block"
            >
              How scores work
            </Link>
            <Link
              href="/signin"
              className="rounded-md px-3.5 py-2 text-[13px] text-muted transition-colors hover:text-fg"
            >
              Sign in
            </Link>
            <Link
              href="/signup"
              className="rounded-md bg-fg px-3.5 py-2 text-[13px] font-medium text-bg transition-colors hover:opacity-90"
            >
              Get started
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-6xl px-6">
        {/* Hero */}
        <section className="grid gap-16 py-24 lg:grid-cols-[1.4fr_0.85fr] lg:gap-20 lg:py-32">
          <div>
            <Label>Container security</Label>
            <h1 className="mt-7 text-[clamp(2.25rem,4.6vw,3.5rem)] font-medium leading-[1.05] tracking-[-0.035em]">
              Ship images without
              <br className="hidden sm:block" /> the vulnerabilities.
            </h1>
            <p className="mt-7 max-w-md text-[15px] leading-relaxed text-muted">
              Paste a Docker image. dockerguard scans it across every major
              engine and returns one prioritised, readable report.
            </p>

            <div className="mt-10 flex flex-wrap gap-3">
              <Link
                href="/signup"
                className="rounded-md bg-fg px-5 py-2.5 text-sm font-medium text-bg transition-colors hover:opacity-90"
              >
                Start scanning
              </Link>
              <Link
                href="/signin"
                className="rounded-md border border-line-strong px-5 py-2.5 text-sm text-fg transition-colors hover:border-dim hover:bg-fg/[0.03]"
              >
                Sign in
              </Link>
            </div>

            <div className="mt-12 flex flex-wrap items-center gap-x-3 gap-y-2 font-mono text-[11px] uppercase tracking-[0.14em] text-dim">
              <span>No install</span>
              <span aria-hidden>/</span>
              <span>No config</span>
              <span aria-hidden>/</span>
              <span>Results in seconds</span>
            </div>
          </div>

          {/* Live feed */}
          <aside className="lg:pt-2">
            <div className="overflow-hidden rounded-md border border-line bg-surface">
              <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
                  Recent breakages
                </span>
                <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
                  <span className="h-1.5 w-1.5 rounded-full bg-muted" />
                  Live
                </span>
              </div>

              <div className="ticker">
                <div className="ticker-track">
                  {[...feed, ...feed].map((breakage, index) => (
                    <div
                      key={`${breakage.id}-${index}`}
                      className="flex items-center justify-between gap-4 border-b border-line/70 px-5 py-3.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[13px] text-fg/90">
                          {breakage.name}
                        </p>
                        <p className="mt-1 truncate font-mono text-[11px] text-dim">
                          {breakage.id}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] ${
                          severityTone[breakage.severity] ?? "text-dim"
                        }`}
                      >
                        {breakage.severity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <Link
                href="/signin"
                className="block border-t border-line px-5 py-3.5 text-center text-[13px] text-muted transition-colors hover:bg-fg/[0.03] hover:text-fg"
              >
                View all issues
              </Link>
            </div>
          </aside>
        </section>

        {/* Capabilities */}
        <section className="border-t border-line py-20">
          <Label>What you get</Label>
          <div className="mt-12 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
            {capabilities.map((c, i) => (
              <Reveal key={c.title} delay={i * 80} className="bg-bg">
                <div className="group h-full p-6 transition-colors hover:bg-surface sm:p-7">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-md border border-line-strong text-fg transition-colors group-hover:border-dim">
                      <c.icon size={16} />
                    </span>
                    <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-dim">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted" />
                      Live
                    </span>
                  </div>
                  <h3 className="mt-5 text-[15px] font-medium tracking-tight">
                    {c.title}
                  </h3>
                  <p className="mt-2.5 text-[13px] leading-relaxed text-muted">
                    {c.body}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section className="border-t border-line py-20">
          <Label>How it works</Label>
          <ol className="mt-12 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <Reveal as="li" key={s.n} delay={i * 80} className="bg-bg p-6 transition-colors hover:bg-surface sm:p-7">
                <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line-strong font-mono text-[11px] text-muted">
                  {s.n}
                </span>
                <h3 className="mt-5 text-[15px] font-medium tracking-tight">
                  {s.title}
                </h3>
                <p className="mt-2.5 text-[13px] leading-relaxed text-muted">
                  {s.body}
                </p>
              </Reveal>
            ))}
          </ol>
        </section>

        {/* Comparison */}
        <section className="border-t border-line py-20">
          <Reveal>
            <Label>Why bother</Label>
            <h2 className="mt-7 max-w-lg text-3xl font-medium leading-tight tracking-[-0.025em]">
              Docker scanning is a tooling problem before it is a security one.
            </h2>

            <div className="mt-14 grid gap-px bg-line md:grid-cols-2">
              <div className="bg-bg p-7 md:pr-10">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
                  Today
                </p>
                <ul className="mt-6 space-y-3.5">
                  {today.map((item) => (
                    <li
                      key={item}
                      className="flex gap-3 text-[14px] leading-relaxed text-muted"
                    >
                      <span aria-hidden className="text-dim">
                        —
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-bg p-7 md:pl-10">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted">
                  With dockerguard
                </p>
                <ul className="mt-6 space-y-3.5">
                  {instead.map((item) => (
                    <li
                      key={item}
                      className="flex gap-3 text-[14px] leading-relaxed text-fg"
                    >
                      <span aria-hidden className="text-dim">
                        —
                      </span>
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>
        </section>

        {/* Architecture */}
        <section className="border-t border-line py-20">
          <Reveal>
            <Label>Architecture</Label>
            <h2 className="mt-7 max-w-lg text-3xl font-medium leading-tight tracking-[-0.025em]">
              Sophisticated scanning, all running on one small server.
            </h2>

            <figure
              aria-label="You enter an image, the backend scans it and scores each CVE, and results come back to you"
              className="mt-14 grid items-stretch gap-4 lg:grid-cols-[1fr_auto_3.2fr_auto_1fr]"
            >
              <div className="rounded-lg border border-line-strong bg-surface p-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">You</p>
                <p className="mt-5 text-[15px] font-medium tracking-tight">Enter an image</p>
                <p className="mt-3 inline-block rounded border border-line-strong px-2 py-1 font-mono text-[12px] text-muted">
                  nginx:1.21
                </p>
              </div>

              <Arrow />

              <div className="rounded-lg border border-dashed border-line-strong p-4">
                <p className="flex items-center gap-2 px-2 pt-1 font-mono text-[11px] uppercase tracking-[0.18em] text-dim">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-muted" />
                  Backend — processing
                </p>
                <ol className="mt-4 grid gap-3 sm:grid-cols-3">
                  {backend.map((b, i) => (
                    <li
                      key={b.title}
                      className="relative rounded-md border border-line bg-bg p-5"
                    >
                      <span
                        aria-hidden
                        className="absolute right-3 top-3 h-1.5 w-1.5 animate-pulse rounded-full bg-dim"
                        style={{ animationDelay: `${i * 400}ms` }}
                      />
                      <span className="font-mono text-[11px] text-dim">0{i + 1}</span>
                      <h3 className="mt-3 text-[15px] font-medium tracking-tight">{b.title}</h3>
                      <p className="mt-2 text-[13px] leading-relaxed text-muted">{b.body}</p>
                    </li>
                  ))}
                </ol>
              </div>

              <Arrow />

              <div className="rounded-lg border border-line-strong bg-surface p-6">
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-dim">Results</p>
                <ul className="mt-5 space-y-2.5">
                  {results.map((r) => (
                    <li key={r} className="flex gap-3 text-[14px] leading-relaxed text-fg">
                      <span aria-hidden className="text-dim">—</span>
                      {r}
                    </li>
                  ))}
                </ul>
              </div>
            </figure>
          </Reveal>
        </section>

        {/* CTA */}
        <section className="border-t border-line py-24">
          <Reveal className="flex flex-col items-start justify-between gap-8 sm:flex-row sm:items-end">
            <div>
              <h2 className="max-w-xl text-3xl font-medium leading-tight tracking-[-0.025em]">
                Scan your first image in under a minute.
              </h2>
              <p className="mt-4 text-[15px] text-muted">
                No credit card, no agent, no local setup.
              </p>
            </div>
            <Link
              href="/signup"
              className="shrink-0 rounded-md bg-fg px-5 py-2.5 text-sm font-medium text-bg transition-colors hover:opacity-90"
            >
              Get started
            </Link>
          </Reveal>
        </section>
      </main>

      <Footer />
    </div>
  );
}
