import Link from "next/link";
import AsciiHero from "./AsciiHero.tsx";
import { REFS, PEAKS } from "../lib/library.ts";
import { DISCLAIMER } from "../lib/score.ts";

const STEPS = [
  ["01", "Paste a script", "A 1-2 minute episode in English, Hindi, Hinglish, Telugu or Tamil (non-English is experimental). It is processed in memory and never stored."],
  ["02", "See where viewers may swipe", "A predicted second-by-second attention heatmap, drop-offs with the reason for each, and Hook, Retention and Cliffhanger scores."],
  ["03", "Improve and re-score", "Test a rewrite, compare before and after with the same scorer, and check the change against real reference peaks."],
] as const;

export default function Landing() {
  return <div className="land">
    <header className="land-bar">
      <span className="brand">Swipe Predictor</span>
      <Link href="/dashboard" className="btn sec">Open dashboard</Link>
    </header>
    <AsciiHero>
      <div className="tagline">Magicroll AI · Quest 02 · Predicted, not measured</div>
      <h1>See where viewers may swipe, before you shoot.</h1>
      <p className="lead">Predict where attention drops in a micro-drama script, understand why, and test a fix before a single scene is filmed.</p>
      <Link href="/dashboard" className="btn">Predict attention <span aria-hidden>↗</span></Link>
    </AsciiHero>
    <section className="lsec">
      <h2>How it works</h2>
      <div className="cols">{STEPS.map(([n, t, d]) => <div className="col" key={n}><span className="num">{n}</span><h3>{t}</h3><p>{d}</p></div>)}</div>
    </section>
    <section className="lsec">
      <h2>What it is built on</h2>
      <p className="lead">The evidence is {REFS.length} English scripted dramas with real YouTube Most Replayed curves and {PEAKS.length} hand-tagged peaks. It is a small sample, and replay shows what viewers rewatch, not where they leave. Scores are estimates, and every claim links back to a recorded moment.</p>
      <div className="note"><b>Predicted, not measured.</b> {DISCLAIMER}</div>
      <Link href="/dashboard" className="btn">Open the dashboard <span aria-hidden>↗</span></Link>
    </section>
  </div>;
}
