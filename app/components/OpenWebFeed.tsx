"use client";
import {useEffect,useState} from "react";
import {ExternalLink,MessageCircle,RefreshCw,Sparkles} from "lucide-react";
type Story={id:string;title:string;url:string;source:string;description:string;publishedAt?:string;score?:number;topic:string};
type Props={visible:boolean;onDiscuss:(story:Story)=>void};
export default function OpenWebFeed({visible,onDiscuss}:Props){
  const [stories,setStories]=useState<Story[]>([]);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [updatedAt,setUpdatedAt]=useState("");
  async function load(){
    setLoading(true);setError("");
    try{
      const response=await fetch("/api/feed-maker/sources",{cache:"no-store"});
      const data=await response.json();
      if(!response.ok)throw new Error(data.message||"Public discoveries are temporarily unavailable.");
      setStories(Array.isArray(data.stories)?data.stories:[]);
      setUpdatedAt(data.updatedAt||new Date().toISOString());
    }catch(e){setError(e instanceof Error?e.message:"Unable to load public discoveries.");}
    finally{setLoading(false);}
  }
  useEffect(()=>{if(visible&&stories.length===0&&!error)void load();},[visible]);
  if(!visible)return null;
  return <section className="sx-open-web" aria-label="Public technology and open source discoveries">
    <div className="sx-open-head"><div><span className="sx-open-kicker"><Sparkles size={12}/> THE OPEN WEB, INSIDE SOCIALX</span><h3>Things worth exploring.</h3><p>Public stories and open-source projects, clearly credited to their original sources.</p></div><button onClick={()=>void load()} disabled={loading} aria-label="Refresh discoveries"><RefreshCw size={15}/></button></div>
    {loading&&!stories.length?<div className="sx-open-state">Finding fresh public discoveries…</div>:error&&!stories.length?<div className="sx-open-state">{error}<button onClick={()=>void load()}>Retry</button></div>:!stories.length?<div className="sx-open-state">No public stories right now. Try again shortly.</div>:<>
      <div className="sx-open-grid">{stories.slice(0,10).map(story=><article className="sx-open-card" key={story.id}>
        <div className="sx-open-meta"><span>{story.source}</span><span>{story.topic}</span></div>
        <h4>{story.title}</h4><p>{story.description}</p>
        <div className="sx-open-card-foot"><a href={story.url} target="_blank" rel="noopener noreferrer">Original source <ExternalLink size={12}/></a><button onClick={()=>onDiscuss(story)} aria-label={"Discuss "+story.title}><MessageCircle size={14}/> Discuss</button></div>
      </article>)}</div>
      <div className="sx-open-foot"><span>{stories.length} public discoveries · {updatedAt?"Updated "+new Date(updatedAt).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"}):""}</span>{loading&&<span>Refreshing…</span>}</div>
    </>}
  </section>;
}
