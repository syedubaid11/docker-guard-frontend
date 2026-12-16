import type { Metadata } from "next";
import Link from "next/link";
import Footer from "@/components/Footer";
import Reveal from "@/components/Reveal";

export const metadata: Metadata = {
  title: "How scores work — dockerguard",
  description: "How dockerguard scores each security problem and the whole image, in plain words.",
};

const questions = [
  { q: "Can it be attacked over the internet?", a: "Worse than needing to sit at the machine." },
  { q: "Does the attacker need a password?", a: "No login needed means more people can try." },
  { q: "How hard is it to pull off?", a: "Easy attacks get used more often." },
  { q: "What could be stolen or broken?", a: "Leaked data, changed files or a crashed app." },
  { q: "What kind of mistake is it?", a: "Some kinds of bug attract attackers more than others." },
  { q: "How is it described, and how old is it?", a: "Wording and age both carry clues." },
];

// The nginx:latest scan: riskiest finding 65%, average about 15%.
const example = [
  { label: "The riskiest problem", sum: "65 × 60%", points: 39, color: "bg-fg" },
  { label: "The average problem", sum: "15 × 40%", points: 6, color: "bg-dim" },
];

const verdicts = [
  {
    range: "70 to 100",
    title: "Not safe to use yet",
    body: "Fix the serious problems first.",
    tone: "border-critical-line bg-critical-bg text-critical",
  },
  {
    range: "35 to 69",
    title: "Use with caution",
    body: "Also shown at any lower score if even one problem is rated critical or high.",
    tone: "border-high-line bg-high-bg text-high",
  },
  {
    range: "0 to 34",
    title: "Looks safe",
    body: "Nothing rated critical or high was found.",
    tone: "border-low-line bg-low-bg text-low",
  },
];

function Section({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-line py-16">
      <Reveal>
        <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-dim">{label}</p>
        <h2 className="mt-4 text-3xl font-medium leading-tight tracking-[-0.025em]">{title}</h2>
        {children}
      </Reveal>
    </section>
  );
}

export default function HowScoresWork() {
  return (
    <div className="relative min-h-screen bg-bg text-fg">
      <div aria-hidden className="grid-backdrop pointer-events-none fixed inset-0 z-0" />

      <header className="sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="text-[15px] font-medium tracking-tight">
            dockerguard<span className="text-dim">.</span>
          </Link>
          <Link
            href="/dashboard"
            className="rounded-md px-3.5 py-2 text-[13px] text-muted transition-colors hover:text-fg"
          >
            Dashboard
          </Link>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-3xl px-6">
        <section className="py-20">
          <h1 className="text-4xl font-medium leading-tight tracking-[-0.03em] sm:text-5xl">
            How scores work
          </h1>
          <p className="mt-6 text-[17px] leading-relaxed text-muted">
            A scan can find hundreds of problems, and most will never be used by an attacker. Like a
            nurse in a busy hospital, dockerguard decides which ones need attention first. The score
            is how it sorts them.
          </p>
        </section>

        <Section label="Step 1" title="Every problem gets its own score">
          <p className="mt-5 text-[15px] leading-relaxed text-muted">
            First, a scanner called Trivy lists the known security problems in the image. Then our AI
            model looks at each one and asks things like:
          </p>
          <ul className="mt-8 grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2">
            {questions.map((item) => (
              <li key={item.q} className="bg-bg p-5">
                <p className="text-[15px] font-medium tracking-tight">{item.q}</p>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{item.a}</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-[15px] leading-relaxed text-muted">
            The model learned from over 250,000 publicly reported problems, including about 1,400
            that the US cybersecurity agency CISA confirmed were used in real attacks. The more a new
            problem looks like those, the higher its percentage.
          </p>
        </Section>

        <Section label="Step 2" title="Those scores become one number">
          <p className="mt-5 text-[15px] leading-relaxed text-muted">
            A house with one broken lock is not safe just because the other doors are fine. So the
            riskiest problem counts for 60% of the overall score, and the average of all scored
            problems counts for 40%.
          </p>
          <div className="mt-8 rounded-md border border-line bg-surface p-6">
            <p className="text-[13px] text-dim">
              Example from one scan of <span className="font-mono text-muted">nginx:latest</span>
            </p>
            <dl className="mt-5 space-y-4">
              {example.map((row) => (
                <div key={row.label} className="flex flex-wrap items-baseline justify-between gap-x-6">
                  <dt className="flex items-center gap-2.5 text-[15px]">
                    <span aria-hidden className={`h-2.5 w-2.5 rounded-sm ${row.color}`} />
                    {row.label}
                  </dt>
                  <dd className="font-mono text-[13px] text-muted">
                    {row.sum} = <span className="text-fg">{row.points}</span>
                  </dd>
                </div>
              ))}
            </dl>
            <div aria-hidden className="mt-6 flex h-2.5 overflow-hidden rounded-full bg-line">
              {example.map((row) => (
                <div key={row.label} className={row.color} style={{ width: `${row.points}%` }} />
              ))}
            </div>
            <p className="mt-5 text-3xl font-medium tracking-tight">
              45<span className="text-base text-dim">/100</span>
            </p>
          </div>
        </Section>

        <Section label="Step 3" title="The number becomes plain advice">
          <ul className="mt-8 space-y-3">
            {verdicts.map((v) => (
              <li
                key={v.title}
                className={`flex flex-col gap-2 rounded-md border px-6 py-5 sm:flex-row sm:items-center sm:gap-8 ${v.tone}`}
              >
                <span className="w-24 shrink-0 font-mono text-[13px]">{v.range}</span>
                <div>
                  <p className="text-[15px] font-medium">{v.title}</p>
                  <p className="mt-1 text-[13px] text-muted">{v.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section label="Good to know" title="What the score can and cannot tell you">
          <dl className="mt-8 space-y-8">
            <div>
              <dt className="text-[15px] font-medium">65% does not mean a 65% chance of being attacked</dt>
              <dd className="mt-2 text-[15px] leading-relaxed text-muted">
                It is for putting problems in order. A 65% problem deserves your time before a 20%
                one.
              </dd>
            </div>
            <div>
              <dt className="text-[15px] font-medium">Does the order help?</dt>
              <dd className="mt-2 text-[15px] leading-relaxed text-muted">
                We tested it on about 63,000 newer problems the model had never seen. Checking only
                the top 1% of its list caught 18% of the ones used in real attacks. Sorting by the
                standard severity score (CVSS) caught 11%.
              </dd>
            </div>
            <div>
              <dt className="text-[15px] font-medium">Where it falls short</dt>
              <dd className="mt-2 text-[15px] leading-relaxed text-muted">
                It still misses most attacked problems in that top 1%, so a low score is not a
                guarantee. We chose the 60/40 split and the advice levels by judgement. Some problems
                have too little public data to score. If none can be scored, the overall number comes
                from the worst severity rating instead.
              </dd>
            </div>
          </dl>
        </Section>
      </main>

      <Footer />
    </div>
  );
}
