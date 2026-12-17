"use client";
import { useEffect, useState } from "react";
import { ArrowUpRight, CalendarDays, Check, Edit3, ExternalLink, Grid3X3, Heart, MessageCircle, Users, X, Search } from "lucide-react";

type ProfileData = {
  id:string; name:string; username:string; headline:string|null; bio:string|null; college:string|null; course:string|null;
  graduation_year:string|null; website_url:string|null; avatar_url:string|null; cover_url:string|null;
  followers:number; following:number; post_count:number; is_following:boolean; is_self:boolean; joined_at:string;
};
type ProfilePost={id:string;content:string;media_url:string|null;media_type:string|null;created_at:string};
type ProfileProject={id:string;title:string;summary:string;category:string;status:string;looking_for:string|null;created_at:string;update_count:number};

export default function ProfileExperience({open,username,onClose,onEdit,onFollow,onMessage,onViewProfile,onRequireAuth,signedIn,theme,onThemeChange,onOpenSettings}:{open:boolean;username:string;onClose:()=>void;onEdit:()=>void;onFollow:(id:string)=>void;onMessage:(member:any)=>void;onViewProfile:(username:string)=>void;onRequireAuth:()=>void;signedIn:boolean;theme:string;onThemeChange:(theme:string)=>void;onOpenSettings:()=>void}){
 const [profile,setProfile]=useState<ProfileData|null>(null);
 const [posts,setPosts]=useState<ProfilePost[]>([]);
 const [projects,setProjects]=useState<ProfileProject[]>([]);
 const [tab,setTab]=useState<"posts"|"projects"|"about">("posts");
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const [connections,setConnections]=useState<any[]>([]);
 const [connectionType,setConnectionType]=useState<"followers"|"following"|null>(null);
 const [connectionsLoading,setConnectionsLoading]=useState(false);
 const [connectionQuery,setConnectionQuery]=useState("");
 useEffect(()=>{if(!open||!username)return;let live=true;setLoading(true);setError("");setTab("posts");setConnectionType(null);fetch("/api/profile/"+encodeURIComponent(username),{cache:"no-store"}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||"Profile unavailable");if(live){setProfile(d.profile);setPosts(d.posts||[]);setProjects(d.projects||[])}}).catch(e=>{if(live)setError(e instanceof Error?e.message:"Unable to load profile.")}).finally(()=>{if(live)setLoading(false)});return()=>{live=false}},[open,username]);
 async function loadConnections(type:"followers"|"following"){if(!profile)return;setConnectionType(type);setConnectionsLoading(true);setConnectionQuery("");try{const r=await fetch("/api/users/"+encodeURIComponent(profile.id)+"/connections?type="+type,{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error||"Unable to load connections.");setConnections(d.members||[])}catch(e){setConnections([]);setError(e instanceof Error?e.message:"Unable to load connections.")}finally{setConnectionsLoading(false)}}
 if(!open)return null;
 return <section className="profile2-shell profile-tab-page">
   <header className="profile2-topbar"><span>THE PERSON BEHIND THE PROGRESS</span><div className="profile-topbar-actions"><button className="profile-settings-shortcut" onClick={onOpenSettings}>⚙ Settings</button><div className="theme-quick profile-theme-picker"><span>THEME</span>{["aurora","paper","midnight","mint","focus","sunset","ocean"].map(t=><button key={t} data-theme={t} className={theme===t?"chosen":""} aria-label={"Use "+t+" theme"} title={t} onClick={()=>onThemeChange(t)}><i/></button>)}</div></div></header>
   {loading&&!profile&&<div className="profile2-loading">Building your profile space…</div>}
   {error&&<div className="profile2-error">{error}</div>}
   {profile&&<>
    <div className="profile2-cover" style={profile.cover_url?{backgroundImage:"linear-gradient(90deg,#101a2ddd,#101a2d55),url("+profile.cover_url+")"}:undefined}>
      <div className="profile2-cover-orbit orbit-a"/><div className="profile2-cover-orbit orbit-b"/>
      <span className="profile2-cover-label">SOCIALX / PROFILE</span>
    </div>
    <div className="profile2-main">
     <div className="profile2-identity-row"><div className="profile2-avatar">{profile.avatar_url?<img src={profile.avatar_url} alt="Profile avatar"/>:<span>{profile.name.split(" ").map(x=>x[0]).slice(0,2).join("").toUpperCase()}</span>}</div>
      <div className="profile2-actions">{!profile.is_self&&<button className="profile2-message" onClick={()=>signedIn?onMessage({id:profile.id,name:profile.name,username:profile.username,headline:profile.headline,college:profile.college,followers:profile.followers,is_following:profile.is_following}):onRequireAuth()}><MessageCircle size={14}/> Message</button>}{profile.is_self?<button className="profile2-edit" onClick={onEdit}><Edit3 size={14}/> Edit profile</button>:<button className="profile2-follow" onClick={()=>signedIn?onFollow(profile.id):onRequireAuth()}>{profile.is_following?<><Check size={14}/> Following</>:"＋ Follow"}</button>}</div>
     </div>
     <div className="profile2-name-block"><div className="profile2-kicker">CREATOR PROFILE</div><h1>{profile.name}</h1><span className="profile2-handle">@{profile.username}</span><p>{profile.headline||"Building something worth sharing."}</p></div>
     {profile.bio&&<p className="profile2-bio">{profile.bio}</p>}
     <div className="profile2-meta">{profile.college&&<span>{profile.college}</span>}{profile.course&&<span>{profile.course}</span>}{profile.graduation_year&&<span>Class of {profile.graduation_year}</span>}{profile.website_url&&<a href={profile.website_url} target="_blank" rel="noreferrer"><ExternalLink size={12}/> Website</a>}<span><CalendarDays size={12}/> Joined {new Date(profile.joined_at).toLocaleDateString(undefined,{month:"short",year:"numeric"})}</span></div>
     <div className="profile2-stats"><div><strong>{profile.post_count}</strong><span>Posts</span></div><button type="button" onClick={()=>loadConnections("followers")}><strong>{profile.followers}</strong><span>Followers</span></button><button type="button" onClick={()=>loadConnections("following")}><strong>{profile.following}</strong><span>Following</span></button><div><strong>{projects.length}</strong><span>Projects</span></div></div>
     <nav className="profile2-tabs"><button className={tab==="posts"?"active":""} onClick={()=>setTab("posts")}><Grid3X3 size={15}/> Posts</button><button className={tab==="projects"?"active":""} onClick={()=>setTab("projects")}><ArrowUpRight size={15}/> Projects</button><button className={tab==="about"?"active":""} onClick={()=>setTab("about")}><Users size={15}/> About</button></nav>
     {tab==="posts"&&<div className="profile2-post-grid">{posts.map(post=><article className="profile2-post" key={post.id}>{post.media_url&&post.media_type==="image"?<img src={post.media_url} alt="Post media"/>:<div className="profile2-post-copy">{post.content}</div>}<small>{new Date(post.created_at).toLocaleDateString()}</small></article>)}{!posts.length&&<div className="profile2-empty">Your next chapter starts with a post.</div>}</div>}
     {tab==="projects"&&<div className="profile2-project-list">{projects.map(project=><article className="profile2-project" key={project.id}><span>{project.category} · {project.status}</span><h3>{project.title}</h3><p>{project.summary}</p><small>{project.update_count} progress updates{project.looking_for?" · Looking for "+project.looking_for:""}</small></article>)}{!projects.length&&<div className="profile2-empty">Projects you share publicly will appear here.</div>}</div>}
     {tab==="about"&&<div className="profile2-about"><h3>About {profile.name.split(" ")[0]}</h3><p>{profile.bio||"This creator hasn't added a bio yet."}</p><div><span>Education</span><strong>{[profile.course,profile.college].filter(Boolean).join(" · ")||"Not added"}</strong></div><div><span>Graduation</span><strong>{profile.graduation_year||"Not added"}</strong></div><div><span>On SOCIALX since</span><strong>{new Date(profile.joined_at).toLocaleDateString(undefined,{month:"long",year:"numeric"})}</strong></div></div>}
    </div>
   </>}
   {connectionType&&<div className="connections-backdrop" onClick={()=>setConnectionType(null)}><section className="connections-panel" onClick={e=>e.stopPropagation()}><header><div><span>YOUR SOCIAL GRAPH</span><h2>{connectionType==="followers"?"Followers":"Following"}</h2></div><button onClick={()=>setConnectionType(null)} aria-label="Close connections"><X/></button></header><label className="connections-search"><Search size={16}/><input value={connectionQuery} onChange={e=>setConnectionQuery(e.target.value)} placeholder="Find someone in this list"/></label>{connectionsLoading?<p className="connections-empty">Loading connections…</p>:connections.filter(m=>(m.name+" "+m.username+" "+(m.headline||"")).toLowerCase().includes(connectionQuery.toLowerCase())).map(m=><article className="connection-row" key={m.id}><button className="connection-identity" onClick={()=>{setConnectionType(null);onViewProfile(m.username)}}><span>{m.name.split(" ").map((x:string)=>x[0]).slice(0,2).join("").toUpperCase()}</span><div><strong>{m.name}</strong><small>@{m.username} · {m.headline||"SOCIALX member"}</small></div></button><button className="connection-message" onClick={()=>onMessage(m)}><MessageCircle size={14}/> Message</button></article>)}{!connectionsLoading&&!connections.filter(m=>(m.name+" "+m.username+" "+(m.headline||"")).toLowerCase().includes(connectionQuery.toLowerCase())).length&&<p className="connections-empty">No members found in this list yet.</p>}</section></div>}
  </section>;
}
