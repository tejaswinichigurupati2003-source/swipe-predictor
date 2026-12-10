"use client";
import { useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { Analysis, DropOff } from "../lib/score.ts";
import type { RewriteResult } from "../lib/rewrite.ts";
import { DISCLAIMER } from "../lib/score.ts";
import { EVIDENCE, PATTERNS, REFS, watchUrl } from "../lib/library.ts";
import { STRONG, WEAK } from "../lib/samples.ts";

const TABS = ["Script Analyzer", "Rewrite Studio", "Opening A/B", "Reference Library", "Pattern Explorer", "Integrations"] as const;
type Tab = (typeof TABS)[number];
const ICONS: Record<string, string> = { "Script Analyzer": "📝", "Rewrite Studio": "✏️", "Opening A/B": "🎬", "Reference Library": "📼", "Pattern Explorer": "🧭", Integrations: "🔌" };
const col = (v: number) => `hsl(${15 + (v / 100) * 155} 62% ${52 - Math.abs(v - 50) * 0.1}%)`; // low = warm, high = teal
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

async function call<T>(url: string, body?: unknown): Promise<T> {
  const r = await fetch(url, body ? { method: "POST", body: JSON.stringify(body) } : undefined).catch(() => { throw new Error("Cannot reach the server. Is `npm run dev` (or `npm start`) still running, and are you on its URL?"); });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Request failed");
  return j;
}

function Disclaimer() { return <div className="note"><b>Predicted, not measured.</b> {DISCLAIMER}</div>; }

function Strip({ a, onPick }: { a: Analysis; onPick?: (s: number) => void }) {
  return <div className="strip" role="img" aria-label="Predicted attention per second, warm is low, teal is high">
    {a.heat.map((v, s) => <i key={s} style={{ background: col(v) }} title={`${mmss(s)} predicted ${v}/100 (estimated timing)`} onClick={() => onPick?.(s)} />)}
  </div>;
}

function Chart({ a }: { a: Analysis }) {
  const data = a.heat.map((v, s) => ({ s, v }));
  return <div style={{ height: 200 }}><ResponsiveContainer>
    <AreaChart data={data}><CartesianGrid stroke="#e4e1d9" vertical={false} />
      <XAxis dataKey="s" tickFormatter={mmss} /><YAxis domain={[0, 100]} width={30} />
      <Tooltip formatter={(v) => [`${v}/100 (predicted)`, "Attention"]} labelFormatter={(s) => `${mmss(Number(s))} (estimated time)`} />
      {a.dropoffs.map((d, i) => <ReferenceArea key={i} x1={Math.floor(d.start)} x2={Math.ceil(d.end)} fill="#b4440c" fillOpacity={0.15} />)}
      <Area dataKey="v" stroke="#0f5d57" fill="#0f5d57" fillOpacity={0.2} isAnimationActive />
    </AreaChart></ResponsiveContainer></div>;
}

function Scores({ a, b }: { a: Analysis; b?: Analysis }) {
  const items: [string, keyof Analysis["scores"], string][] = [["Retention Score", "retention", "Mean predicted attention across the episode"], ["Hook Score", "hook", "First 3 seconds"], ["Cliffhanger Score", "cliffhanger", "Last 5 seconds"], ["Unlock index", "unlock", "Uncalibrated index, not a purchase probability"]];
  return <div className="grid">{items.map(([l, k, h]) => {
    const d = b ? b.scores[k] - a.scores[k] : 0;
    return <div className="stat" key={k}><div className="n">{b ? b.scores[k] : a.scores[k]}{b && <small className={d >= 0 ? "up" : "down"}> {d >= 0 ? "+" : ""}{d}</small>}</div><div className="l"><b>{l}</b><br />{h}</div></div>;
  })}</div>;
}

function Dims({ a, b }: { a: Analysis; b?: Analysis }) {
  return <table><thead><tr><th>Dimension</th><th>{b ? "Original" : "Score"}</th>{b && <><th>Revised</th><th>Change</th></>}</tr></thead><tbody>
    {(Object.keys(a.dims) as (keyof Analysis["dims"])[]).map((k) => <tr key={k}><td style={{ textTransform: "capitalize" }}>{k}</td>
      <td><div className="bar"><i style={{ width: a.dims[k] + "%" }} /></div>{a.dims[k]}</td>
      {b && <><td>{b.dims[k]}</td><td className={b.dims[k] >= a.dims[k] ? "up" : "down"}>{b.dims[k] - a.dims[k] > 0 ? "+" : ""}{b.dims[k] - a.dims[k]}</td></>}</tr>)}
  </tbody></table>;
}

function DropCard({ d, open, onOpen }: { d: DropOff; open: boolean; onOpen: () => void }) {
  return <div className="card dropoff" onClick={onOpen}>
    <h3>{mmss(d.start)}-{mmss(d.end)} · predicted {d.attention}/100 · Pattern {d.pattern}: {d.patternName}</h3>
    <div><span className={`tag ${d.confidence}`}>evidence confidence: {d.confidence}</span>{d.weakDims.map((w) => <span className="tag" key={w}>weak {w}</span>)}{d.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</div>
    <p style={{ margin: "8px 0" }}><i>“{d.excerpt}”</i></p>
    <p style={{ margin: 0 }}>{d.reason}</p>
    <p style={{ margin: "6px 0 0" }}><b>Try:</b> {d.fix}</p>
    {open && <div style={{ marginTop: 10, borderTop: "1px solid var(--line)", paddingTop: 8 }}>
      <b>Evidence drawer</b>
      <table><tbody>{d.refs.map((r, i) => <tr key={i}><td><a href={r.url} target="_blank" rel="noreferrer">{r.id}: {r.title}</a></td><td>{r.tag} ({r.status})</td><td>{r.note}<br /><small>{r.positionNote}</small></td></tr>)}</tbody></table>
      <small>Replay peaks show what viewers rewatch, not where they leave. Sags are inferred, not measured drop-off. Library is a 5-graph draft read by hand, in 9-19 minute videos versus a 1-2 minute script (relative position proxy).</small>
    </div>}
  </div>;
}

export default function Page() {
  const [tab, setTab] = useState<Tab>("Script Analyzer");
  const [script, setScript] = useState(WEAK);
  const [a, setA] = useState<Analysis>();
  const [rw, setRw] = useState<RewriteResult>();
  const [edit, setEdit] = useState("");
  const [edited, setEdited] = useState<Analysis>();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [clock, setClock] = useState(["", ""]); // set after mount to avoid a server/client mismatch
  useEffect(() => { const f = () => { const d = new Date(); setClock([d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" }), d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })]); }; f(); const t = setInterval(f, 30000); return () => clearInterval(t); }, []);
  const [open, setOpen] = useState<number>(-1);
  const [consent, setConsent] = useState(false);
  const [ab, setAb] = useState<[string, string]>(["DANA: Liar! You told everyone my secret!\nMAYA: I never said a word. Check your phone.", "Hi everyone, welcome back. Today is the first day of school and I want to tell you about my morning.\nMAYA: It was a normal morning."]);
  const [abRes, setAbRes] = useState<[Analysis, Analysis]>();
  const [health, setHealth] = useState<{ name: string; status: string; detail: string }[]>();

  const run = async <T,>(f: () => Promise<T>) => { setBusy(true); setErr(""); try { return await f(); } catch (e) { setErr((e as Error).message); } finally { setBusy(false); } };
  const analyze = () => run(async () => { setA(await call<Analysis>("/api/analyze", { script })); setRw(undefined); setEdited(undefined); setOpen(-1); });
  const doRewrite = (mode: "ai" | "rules") => run(async () => { const r = await call<RewriteResult>("/api/rewrite", { script, mode, consent }); setRw(r); setEdit(r.script); setEdited(undefined); setTab("Rewrite Studio"); });
  const rescore = () => run(async () => setEdited(await call<Analysis>("/api/analyze", { script: edit })));
  const accept = () => { setScript(edit); setA(edited ?? rw?.after); setRw(undefined); setEdited(undefined); setTab("Script Analyzer"); };
  const loadTab = (t: Tab) => { setTab(t); setErr(""); if (t === "Integrations" && !health) call<typeof health>("/api/health").then(setHealth).catch((e) => setErr(e.message)); };

  return <>
    <div className="bar"><div><span className="logo">☼</span><span>Swipe Predictor</span></div><div><span>{clock[0]}</span><span>{clock[1]}</span></div></div>
    <nav className="dock" aria-label="Sections">{TABS.map((t) => <button key={t} className={t === tab ? "on" : ""} onClick={() => loadTab(t)}><i aria-hidden>{ICONS[t]}</i>{t}</button>)}</nav>
    <main>
      {err && <p className="err">{err}</p>}

      {tab === "Script Analyzer" && <>
        <h1>See where viewers may swipe, before you shoot.</h1>
        <p className="lead">Paste a 1-2 minute micro-drama script. Get a predicted second-by-second attention heatmap, the likely drop-off moments with reasons, and fixes. Built for Magicroll AI, Quest 02.</p>
        <Disclaimer />
        <div className="row"><button className="btn sec" onClick={() => setScript(STRONG)}>Load sample: strong</button><button className="btn sec" onClick={() => setScript(WEAK)}>Load sample: weak</button><small>Samples are original test scripts. Format: <code>NAME: line</code>, action lines, <code>(beat)</code> for pauses.</small></div>
        <textarea value={script} onChange={(e) => setScript(e.target.value)} aria-label="Script" />
        <div className="row"><button className="btn" disabled={busy || !script.trim()} onClick={analyze}>{busy ? "Analyzing…" : "Predict attention"}</button><small>Scripts are scored in memory and not stored.</small></div>
        {a && <>
          <h2>Predicted attention · {a.totalSec.toFixed(0)}s (estimated timing: dialogue at 2.5 words/sec)</h2>
          <Scores a={a} />
          <div className="card"><Chart a={a} /><Strip a={a} onPick={(s) => { const i = a.dropoffs.findIndex((d) => s >= d.start && s <= d.end); if (i >= 0) setOpen(i); }} /><small>Warm = predicted low attention, teal = predicted high. Shaded bands are likely drop-off intervals; click a cell inside one to open its evidence.</small></div>
          <h2>Likely drop-off moments</h2>
          {a.dropoffs.length === 0 && <p>No beat met the drop-off rules. That is a prediction from the rules, not proof viewers will stay.</p>}
          {a.dropoffs.map((d, i) => <DropCard key={i} d={d} open={open === i} onOpen={() => setOpen(open === i ? -1 : i)} />)}
          {a.findings.length > 0 && <div className="card"><h3>Script-level pattern findings</h3><ul>{a.findings.map((f, i) => <li key={i}>Pattern {f.pattern}: {f.text}</li>)}</ul></div>}
          <h2>Dimension breakdown</h2><div className="card"><Dims a={a} /></div>
          <div className="card"><h3>Fix it</h3>
            <label><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> I consent to sending this script to the configured AI provider (Gemini, Anthropic or OpenRouter) for a rewrite.</label>
            <div className="row"><button className="btn" disabled={busy || !consent} onClick={() => doRewrite("ai")}>AI rewrite and re-score</button><button className="btn sec" disabled={busy} onClick={() => doRewrite("rules")}>Rule-based edit and re-score</button></div>
            <small>The rule-based edit only trims, drops repeated beats and moves existing lines. It writes no new story.</small></div>
          <small>{a.methodNote}</small>
        </>}
      </>}

      {tab === "Rewrite Studio" && <>
        <h1>Rewrite Studio</h1><Disclaimer />
        {!rw ? <p>Analyze a script first, then choose a rewrite from the Script Analyzer.</p> : <>
          <p>Mode: <b>{rw.mode === "ai" ? `AI rewrite (${rw.provider})` : "rule-based edit"}</b>. Both versions use the same scorer. Review, edit, re-score, then accept or reject.</p>
          <div className="two"><div><h3>Original</h3><textarea readOnly value={script} /></div><div><h3>Suggested (editable)</h3><textarea value={edit} onChange={(e) => { setEdit(e.target.value); setEdited(undefined); }} /></div></div>
          <div className="row"><button className="btn sec" disabled={busy} onClick={rescore}>Re-score my edits</button><button className="btn" onClick={accept}>Accept this version</button><button className="btn sec" onClick={() => { setRw(undefined); setTab("Script Analyzer"); }}>Reject</button></div>
          {(() => { const b = edited ?? rw.after; return <>
            <h2>Before and after (predicted)</h2><Scores a={rw.before} b={b} />
            <div className="two"><div className="card"><h3>Original</h3><Strip a={rw.before} /><small>{rw.before.totalSec.toFixed(0)}s</small></div><div className="card"><h3>Revised</h3><Strip a={b} /><small>{b.totalSec.toFixed(0)}s ({(b.totalSec - rw.before.totalSec).toFixed(0)}s change, estimated)</small></div></div>
            <div className="card"><Dims a={rw.before} b={b} /></div>
            <h2>What changed</h2><div className="card">{rw.changes.length ? <ul>{rw.changes.map((c, i) => <li key={i}><b>{c.beats}</b>: {c.what} <i>{c.why}</i></li>)}</ul> : <p>No edits were made.</p>}</div>
            <h2>Remaining weaknesses</h2>{b.dropoffs.length ? b.dropoffs.map((d, i) => <div className="card" key={i}><b>{mmss(d.start)}-{mmss(d.end)} · {d.attention}/100</b> · {d.reason}</div>) : <p>None flagged by the rules.</p>}
          </>; })()}
        </>}
      </>}

      {tab === "Opening A/B" && <>
        <h1>Opening A/B</h1><Disclaimer /><p className="lead">Paste two openings (a few lines each). Both go through the same scorer. This is an AI-style prediction, not a real audience test. Short snippets have little context, so Cliffhanger and Retention are not shown here.</p>
        <div className="two">{[0, 1].map((i) => <div key={i}><h3>Opening {"AB"[i]}</h3><textarea value={ab[i]} onChange={(e) => setAb((p) => (i ? [p[0], e.target.value] : [e.target.value, p[1]]))} /></div>)}</div>
        <div className="row"><button className="btn" disabled={busy} onClick={() => run(async () => setAbRes([await call<Analysis>("/api/analyze", { script: ab[0] }), await call<Analysis>("/api/analyze", { script: ab[1] })]))}>Compare</button></div>
        {abRes && <div className="card"><table><thead><tr><th></th><th>A</th><th>B</th></tr></thead><tbody>
          {(["hook", "conflict", "curiosity", "emotion", "clarity", "pace"] as const).map((k) => <tr key={k}><td style={{ textTransform: "capitalize" }}>{k === "hook" ? "Hook (first 3s)" : k}</td><td>{abRes[0].dims[k]}</td><td>{abRes[1].dims[k]}</td></tr>)}
          <tr><td>Estimated length</td><td>{abRes[0].totalSec.toFixed(0)}s</td><td>{abRes[1].totalSec.toFixed(0)}s</td></tr></tbody></table>
          <p><b>{abRes[0].scores.hook === abRes[1].scores.hook ? "Tie on Hook Score." : `Predicted stronger opening: ${abRes[0].scores.hook > abRes[1].scores.hook ? "A" : "B"}`}</b> (by Hook Score, the first 3 seconds). Reasons: compare the Conflict and Curiosity rows above; Pattern A asks for early conflict followed by new information.</p></div>}
      </>}

      {tab === "Reference Library" && <>
        <h1>Reference Library</h1>
        <div className="note">Draft v0.1 from the supplied file: 9 English-language scripted school dramas (target 10-12). Only L1-L5 have a confirmed Most Replayed graph; only L4 and L5 are fully tagged. Views and comments read from YouTube on 10 Dec 2026. Adding videos is a data edit in <code>lib/library.ts</code> (no in-app form yet).</div>
        <table><thead><tr><th>ID</th><th>Video</th><th>Views</th><th>Comments</th><th>Length</th><th>Graph</th><th>Tagged</th></tr></thead><tbody>
          {REFS.map((r) => <tr key={r.id}><td>{r.id}</td><td><a href={watchUrl(r.id)} target="_blank" rel="noreferrer">{r.title}</a><br /><small>{r.channel}</small></td><td>{r.views}</td><td>{r.comments}</td><td>{r.length}</td><td>{r.graphChecked ? "checked" : "not checked"}</td><td>{r.tagged}</td></tr>)}</tbody></table>
      </>}

      {tab === "Pattern Explorer" && <>
        <h1>Pattern Explorer</h1><div className="note">Pattern frequencies are not shown: the file says counts must be recomputed by code once the library has 10-12 tagged videos. Each pattern lists the references that currently support it and whether the reading is observed or still a hypothesis.</div>
        {PATTERNS.map((p) => <div className="card" key={p.id}><h3>Pattern {p.id}: {p.name}</h3><p><b>Rule:</b> {p.rule}</p><p><b>Score effect:</b> {p.effect}</p>
          <table><tbody>{EVIDENCE.filter((e) => e.pattern === p.id).map((e, i) => <tr key={i}><td><a href={watchUrl(e.ref)} target="_blank" rel="noreferrer">{e.ref}</a></td><td>{e.tag} ({e.kind})</td><td>{e.status}</td><td>{e.note}</td></tr>)}</tbody></table></div>)}
      </>}

      {tab === "Integrations" && <>
        <h1>Integrations</h1><p className="lead">Core scoring needs none of these. Status comes from a minimal live request where one is implemented.</p>
        {!health ? <p>Checking…</p> : <table><thead><tr><th>Integration</th><th>Status</th><th>Detail</th></tr></thead><tbody>{health.map((h) => <tr key={h.name}><td>{h.name}</td><td>{h.status}</td><td>{h.detail}</td></tr>)}</tbody></table>}
        <div className="note">Not built in this version: Video Intelligence (FFmpeg, PySceneDetect, OpenCV, MediaPipe), YouTube Analytics OAuth/CSV import, automated YouTube ingestion, and Market Intelligence. See the README.</div>
      </>}
    </main>
  </>;
}
