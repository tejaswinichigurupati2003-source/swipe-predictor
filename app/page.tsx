"use client";
import { useEffect, useState } from "react";
import AsciiHero from "./AsciiHero.tsx";
import { Area, AreaChart, CartesianGrid, Legend, Line, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Analysis, DropOff } from "../lib/score.ts";
import type { RewriteResult } from "../lib/rewrite.ts";
import { DISCLAIMER } from "../lib/score.ts";
import { applyEdits } from "../lib/edits.ts";
import { OPS, OP_LABEL, type Op } from "../lib/whatif.ts";
import { REFS, PEAKS, patternCounts, tagStats, decileBaseline, watchUrl } from "../lib/library.ts";
import { STRONG, WEAK, LANG } from "../lib/samples.ts";
import type { VideoMeta } from "../lib/youtube.ts";
import { SEEDS, SEGMENTS, TRIGGERS, GUARDRAILS, scoreFit, type Candidate, type Person } from "../lib/gtm.ts";
import { parseRetentionCsv, validate, SYNTHETIC_FIXTURE_CSV, type Prediction, type ValidationReport } from "../lib/validate.ts";

const TABS = ["Script Analyzer", "Rewrite Studio", "Opening A/B", "Series", "Validate", "Reference Library", "Pattern Explorer", "Market Intelligence", "Integrations"] as const;
type Tab = (typeof TABS)[number];
const ICONS: Record<string, string> = { "Script Analyzer": "📝", "Rewrite Studio": "✏️", "Opening A/B": "🎬", Series: "📺", Validate: "📏", "Reference Library": "📼", "Pattern Explorer": "🧭", "Market Intelligence": "🎯", Integrations: "🔌" };
const col = (v: number) => `hsl(210 ${v}% ${14 + v * 0.42}%)`; // low = dark grey, high = accent blue
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
type Sem = { status: string; model?: string; error?: string };
type A = Analysis & { semantic?: Sem };

async function call<T>(url: string, body?: unknown): Promise<T> {
  const r = await fetch(url, body ? { method: "POST", body: JSON.stringify(body) } : undefined).catch(() => { throw new Error("Cannot reach the server. Is `npm run dev` (or `npm start`) still running, and are you on its URL?"); });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Request failed");
  return j;
}

function Disclaimer() { return <div className="note"><b>Predicted, not measured.</b> {DISCLAIMER} Survival and swipe-risk figures are modeled from those estimates with fixed, uncalibrated parameters.</div>; }

function Strip({ a, onPick }: { a: Analysis; onPick?: (s: number) => void }) {
  return <div className="strip" role="img" aria-label="Predicted attention per second, dark is low, blue is high">
    {a.heat.map((v, s) => <i key={s} style={{ background: col(v) }} title={`${mmss(s)} predicted ${v}/100 (estimated timing)`} onClick={() => onPick?.(s)} />)}
  </div>;
}

function Chart({ a, onPick }: { a: Analysis; onPick?: (s: number) => void }) {
  const data = a.heat.map((v, s) => ({ s, v, surv: a.survival[s], risk: a.swipeRisk[s] }));
  return <div style={{ height: 230 }}><ResponsiveContainer>
    <AreaChart data={data} onClick={(e) => { const l = (e as { activeLabel?: number | string } | null)?.activeLabel; if (l !== undefined) onPick?.(Number(l)); }}>
      <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
      <XAxis dataKey="s" tickFormatter={mmss} /><YAxis domain={[0, 100]} width={30} />
      <Tooltip formatter={(v, n) => [n === "risk" ? `${v}% per second` : `${v}/100`, n === "v" ? "Local attention (predicted)" : n === "surv" ? "Modeled survival (uncalibrated)" : "Swipe hazard (modeled)"]} labelFormatter={(s) => `${mmss(Number(s))} (estimated time)`} />
      <Legend formatter={(n) => (n === "v" ? "Local attention (predicted)" : "Modeled survival (cumulative, uncalibrated)")} />
      {a.dropoffs.map((d, i) => <ReferenceArea key={i} x1={Math.floor(d.start)} x2={Math.ceil(d.end)} fill="#ededed" fillOpacity={0.1} />)}
      <Area dataKey="v" stroke="#52a8ff" fill="#52a8ff" fillOpacity={0.18} isAnimationActive />
      <Line dataKey="surv" stroke="#ededed" strokeDasharray="5 3" dot={false} isAnimationActive />
    </AreaChart></ResponsiveContainer></div>;
}

function Scores({ a, b }: { a: Analysis; b?: Analysis }) {
  const items: [string, number, number | undefined, string, boolean?][] = [
    ["Retention Score", a.scores.retention, b?.scores.retention, "Mean predicted attention. Not audience retention."],
    ["Hook Score", a.scores.hook, b?.scores.hook, "First 3 seconds"],
    ["Cliffhanger Score", a.scores.cliffhanger, b?.scores.cliffhanger, "Last 5 seconds"],
    ["Unlock index", a.scores.unlock, b?.scores.unlock, "Uncalibrated index, not a purchase probability"],
    ["Modeled completion %", a.modeledCompletion, b?.modeledCompletion, "Share still watching at the end, modeled"],
    ["Early swipe risk %", a.earlySwipeRisk, b?.earlySwipeRisk, "Modeled chance of leaving in 3 s (lower is better)", true],
  ];
  return <div className="grid">{items.map(([l, v, w, h, inv]) => {
    const d = w === undefined ? 0 : Math.round((w - v) * 10) / 10, good = inv ? d <= 0 : d >= 0;
    return <div className="stat" key={l}><div className="n">{w ?? v}{w !== undefined && <small className={good ? "up" : "down"}> {d >= 0 ? "+" : ""}{d}</small>}</div><div className="l"><b>{l}</b><br />{h}</div></div>;
  })}</div>;
}

function Dims({ a, b }: { a: Analysis; b?: Analysis }) {
  return <table><thead><tr><th>Dimension</th><th>{b ? "Original" : "Score"}</th>{b && <><th>Revised</th><th>Change</th></>}</tr></thead><tbody>
    {(Object.keys(a.dims) as (keyof Analysis["dims"])[]).map((k) => <tr key={k}><td style={{ textTransform: "capitalize" }}>{k}</td>
      <td><div className="bar"><i style={{ width: a.dims[k] + "%" }} /></div>{a.dims[k]}</td>
      {b && <><td>{b.dims[k]}</td><td className={b.dims[k] >= a.dims[k] ? "up" : "down"}>{b.dims[k] - a.dims[k] > 0 ? "+" : ""}{b.dims[k] - a.dims[k]}</td></>}</tr>)}
  </tbody></table>;
}

function Compare({ a, b, title }: { a: Analysis; b: Analysis; title: string }) {
  return <>
    <h2>{title}</h2><Scores a={a} b={b} />
    <div className="two"><div className="card"><h3>Original</h3><Strip a={a} /><small>{a.totalSec.toFixed(0)}s</small></div><div className="card"><h3>Changed</h3><Strip a={b} /><small>{b.totalSec.toFixed(0)}s ({(b.totalSec - a.totalSec).toFixed(0)}s, estimated)</small></div></div>
    <div className="card"><Dims a={a} b={b} /></div>
    {a.mode !== b.mode && <p className="err">The two versions were scored by different methods, so the comparison is not valid.</p>}
  </>;
}

function DropCard({ d, open, onOpen }: { d: DropOff; open: boolean; onOpen: () => void }) {
  return <div className="card dropoff" onClick={onOpen}>
    <h3>{mmss(d.start)}-{mmss(d.end)} · predicted {d.attention}/100 · Pattern {d.pattern}: {d.patternName}</h3>
    <div><span className={`tag ${d.confidence}`}>evidence confidence: {d.confidence}</span>{d.weakDims.map((w) => <span className="tag" key={w}>weak {w}</span>)}{d.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
    <p style={{ margin: "8px 0" }}><i>“{d.excerpt}”</i></p>
    <p style={{ margin: 0 }}>{d.reason}</p>
    <p style={{ margin: "6px 0 0" }}><b>Try:</b> {d.fix}</p>
    {open && <div style={{ marginTop: 10, borderTop: "1px solid var(--line)", paddingTop: 8 }}>
      <b>Evidence drawer</b> <small>({d.evidenceLabel}). Closest recorded peaks from the 10-video library, ranked by BM25; links open at that moment.</small>
      {d.refs.length ? <table><tbody>{d.refs.map((r, i) => <tr key={i}><td><a href={r.url} target="_blank" rel="noreferrer">{r.id}: {r.title}</a></td><td>{r.tag} ({r.status})</td><td>{r.note}<br /><small>{r.positionNote}</small></td></tr>)}</tbody></table> : <p>No matching recorded observation. This flag rests on the rule only.</p>}
      <small>Limits: replay peaks show what viewers rewatch, not where they leave; sags are inferred, not measured. The library is 10 long-form videos (9-19 min) versus a 1-2 minute script, so patterns are matched by relative position, and 10 videos is a small sample.</small>
    </div>}
  </div>;
}

export default function Page() {
  const [tab, setTab] = useState<Tab>("Script Analyzer");
  const [script, setScript] = useState(WEAK);
  const [a, setA] = useState<A>();
  const [sem, setSem] = useState<string>("");
  const [rw, setRw] = useState<RewriteResult>();
  const [accepted, setAccepted] = useState<Set<number>>(new Set());
  const [edited, setEdited] = useState<Analysis>();
  const [wi, setWi] = useState<{ op: Op; before: Analysis; after: Analysis; changes: { what: string; why: string }[]; script: string }>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [clock, setClock] = useState(["", ""]);
  const [open, setOpen] = useState<number>(-1);
  const [consent, setConsent] = useState(false);
  const [focus, setFocus] = useState("auto");
  const [beatNo, setBeatNo] = useState(0);
  const [ab, setAb] = useState<[string, string]>(["DANA: Liar! You told everyone my secret!\nMAYA: I never said a word. Check your phone.", "Hi everyone, welcome back. Today is the first day of school and I want to tell you about my morning.\nMAYA: It was a normal morning."]);
  const [abRes, setAbRes] = useState<[Analysis, Analysis]>();
  const [eps, setEps] = useState([STRONG, WEAK, LANG.en].join("\n=== EPISODE ===\n"));
  const [series, setSeries] = useState<any>();
  const [health, setHealth] = useState<{ name: string; status: string; detail: string }[]>();
  const [snaps, setSnaps] = useState<(Prediction & { title: string })[]>([]);
  const [snapIdx, setSnapIdx] = useState(0);
  const [csv, setCsv] = useState("");
  const [userRefs, setUserRefs] = useState<VideoMeta[]>([]);
  const [fresh, setFresh] = useState<Record<string, VideoMeta>>({});
  const [urlText, setUrlText] = useState("");
  const [ytNote, setYtNote] = useState("");
  const [domains, setDomains] = useState<Record<string, string>>({});
  const [contacts, setContacts] = useState<Record<string, Person[]>>({});
  const [found, setFound] = useState<Record<string, Candidate[]>>({});
  const [query, setQuery] = useState("English vertical micro drama production studio");
  const [disc, setDisc] = useState<Candidate[]>();
  const [vrep, setVrep] = useState<{ r: ValidationReport; warnings: string[]; synthetic: boolean }>();

  useEffect(() => { const f = () => { const d = new Date(); setClock([d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }), d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })]); }; f(); const t = setInterval(f, 30000); return () => clearInterval(t); }, []);
  useEffect(() => { try { setUserRefs(JSON.parse(localStorage.getItem("swipe-userrefs") || "[]")); setFresh(JSON.parse(localStorage.getItem("swipe-fresh") || "{}")); } catch { /* ignore corrupt storage */ } }, []);
  useEffect(() => { try { setSnaps(JSON.parse(localStorage.getItem("swipe-snapshots") || "[]")); } catch { /* ignore corrupt storage */ } }, []);

  const run = async <T,>(f: () => Promise<T>) => { setBusy(true); setErr(""); try { return await f(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); } };
  // Progressive: the rule-based result shows at once; the semantic pass (needs consent) upgrades it when it returns.
  const analyze = () => run(async () => {
    setRw(undefined); setEdited(undefined); setWi(undefined); setOpen(-1); setSem("");
    const base = await call<A>("/api/analyze", { script }); setA(base);
    if (consent) {
      setSem("Semantic pass running…");
      call<A>("/api/analyze", { script, semantic: true }).then((h) => { setA(h); setSem(h.semantic?.status === "unavailable" ? `Semantic pass unavailable (${h.semantic.error}). Showing the rule-based scorer.` : `Hybrid scoring: semantic features from ${h.semantic?.model} (${h.semantic?.status}).`); }).catch((e) => setSem("Semantic pass failed: " + e.message));
    } else setSem("Rule-based scoring. Tick the consent box to add the AI semantic pass.");
  });
  const doRewrite = (mode: "ai" | "rules", f = focus) => run(async () => { const r = await call<RewriteResult>("/api/rewrite", { script, mode, consent, focus: f, beat: beatNo }); setRw(r); setAccepted(new Set(r.edits.map((e) => e.i))); setEdited(undefined); setTab("Rewrite Studio"); });
  const chosen = rw ? rw.edits.filter((e) => accepted.has(e.i)) : [];
  const chosenScript = rw ? applyEdits(rw.before.beats, chosen) : "";
  const rescore = () => run(async () => setEdited(await call<Analysis>("/api/analyze", { script: chosenScript, semantic: rw?.after.mode === "hybrid" })));
  const accept = () => { setScript(chosenScript); setA(undefined); setRw(undefined); setEdited(undefined); setTab("Script Analyzer"); };
  const loadTab = (t: Tab) => { setTab(t); setErr(""); if (t === "Integrations" && !health) call<typeof health>("/api/health").then(setHealth).catch((e) => setErr(e.message)); };
  const save = () => { if (!a) return; const p = { rubricVersion: a.rubricVersion, totalSec: a.totalSec, survival: a.survival, dropoffs: a.dropoffs.map((d) => ({ start: d.start, end: d.end })), createdAt: new Date().toISOString(), title: script.slice(0, 40).replace(/\n/g, " ") }; const n = [...snaps, p].slice(-10); setSnaps(n); setSnapIdx(n.length - 1); localStorage.setItem("swipe-snapshots", JSON.stringify(n)); };
  const saveRefs = (u: VideoMeta[], f: Record<string, VideoMeta>) => { setUserRefs(u); setFresh(f); localStorage.setItem("swipe-userrefs", JSON.stringify(u)); localStorage.setItem("swipe-fresh", JSON.stringify(f)); };
  const yt = (inputs: string[], mode: "add" | "refresh") => run(async () => {
    const r = await call<{ items: VideoMeta[]; missing: string[]; invalid: string[] }>("/api/youtube", { inputs });
    const builtIn = new Set(REFS.map((x) => x.videoId)), f = { ...fresh }; let u = [...userRefs];
    for (const m of r.items) { if (builtIn.has(m.id)) f[m.id] = m; else u = [...u.filter((x) => x.id !== m.id), m]; }
    saveRefs(u, f);
    setYtNote(`${mode === "add" ? "Added or updated" : "Refreshed"} ${r.items.length} video(s)${r.missing.length ? "; not found or private: " + r.missing.join(", ") : ""}${r.invalid.length ? "; not a YouTube link: " + r.invalid.join(", ") : ""}.`);
    if (mode === "add") setUrlText("");
  });
  const gtmSearch = (q: string, into: (c: Candidate[]) => void) => run(async () => into((await call<{ results: Candidate[] }>("/api/gtm/search", { query: q })).results));
  const findPeople = (d: string) => run(async () => { const r = await call<{ people: Person[] }>("/api/gtm/contacts", { domain: d }); setContacts((c) => ({ ...c, [d]: r.people })); });
  const doValidate = (text: string, synthetic: boolean) => { try { setErr(""); const p = parseRetentionCsv(text); const s = snaps[snapIdx]; if (!s) throw new Error("Save a prediction snapshot first (Script Analyzer > Save prediction)."); setVrep({ r: validate(s, p.points), warnings: p.warnings, synthetic }); } catch (e) { setVrep(undefined); setErr((e as Error).message); } };

  return <>
    <div className="bar"><div><span className="logo" aria-hidden>◢</span><span>Swipe Predictor</span></div><div><span>{clock[0]}</span><span>{clock[1]}</span></div></div>
    <nav className="dock" aria-label="Sections">{TABS.map((t) => <button key={t} className={t === tab ? "on" : ""} onClick={() => loadTab(t)}><i aria-hidden>{ICONS[t]}</i>{t}</button>)}</nav>
    <main>
      {err && <p className="err">{err}</p>}

      {tab === "Script Analyzer" && <>
        <AsciiHero>
          <div className="tagline">Magicroll AI · Quest 02 · Predicted, not measured</div>
          <h1>See where viewers may swipe, before you shoot.</h1>
          <p className="lead">Paste a 1-2 minute script in English, Hindi, Hinglish, Telugu or Tamil (non-English is experimental). Get a predicted attention heatmap, drop-offs with evidence, and rewrites you can test.</p>
          <button className="btn" onClick={() => document.getElementById("script-input")?.scrollIntoView({ behavior: "smooth", block: "center" })}>Predict attention <span aria-hidden>↗</span></button>
        </AsciiHero>
        <Disclaimer />
        <div className="row"><button className="btn sec" onClick={() => setScript(STRONG)}>Sample: strong</button><button className="btn sec" onClick={() => setScript(WEAK)}>Sample: weak</button>
          {(["hinglish", "hi", "te", "ta"] as const).map((k) => <button key={k} className="btn sec" onClick={() => setScript(LANG[k])}>Sample: {k}</button>)}</div>
        <textarea id="script-input" value={script} onChange={(e) => setScript(e.target.value)} aria-label="Script" />
        <label><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> I consent to sending this script to the configured AI provider (Gemini or OpenRouter, then Anthropic) for the semantic pass and rewrites.</label>
        <div className="row"><button className="btn" disabled={busy || !script.trim()} onClick={analyze}>{busy ? "Analyzing…" : "Predict attention"}</button><small>Scripts are processed in memory and never stored. {sem}</small></div>
        {a && <>
          <h2>Predicted attention · {a.totalSec.toFixed(0)}s (estimated timing)</h2>
          <div className="row"><span className="tag">{a.mode === "hybrid" ? "hybrid: semantic + rules" : "rules only"}</span><span className={`tag ${a.language.experimental ? "low" : ""}`}>{a.language.name}{a.language.codeSwitching ? " + code-switching" : ""}{a.language.experimental ? " (experimental)" : ""}</span><span className="tag">rubric v{a.rubricVersion}</span></div>
          <Scores a={a} />
          <div className="card"><Chart a={a} onPick={(s) => { const i = a.dropoffs.findIndex((d) => s >= d.start && s <= d.end); if (i >= 0) setOpen(i); }} /><Strip a={a} onPick={(s) => { const i = a.dropoffs.findIndex((d) => s >= d.start && s <= d.end); if (i >= 0) setOpen(i); }} />
            <small>Blue area = local attention at each second. Dashed line = modeled cumulative survival (fixed parameters, uncalibrated). Shaded bands are likely drop-offs; click inside one to open its evidence.</small></div>
          <h2>Likely drop-off moments</h2>
          {a.dropoffs.length === 0 && <p>No beat met the drop-off rules. That is a prediction from the rules, not proof viewers will stay.</p>}
          {a.dropoffs.map((d, i) => <DropCard key={i} d={d} open={open === i} onOpen={() => setOpen(open === i ? -1 : i)} />)}
          {a.findings.length > 0 && <div className="card"><h3>Script-level findings</h3><ul>{a.findings.map((f, i) => <li key={i}>Pattern {f.pattern}: {f.text}</li>)}</ul></div>}
          <h2>Dimension breakdown</h2><div className="card"><Dims a={a} /></div>
          <div className="card"><h3>Improve it</h3>
            <div className="row"><label>Focus <select value={focus} onChange={(e) => setFocus(e.target.value)}>{["auto", "hook", "exposition", "stakes", "pacing", "cliffhanger", "beat"].map((f) => <option key={f}>{f}</option>)}</select></label>
              {focus === "beat" && <label>Beat # <input type="number" min={0} max={a.beats.length - 1} value={beatNo} onChange={(e) => setBeatNo(+e.target.value)} style={{ width: 60 }} /></label>}
              <button className="btn" disabled={busy || !consent} onClick={() => doRewrite("ai")}>AI rewrite and re-score</button><button className="btn sec" disabled={busy} onClick={() => doRewrite("rules")}>Rule-based edit</button></div>
            <small>AI rewrite needs the consent box and a key. The rule-based edit only trims or removes existing lines and writes no new story. Beats: {a.beats.map((b) => b.i).join(", ") ? `0 to ${a.beats.length - 1}` : ""}.</small></div>
          <div className="card"><h3>What if…? <small>(deterministic edits through the same scorer)</small></h3>
            <div className="row">{OPS.map((op) => <button key={op} className="btn sec" disabled={busy} onClick={() => run(async () => setWi({ op, ...(await call<any>("/api/whatif", { script, op })) }))}>{OP_LABEL[op]}</button>)}
              <button className="btn sec" disabled={busy || !consent} onClick={() => doRewrite("ai", "stakes")}>Stronger conflict (AI)</button><button className="btn sec" disabled={busy || !consent} onClick={() => doRewrite("ai", "cliffhanger")}>Alternative cliffhanger (AI)</button></div></div>
          {wi && <><Compare a={wi.before} b={wi.after} title={`What if: ${OP_LABEL[wi.op]}`} />{wi.changes.length ? <div className="card"><ul>{wi.changes.map((c, i) => <li key={i}>{c.what} <i>{c.why}</i></li>)}</ul><div className="row"><button className="btn" onClick={() => { setScript(wi.script); setA(undefined); setWi(undefined); }}>Apply to script</button></div></div> : <p>This scenario found nothing to change in this script.</p>}</>}
          <div className="row"><button className="btn sec" onClick={save}>Save prediction (for validation)</button><small>Stores scores, survival curve and drop-off times in this browser only, not the script.</small></div>
          <small>{a.methodNote}</small>
        </>}
      </>}

      {tab === "Rewrite Studio" && <>
        <h1>Rewrite Studio</h1><Disclaimer />
        {!rw ? <p>Analyze a script first, then choose a rewrite from the Script Analyzer.</p> : <>
          <p>Mode: <b>{rw.mode === "ai" ? `AI rewrite (${rw.provider})` : "rule-based edit"}</b> · focus: <b>{rw.focus}</b> · scored by <b>{rw.after.mode}</b> for both versions. Accept or reject each change, re-score, then apply.</p>
          {rw.edits.length === 0 && <p className="err">No edits were produced for this focus.</p>}
          {rw.edits.map((e) => { const b = rw.before.beats[e.i]; return <div className="card" key={e.i}>
            <label><input type="checkbox" checked={accepted.has(e.i)} onChange={() => { const s = new Set(accepted); s.has(e.i) ? s.delete(e.i) : s.add(e.i); setAccepted(s); setEdited(undefined); }} /> <b>Beat {e.i} ({mmss(b.start)})</b>: {e.what}</label>
            <div className="two"><div><small>Original</small><p style={{ margin: 0 }}>{b.speaker ? b.speaker + ": " : ""}{b.text}</p></div><div><small>Suggested</small><p style={{ margin: 0 }}>{e.text ? (b.speaker ? b.speaker + ": " : "") + e.text : "(beat removed)"}</p></div></div><small>{e.why}</small></div>; })}
          <div className="card"><h3>Continuity check</h3>
            <p>Names preserved: <b>{rw.check.deterministic.namesKept ? "yes" : "NO, missing " + rw.check.deterministic.missingNames.join(", ")}</b> · language preserved: <b>{rw.check.deterministic.languageKept ? "yes" : "NO"}</b> · length change: <b>{rw.check.deterministic.growthPct}%</b> · new content words: <b>{rw.check.deterministic.noveltyPct}%</b></p>
            {"unavailable" in rw.check.independent ? <small>Independent model check not run: {rw.check.independent.unavailable}</small> : <p>Independent check ({rw.check.independent.by}): continuity {rw.check.independent.continuity}/100, characters {rw.check.independent.characters ? "kept" : "CHANGED"}, tone {rw.check.independent.tone ? "kept" : "CHANGED"}, rubric-gaming risk <b>{rw.check.independent.gaming}</b>. {rw.check.independent.notes}</p>}</div>
          <div className="row"><button className="btn sec" disabled={busy || !chosen.length} onClick={rescore}>Re-score selected changes</button><button className="btn" disabled={!chosen.length} onClick={accept}>Apply selected ({chosen.length})</button><button className="btn sec" onClick={() => { setRw(undefined); setTab("Script Analyzer"); }}>Reject all</button></div>
          {rw.trust === "review" && <p className="err">Do not trust the score change below. The checks suggest this rewrite changed the story, characters or tone, or could not be independently verified (new-content share {rw.check.deterministic.noveltyPct}%). A higher score from invented drama is not an improvement.</p>}
          <Compare a={rw.before} b={edited ?? rw.after} title="Before and after (modeled)" />
          {chosen.length !== rw.edits.length && !edited && <p className="note">You changed the selection. The numbers above are for all suggested edits until you press Re-score.</p>}
          <h2>Remaining weaknesses</h2>{(edited ?? rw.after).dropoffs.length ? (edited ?? rw.after).dropoffs.map((d, i) => <div className="card" key={i}><b>{mmss(d.start)}-{mmss(d.end)} · {d.attention}/100</b> · {d.reason}</div>) : <p>None flagged by the rules.</p>}
        </>}
      </>}

      {tab === "Opening A/B" && <>
        <h1>Opening A/B</h1><Disclaimer /><p className="lead">Paste two openings. Both go through the same scorer. This is a modeled comparison, not a real audience test. Short snippets have little context, so Cliffhanger and Retention are not shown.</p>
        <div className="two">{[0, 1].map((i) => <div key={i}><h3>Opening {"AB"[i]}</h3><textarea value={ab[i]} onChange={(e) => setAb((p) => (i ? [p[0], e.target.value] : [e.target.value, p[1]]))} /></div>)}</div>
        <div className="row"><button className="btn" disabled={busy} onClick={() => run(async () => setAbRes([await call<Analysis>("/api/analyze", { script: ab[0] }), await call<Analysis>("/api/analyze", { script: ab[1] })]))}>Compare</button></div>
        {abRes && <div className="card"><table><thead><tr><th></th><th>A</th><th>B</th></tr></thead><tbody>
          {(["hook", "conflict", "curiosity", "emotion", "clarity", "pace"] as const).map((k) => <tr key={k}><td style={{ textTransform: "capitalize" }}>{k === "hook" ? "Hook (first 3s)" : k}</td><td>{abRes[0].dims[k]}</td><td>{abRes[1].dims[k]}</td></tr>)}
          <tr><td>Early swipe risk (modeled, lower is better)</td><td>{abRes[0].earlySwipeRisk}%</td><td>{abRes[1].earlySwipeRisk}%</td></tr>
          <tr><td>Estimated length</td><td>{abRes[0].totalSec.toFixed(0)}s</td><td>{abRes[1].totalSec.toFixed(0)}s</td></tr></tbody></table>
          <p><b>{abRes[0].scores.hook === abRes[1].scores.hook ? "Tie on Hook Score." : `Modeled stronger opening: ${abRes[0].scores.hook > abRes[1].scores.hook ? "A" : "B"}`}</b> (by Hook Score). Compare the Conflict and Curiosity rows for the reason; Pattern A asks for early conflict followed by new information.</p></div>}
      </>}

      {tab === "Series" && <>
        <h1>Series</h1><Disclaimer /><p className="lead">Put 2 to 8 episodes in the box, separated by a line like <code>=== EPISODE ===</code>. Episodes are analysed three at a time. The semantic pass is not used here, so all episodes are scored by the same rule method.</p>
        <textarea style={{ minHeight: 280 }} value={eps} onChange={(e) => setEps(e.target.value)} aria-label="Episodes" />
        <div className="row"><button className="btn" disabled={busy} onClick={() => run(async () => setSeries(await call<any>("/api/series", { episodes: eps.split(/^={3,}.*$/m).map((s) => s.trim()).filter(Boolean) })))}>Analyze series</button><small>Samples: strong, weak, English equivalent.</small></div>
        {series && <>
          <div className="grid"><div className="stat"><div className="n">{series.report.hookConsistency}</div><div className="l"><b>Hook consistency</b><br />100 = same hook strength every episode</div></div><div className="stat"><div className="n">{series.report.cliffhangerConsistency}</div><div className="l"><b>Cliffhanger consistency</b></div></div><div className="stat"><div className="n" style={{ textTransform: "capitalize" }}>{series.report.conflictProgression}</div><div className="l"><b>Conflict progression</b><br />trend of mean Conflict across episodes</div></div></div>
          <div className="card"><table><thead><tr><th>Ep</th><th>Hook</th><th>Retention</th><th>Cliffhanger</th><th>Composite</th><th>Early swipe risk</th><th>Drop-offs</th></tr></thead><tbody>{series.report.episodes.map((e: any) => <tr key={e.ep}><td>{e.ep}</td><td>{e.hook}</td><td>{e.retention}</td><td>{e.cliffhanger}</td><td>{e.composite}</td><td>{e.earlySwipeRisk}%</td><td>{e.dropoffs}</td></tr>)}</tbody></table></div>
          <h2>Priority rewrites</h2>{series.report.priorities.map((p: any) => <div className="card" key={p.ep}><b>Episode {p.ep}</b> (weakest first){p.top ? <p style={{ margin: "4px 0 0" }}>{p.top.at}: {p.top.reason} <b>Try:</b> {p.top.fix}</p> : <p>No drop-off flagged.</p>}</div>)}
          {series.report.repeatedPatterns.length > 0 && <div className="card"><h3>Repeated patterns</h3><ul>{series.report.repeatedPatterns.map((p: any, i: number) => <li key={i}>{p.pattern} ({p.episodes} episodes)</li>)}</ul></div>}
          {series.errors.length > 0 && <p className="err">{series.errors.join(" ")}</p>}
        </>}
      </>}

      {tab === "Validate" && <>
        <h1>Validate</h1>
        <div className="note"><b>Empirical validation is pending.</b> No real audience retention data exists for these scripts, so no accuracy claim is made. This tab compares one saved prediction with a retention CSV you are authorized to use, and reports errors. It does not retrain or change the scoring: calibration is a manual step (review the errors, then change the versioned parameters in <code>lib/score.ts</code>).</div>
        <p className="lead">1) Save a prediction in the Script Analyzer. 2) Publish and wait for data. 3) Paste a CSV with a time column (seconds) and a retention column (0-100 or a 0-1 ratio). Replay (Most Replayed) data is a different thing and should not be pasted here.</p>
        <div className="row"><label>Saved prediction <select value={snapIdx} onChange={(e) => setSnapIdx(+e.target.value)}>{snaps.length ? snaps.map((s, i) => <option key={i} value={i}>{s.title} · {s.createdAt.slice(0, 16)} · rubric v{s.rubricVersion}</option>) : <option>none yet</option>}</select></label></div>
        <textarea value={csv} onChange={(e) => setCsv(e.target.value)} placeholder="time,retention&#10;0,100&#10;5,82&#10;..." aria-label="Retention CSV" style={{ minHeight: 140 }} />
        <div className="row"><button className="btn" disabled={!csv.trim()} onClick={() => doValidate(csv, false)}>Compare</button><button className="btn sec" onClick={() => { setCsv(SYNTHETIC_FIXTURE_CSV); doValidate(SYNTHETIC_FIXTURE_CSV, true); }}>Try the synthetic fixture</button></div>
        {vrep && <div className="card">{vrep.synthetic && <p className="err">Synthetic fixture: this demonstrates the workflow only. It is not real data.</p>}
          <table><tbody>{([["Points compared", vrep.r.n], ["Retention MAE (survival vs actual, points)", vrep.r.mae], ["Rank correlation (Spearman)", vrep.r.spearman], ["Drop-off precision", vrep.r.precision], ["Drop-off recall", vrep.r.recall], ["F1", vrep.r.f1], ["Mean timestamp error (s)", vrep.r.timestampErrorSec], ["Actual drops found at (s)", vrep.r.actualDrops.join(", ") || "none"]] as const).map(([k, v]) => <tr key={k}><td>{k}</td><td>{v === null ? "n/a" : String(v)}</td></tr>)}</tbody></table>
          <ul>{[...vrep.r.notes, ...vrep.warnings].map((n, i) => <li key={i}><small>{n}</small></li>)}</ul></div>}
      </>}

      {tab === "Reference Library" && <>
        <h1>Reference Library</h1>
        <div className="note">10 English scripted teen / school dramas (Dhar Mann, MSA, Paradigm Showdown) with real <b>Most Replayed</b> curves read from the YouTube player on 10 Dec 2026 (library.json); peaks were tagged by hand from the dialogue. Evidence types kept apart: <b>replay proxy</b> (the curve; replay is not exit), <b>public engagement</b> (views, from the file or the YouTube Data API), <b>human annotation</b> (peak tags). No actual audience retention and no AI-derived annotations are stored. The library is long-form (9-19 min) while target scripts are 1-2 min, so patterns apply by relative position. No Indian-language or true micro-drama references yet.</div>
        <div className="card"><h3>Add by URL or refresh metadata</h3>
          <textarea style={{ minHeight: 70 }} value={urlText} onChange={(e) => setUrlText(e.target.value)} placeholder="Paste YouTube links or video IDs, one per line" aria-label="YouTube links" />
          <div className="row"><button className="btn" disabled={busy || !urlText.trim()} onClick={() => yt(urlText.split(/[\s,]+/).filter(Boolean), "add")}>Add by URL</button>
            <button className="btn sec" disabled={busy} onClick={() => yt([...REFS.map((r) => r.videoId), ...userRefs.map((r) => r.id)], "refresh")}>Refresh metadata for all</button></div>
          <small>Official YouTube Data API, public video-level fields only (title, channel, length, views, comment count, language). No comments, no commenter data. Added references are saved in this browser and have <b>no pattern annotations</b>, so they are never cited as evidence until someone records peaks and sags for them.{ytNote ? " " + ytNote : ""}</small></div>
        <table><thead><tr><th>ID</th><th>Video</th><th>Views</th><th>Length</th><th>Peaks</th><th>Highest peak</th></tr></thead><tbody>
          {REFS.map((r) => { const f = fresh[r.videoId], top = [...r.peaks].sort((x, y) => y.h - x.h)[0]; return <tr key={r.id}><td>{r.id}</td><td><a href={watchUrl(r.id)} target="_blank" rel="noreferrer">{f?.title ?? r.title}</a><br /><small>{f?.channel ?? r.channel}{f ? " · refreshed " + f.retrievedAt.slice(0, 10) : " · from file, 10 Dec 2026"}</small></td><td>{(f ? f.views : r.views).toLocaleString()}</td><td>{f?.duration ?? r.length}</td><td>{r.peaks.length}</td><td><a href={watchUrl(r.id, top.tSec)} target="_blank" rel="noreferrer">{top.pos}% (~{Math.floor(top.tSec / 60)}:{String(top.tSec % 60).padStart(2, "0")})</a> {top.tag.replace(/_/g, " ")}</td></tr>; })}</tbody></table>
        {userRefs.length > 0 && <><h2>Added references (metadata only)</h2><table><thead><tr><th>Video</th><th>Views</th><th>Comments</th><th>Length</th><th>Language</th><th></th></tr></thead><tbody>
          {userRefs.map((m) => <tr key={m.id}><td><a href={"https://www.youtube.com/watch?v=" + m.id} target="_blank" rel="noreferrer">{m.title}</a><br /><small>{m.channel} · retrieved {m.retrievedAt.slice(0, 10)}</small>{m.shortForm && <><br /><small className="down">Under 60 s: Most Replayed is not shown on Shorts.</small></>}</td><td>{m.views.toLocaleString()}</td><td>{m.comments === null ? "off" : m.comments.toLocaleString()}</td><td>{m.duration}</td><td>{m.language ?? "not set"}</td><td><button className="btn sec" onClick={() => saveRefs(userRefs.filter((x) => x.id !== m.id), fresh)}>Remove</button></td></tr>)}</tbody></table></>}
      </>}

      {tab === "Pattern Explorer" && <>
        <h1>Pattern Explorer</h1><div className="note">Every count is computed by code from library.json: {REFS.length} videos, {PEAKS.length} tagged peaks. Small, observational and mostly three channels, so these describe the library and do not show cause. Replay is not exit, and values near the floor mean "no replay above baseline", not zero attention.</div>
        <div className="card"><h3>Expected replay by position in the episode</h3><p><small>Average replay per decile of runtime (each video normalised to its own peak, opening spike removed). Lowest at 20-40%, highest in the last 20%.</small></p><div className="row">{decileBaseline().map((v, i) => <span className="tag" key={i}>{i * 10}-{i * 10 + 10}%: {v}</span>)}</div></div>
        {patternCounts().map((x) => <div className="card" key={x.id}><h3>{x.id}: {x.name}</h3><p><b>Rule:</b> {x.rule}</p><p><span className="tag">{x.count} of {x.total} library videos</span><span className={"tag " + (x.label.startsWith("weak") ? "low" : "")}>{x.label}</span></p><p><small>{x.videos.map((v) => <a key={v} href={watchUrl(v)} target="_blank" rel="noreferrer" style={{ marginRight: 8 }}>{v}</a>)}</small></p></div>)}
        <div className="card"><h3>Peak types by average replay height</h3><table><thead><tr><th>Tag</th><th>Peaks</th><th>Videos</th><th>Avg height</th></tr></thead><tbody>{tagStats().map((x) => <tr key={x.tag}><td>{x.tag.replace(/_/g, " ")}</td><td>{x.peaks}</td><td>{x.videos}</td><td>{x.avgHeight}{x.peaks === 1 ? " (single peak, not a rule)" : ""}</td></tr>)}</tbody></table></div>
      </>}

      {tab === "Market Intelligence" && <>
        <h1>Market Intelligence</h1>
        <div className="note"><b>Research leads, not verified prospects.</b> Named leads come from press coverage summarised in the ICP file. Search results are scored by a simple keyword checklist and need a human check. Unknown facts are never assumed. Contacts are fetched on demand from Hunter (one credit each), shown here only, not stored, and <b>nothing is sent to anyone</b>. {GUARDRAILS}</div>
        <h2>Who to reach, and why</h2>
        <div className="card"><table><thead><tr><th>Segment</th><th>Priority</th><th>Why they care</th><th>Roles to target</th><th>Outreach angle</th></tr></thead><tbody>{SEGMENTS.map((g) => <tr key={g.segment}><td><b>{g.segment}</b></td><td>{g.priority}</td><td>{g.why}</td><td>{g.roles}</td><td>{g.angle}</td></tr>)}</tbody></table>
          <p><b>Triggers to look for:</b> {TRIGGERS.join("; ")}.</p></div>
        <h2>Research leads from the ICP</h2>
        {SEEDS.map((l) => { const f = scoreFit(l.fit), d = domains[l.name] ?? "", ppl = contacts[d]; return <div className="card" key={l.name}>
          <h3>{l.name} <span className="tag">{l.kind}</span><span className="tag medium">checklist fit {f.score}/100</span></h3>
          <p style={{ margin: "2px 0" }}><small>Reported: {l.reported}</small></p>
          <p style={{ margin: "2px 0" }}><small>{f.reasons.join(" · ") || "No confirmed fit facts."} <b>Unknown:</b> {f.unknown.join(", ") || "none"}.</small></p>
          <div className="row"><button className="btn sec" disabled={busy} onClick={() => gtmSearch(l.name + " official website", (c) => setFound((x) => ({ ...x, [l.name]: c.slice(0, 4) })))}>Find website</button>
            <input value={d} placeholder="domain, e.g. example.com" onChange={(e) => setDomains((x) => ({ ...x, [l.name]: e.target.value.trim().toLowerCase() }))} style={{ font: "inherit", padding: 5, border: "1px solid var(--ring)", borderRadius: 4 }} aria-label={"Domain for " + l.name} />
            <button className="btn" disabled={busy || !d} onClick={() => findPeople(d)}>Find contacts</button></div>
          {found[l.name] && <div className="row">{found[l.name].map((c) => <button key={c.url} className="btn sec" title={c.url} onClick={() => setDomains((x) => ({ ...x, [l.name]: c.host }))}>{c.host}</button>)}<small>Pick the right site; verify it before use.</small></div>}
          {ppl && (ppl.length ? <table><tbody>{ppl.map((p) => <tr key={p.email}><td>{p.name}</td><td>{p.position}</td><td>{p.email}</td><td>{p.confidence}% match</td></tr>)}</tbody></table> : <p><small>No matching senior-role contacts found at {d}.</small></p>)}
        </div>; })}
        <h2>Discover more</h2>
        <div className="row"><input value={query} onChange={(e) => setQuery(e.target.value)} style={{ font: "inherit", padding: 6, border: "1px solid var(--ring)", borderRadius: 4, minWidth: 280 }} aria-label="Search" />
          <button className="btn" disabled={busy || query.trim().length < 3} onClick={() => gtmSearch(query, setDisc)}>Search the web</button></div>
        <div className="row">{["vertical drama studio writers room hiring", "microdrama studio Los Angeles series slate", "vertical series production company New York"].map((q) => <button key={q} className="btn sec" onClick={() => { setQuery(q); gtmSearch(q, setDisc); }}>{q}</button>)}</div>
        {disc && (disc.length ? disc.map((c) => <div className="card" key={c.url}><h3><a href={c.url} target="_blank" rel="noreferrer">{c.name}</a> <span className="tag">{c.kind}</span><span className="tag medium">heuristic fit {c.score}/100</span></h3>
          <p style={{ margin: "2px 0" }}><small>{c.snippet}</small></p><p style={{ margin: "2px 0" }}><small>{c.reasons.join(" · ") || "No fit signals found in the snippet."} <b>Unknown:</b> {c.unknown.join(", ")}.</small></p>
          {c.kind === "company?" && <div className="row"><input value={domains[c.host] ?? c.host} onChange={(e) => setDomains((x) => ({ ...x, [c.host]: e.target.value.trim().toLowerCase() }))} style={{ font: "inherit", padding: 5, border: "1px solid var(--ring)", borderRadius: 4 }} aria-label={"Domain for " + c.host} /><button className="btn" disabled={busy} onClick={() => findPeople(domains[c.host] ?? c.host)}>Find contacts</button></div>}
          {contacts[domains[c.host] ?? c.host] && (contacts[domains[c.host] ?? c.host].length ? <table><tbody>{contacts[domains[c.host] ?? c.host].map((p) => <tr key={p.email}><td>{p.name}</td><td>{p.position}</td><td>{p.email}</td><td>{p.confidence}% match</td></tr>)}</tbody></table> : <p><small>No matching senior-role contacts found.</small></p>)}
        </div>) : <p>No results.</p>)}
      </>}

      {tab === "Integrations" && <>
        <h1>Integrations</h1><p className="lead">Core scoring needs none of these. Status comes from a minimal live request where one is implemented.</p>
        {!health ? <p>Checking…</p> : <table><thead><tr><th>Integration</th><th>Status</th><th>Detail</th></tr></thead><tbody>{health.map((h) => <tr key={h.name}><td>{h.name}</td><td>{h.status}</td><td>{h.detail}</td></tr>)}</tbody></table>}
        <div className="note">Not built: Video Intelligence (FFmpeg, PySceneDetect, OpenCV, MediaPipe), YouTube Analytics OAuth, and persistent project history. YouTube Data API (metadata refresh and add-by-URL), LangSearch and Hunter (Market Intelligence) are wired. See the README.</div>
      </>}
    </main>
  </>;
}
