"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, CalendarDays, Clapperboard, Gamepad2, Newspaper, RefreshCw, ShieldAlert, X } from "lucide-react";
import "./marvel-news.css";

type Category = "All" | "Movies & TV" | "Comics" | "Games";
type Story = { id: string; title: string; url: string; source: string; publishedAt: string | null; category: Exclude<Category,"All">; description: string };
const tabs: Category[] = ["All","Movies & TV","Comics","Games"];

export default function MarvelNews({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [category,setCategory] = useState<Category>("All");
  const [stories,setStories] = useState<Story[]>([]);
  const [loading,setLoading] = useState(false);
  const [error,setError] = useState("");
  const [updatedAt,setUpdatedAt] = useState("");
  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/marvel-news?category="+encodeURIComponent(category),{cache:"no-store"});
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Marvel headlines could not load. Please retry.");
      setStories(Array.isArray(data.stories) ? data.stories : []);
      setUpdatedAt(data.updatedAt || "");
      if (data.partial) setError("Some news categories are temporarily unavailable. Showing the sources that responded.");
    } catch (e) { setStories([]); setError(e instanceof Error ? e.message : "Unable to load Marvel news."); }
    finally { setLoading(false); }
  },[category]);
  useEffect(() => { if(open) void load(); },[open,load]);
  if (!open) return null;
  return <div className="marvel-news-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)onClose();}}>
    <section className="marvel-news-shell" role="dialog" aria-modal="true" aria-label="Marvel News">
      <header className="marvel-news-header">
        <button className="marvel-news-back" onClick={onClose}><ArrowLeft size={17}/> Back to SOCIALX</button>
        <button className="marvel-news-close" onClick={onClose} aria-label="Close Marvel News"><X size={19}/></button>
      </header>
      <div className="marvel-news-hero">
        <div className="marvel-news-mark"><Clapperboard size={24}/></div>
        <span className="marvel-news-eyebrow">THE MARVEL DESK · SOCIALX</span>
        <h1>MARVEL <em>NEWS.</em></h1>
        <p>One place for the latest publicly reported updates across the Marvel universe.</p>
        <div className="marvel-news-live"><i/> PUBLIC HEADLINES <span>·</span> SOURCE-LINKED</div>
      </div>
      <div className="marvel-news-toolbar">
        <div className="marvel-news-tabs">{tabs.map(tab=><button key={tab} className={category===tab?"selected":""} onClick={()=>setCategory(tab)}>{tab}</button>)}</div>
        <button className="marvel-news-refresh" onClick={load} disabled={loading} aria-label="Refresh headlines"><RefreshCw size={16}/></button>
      </div>
      {error&&<div className="marvel-news-message"><ShieldAlert size={15}/>{error}</div>}
      {loading?<div className="marvel-news-loading"><span className="marvel-news-spinner"/>Scanning public headlines…</div>:stories.length===0?<div className="marvel-news-empty"><Newspaper size={28}/><strong>No headlines available right now</strong><span>Try refreshing in a moment.</span><button onClick={load}>Try again</button></div>:<div className="marvel-news-grid">{stories.map((story,index)=><article className="marvel-news-card" key={story.id}>
        <div className="marvel-news-card-top"><span className="marvel-news-number">{String(index+1).padStart(2,"0")}</span><span className="marvel-news-category">{story.category==="Movies & TV"?<Clapperboard size={12}/>:story.category==="Games"?<Gamepad2 size={12}/>:<Newspaper size={12}/>} {story.category}</span></div>
        <h2>{story.title}</h2>
        <p>{story.description}</p>
        <div className="marvel-news-meta"><span>{story.source}</span><span>{story.publishedAt?<><CalendarDays size={12}/> {new Date(story.publishedAt).toLocaleDateString(undefined,{month:"short",day:"numeric"})}</>:"Recent report"}</span></div>
        <a href={story.url} target="_blank" rel="noopener noreferrer">Read original coverage <ArrowUpRight size={15}/></a>
      </article>)}</div>}
      <footer className="marvel-news-footer"><span>Headlines via Google News RSS</span><span>{updatedAt?"Updated "+new Date(updatedAt).toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"}):"Public sources · Original publishers credited"}</span><p>SOCIALX displays headline metadata and links only. Articles, reporting and opinions belong to their respective publishers.</p></footer>
    </section>
  </div>;
}
