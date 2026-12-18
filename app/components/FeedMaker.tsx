"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowUpRight, CheckCircle2, CircleAlert, ExternalLink, Newspaper, RefreshCw, Send, Sparkles, X } from "lucide-react";
import "./feed-maker.css";

type Story = { id: string; title: string; url: string; source: string; description: string; publishedAt?: string; score?: number; topic: string };
type Props = { open: boolean; onClose: () => void; signedIn: boolean; onRequireAuth: () => void; onPublished: () => void };

export default function FeedMaker({ open, onClose, signedIn, onRequireAuth, onPublished }: Props) {
  const [stories, setStories] = useState<Story[]>([]);
  const [selected, setSelected] = useState<Story | null>(null);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("All");
  const [notice, setNotice] = useState("");
  const categories = ["All", "Technology", "Open source"];
  const visible = useMemo(() => stories.filter(s => filter === "All" || s.topic === filter), [stories, filter]);

  async function load() {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/feed-maker/sources", { cache: "no-store" });
      const raw = await response.text();
      let data: { error?: string; message?: string; stories?: Story[]; sources?: { hackerNews?: boolean; github?: boolean } };
      try { data = JSON.parse(raw); } catch { throw new Error(`The source service returned an invalid response (HTTP ${response.status}). Please retry.`); }
      if (!response.ok) throw new Error(data.error || data.message || `Public sources could not load (HTTP ${response.status}).`);
      const nextStories = Array.isArray(data.stories) ? data.stories : [];
      if (nextStories.length === 0) {
        const available = [data.sources?.hackerNews && "Hacker News", data.sources?.github && "GitHub"].filter(Boolean);
        throw new Error(available.length ? `Connected to ${available.join(" and ")}, but no stories were returned. Please refresh.` : data.message || "Hacker News and GitHub are temporarily unavailable. Please retry.");
      }
      setStories(nextStories);
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to load sources."); }
    finally { setLoading(false); }
  }

  useEffect(() => { if (open && stories.length === 0) void load(); }, [open]);

  function createDraft(story: Story) {
    setSelected(story);
    const context = story.description?.trim() || "Explore this update and its wider impact.";
    setDraft(`🔎 ${story.title}

What's interesting:
${context}

Why it matters:
This is worth exploring for anyone interested in ${story.topic.toLowerCase()}. Read the original source, check the details, and share what you think.

Source: ${story.url}

#SOCIALX #${story.topic.replace(/[^a-z0-9]/gi, "")}`);
    setNotice("Draft created from the source metadata. Review it and add your own insight before publishing.");
  }

  async function publish() {
    if (!signedIn) { onRequireAuth(); return; }
    if (!draft.trim() || !selected) return;
    setPublishing(true); setError("");
    try {
      const response = await fetch("/api/posts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ content: draft.trim() }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to publish.");
      setNotice("Published to your SOCIALX feed.");
      setDraft(""); setSelected(null); onPublished();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to publish."); }
    finally { setPublishing(false); }
  }

  if (!open) return null;
  return <div className="fm-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className="fm-shell" role="dialog" aria-modal="true" aria-label="SOCIALX Feed Maker">
      <header className="fm-header"><div className="fm-brand"><span><Newspaper size={19}/></span><div><small>SOCIALX STUDIO</small><h2>Feed Maker</h2></div></div><button className="fm-close" onClick={onClose} aria-label="Close"><X/></button></header>
      <div className="fm-intro"><div><span className="fm-kicker">FROM OPEN WEB TO YOUR FEED</span><h3>Turn discoveries into<br/><em>conversations.</em></h3><p>Find public stories and open-source projects, then shape them into posts with transparent source links.</p></div><div className="fm-orbit"><Sparkles size={27}/></div></div>
      <div className="fm-workspace">
        <section className="fm-discover"><div className="fm-section-head"><div><small>LIVE PUBLIC SOURCES</small><h3>Discover something</h3></div><button onClick={load} disabled={loading} aria-label="Refresh sources"><RefreshCw size={16}/></button></div>
          <div className="fm-filters">{categories.map(c=><button key={c} className={filter===c?"active":""} onClick={()=>setFilter(c)}>{c}</button>)}</div>
          {loading?<div className="fm-state">Finding public discoveries…</div>:error?<div className="fm-state fm-error"><CircleAlert size={17}/>{error}<button onClick={load}>Retry</button></div>:visible.length===0?<div className="fm-state">No sources available right now. Try refreshing.</div>:<div className="fm-story-list">{visible.map(s=><button key={s.id} className={"fm-story "+(selected?.id===s.id?"chosen":"")} onClick={()=>createDraft(s)}><span className="fm-source">{s.source} · {s.topic}</span><strong>{s.title}</strong><span className="fm-description">{s.description}</span><span className="fm-story-foot">{s.score!==undefined?(s.source==="GitHub"?s.score.toLocaleString()+" stars":s.score+" points"):"Public source"}<ArrowUpRight size={14}/></span></button>)}</div>}
        </section>
        <section className="fm-editor"><div className="fm-section-head"><div><small>EDITORIAL WORKSPACE</small><h3>Shape your post</h3></div><span className="fm-draft-pill">DRAFT</span></div>
          {selected?<><div className="fm-selected"><span>SELECTED SOURCE</span><strong>{selected.title}</strong><a href={selected.url} target="_blank" rel="noreferrer">{selected.source} · Open original <ExternalLink size={12}/></a></div><label className="fm-label" htmlFor="fm-draft">Your post</label><textarea id="fm-draft" value={draft} onChange={e=>setDraft(e.target.value)} maxLength={5000} placeholder="Add your perspective…"/><div className="fm-editor-foot"><span>{draft.length}/5000 characters</span><span>Source link included</span></div><div className="fm-guidance"><CheckCircle2 size={15}/> Verify the original source and add your own perspective before publishing.</div><button className="fm-publish" onClick={publish} disabled={publishing||!draft.trim()}>{publishing?"Publishing…":"Publish to SOCIALX"} <Send size={16}/></button></>:<div className="fm-empty"><div><Newspaper size={24}/></div><strong>Your story starts with a discovery</strong><p>Select a public source on the left. We'll prepare an editable post draft with its original link attached.</p></div>}
          {notice&&<p className="fm-notice">{notice}</p>}{error&&selected&&<p className="fm-error fm-inline-error">{error}</p>}
        </section>
      </div>
      <footer className="fm-footer"><span><CheckCircle2 size={14}/> Public sources · Attribution included · Human-approved publishing</span><span>Sources: Hacker News & GitHub</span></footer>
    </section>
  </div>;
}
