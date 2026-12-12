"use client";
import { useMemo, useState } from "react";
import { X, Search, Users, Compass, Sparkles, Plus, MessageCircle, ArrowUpRight, SlidersHorizontal } from "lucide-react";

type Member = { id:string; name:string; username:string; headline:string|null; college:string|null; followers:number; is_following:boolean };
type Project = { id:string; title:string; summary:string; category:string; status:string; looking_for:string|null; owner_name:string; owner_handle:string; is_owner:boolean; update_count:number };
type Circle = { id:string; name:string; slug:string; description:string|null; creator_name:string; member_count:number; is_member:boolean };

export default function ExploreHub({open,onClose,members,projects,circles,onFollow,onMessage,onViewProfile,onProject,onJoin,onRefreshCircles,signedIn,onRequireAuth}:{
 open:boolean; onClose:()=>void; members:Member[]; projects:Project[]; circles:Circle[];
 onFollow:(member:Member)=>void; onMessage:(member:Member)=>void; onViewProfile:(username:string)=>void; onProject:(project:Project)=>void;
 onJoin:(circle:Circle)=>void; onRefreshCircles:()=>void; signedIn:boolean; onRequireAuth:()=>void;
}) {
 const [tab,setTab]=useState<"people"|"projects"|"circles">("people");
 const [query,setQuery]=useState("");
 const [peopleFilter,setPeopleFilter]=useState<"all"|"following">("all");
 const [projectCategory,setProjectCategory]=useState("All");
 const [creating,setCreating]=useState(false);
 const [circleName,setCircleName]=useState("");
 const [circleDescription,setCircleDescription]=useState("");
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 const [reportingMember,setReportingMember]=useState<string|null>(null);
 const [reportReason,setReportReason]=useState("spam");
 const [safetyNotice,setSafetyNotice]=useState("");
 const categories=useMemo(()=>["All",...Array.from(new Set(projects.map(p=>p.category).filter(Boolean))).sort()], [projects]);
 const filteredMembers=useMemo(()=>members.filter(m=>(peopleFilter==="all"||m.is_following)&&(m.name+" "+m.username+" "+(m.headline||"")+" "+(m.college||"")).toLowerCase().includes(query.toLowerCase())),[members,query,peopleFilter]);
 const filteredProjects=useMemo(()=>projects.filter(p=>(projectCategory==="All"||p.category===projectCategory)&&(p.title+" "+p.summary+" "+p.category+" "+p.owner_name).toLowerCase().includes(query.toLowerCase())),[projects,query,projectCategory]);
 const filteredCircles=useMemo(()=>circles.filter(c=>(c.name+" "+(c.description||"")+" "+c.creator_name).toLowerCase().includes(query.toLowerCase())),[circles,query]);
 async function createCircle(){
  if(!signedIn){onRequireAuth();return}
  setSaving(true);setError("");
  try{const response=await fetch("/api/communities",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:circleName,description:circleDescription})});const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to create Circle.");setCircleName("");setCircleDescription("");setCreating(false);onRefreshCircles();}
  catch(e){setError(e instanceof Error?e.message:"Unable to create Circle.");}finally{setSaving(false)}
 }
 async function blockMember(member:Member){
  if(!signedIn){onRequireAuth();return}
  if(!window.confirm("Block @"+member.username+"? They will no longer appear in your feed or discovery."))return;
  const response=await fetch("/api/users/"+encodeURIComponent(member.id)+"/block",{method:"POST"});const data=await response.json();
  setSafetyNotice(response.ok?"Member blocked. Refresh Explore to update the list.":data.error||"Unable to block member.");
 }
 async function reportMember(member:Member){
  if(!signedIn){onRequireAuth();return}
  const response=await fetch("/api/safety/report",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({targetType:"user",targetId:member.id,reason:reportReason})});const data=await response.json();
  if(!response.ok){setSafetyNotice(data.error||"Unable to submit report.");return}
  setSafetyNotice("Report submitted for review.");setReportingMember(null);
 }
 if(!open)return null;
 const empty=tab==="people"?!filteredMembers.length:tab==="projects"?!filteredProjects.length:!filteredCircles.length;
 return <div className="modal-backdrop explore-backdrop" onClick={onClose}>
  <section className="explore-hub" onClick={event=>event.stopPropagation()} aria-label="Explore SOCIALX">
   <header className="explore-header"><div><span className="explore-eyebrow">THE DISCOVERY SPACE</span><h2>Explore <span>what's next.</span></h2><p>Find people, ideas and communities worth your time.</p></div><button className="icon-button" onClick={onClose} aria-label="Close Explore"><X/></button></header>
   <div className="explore-hero-strip"><div className="explore-hero-copy"><span>YOUR NEXT CONNECTION STARTS HERE</span><strong>{tab==="people"?"Find your people":tab==="projects"?"Discover what people are building":"Find your Circle"}</strong><p>{tab==="people"?"Meet creators, students and potential collaborators.":tab==="projects"?"Explore work in progress and find something to contribute to.":"Join smaller communities around shared interests."}</p></div><div className="explore-hero-orbit"><Compass size={30}/><span/></div></div>
   <label className="explore-search"><Search size={17}/><input aria-label="Search Explore" placeholder={tab==="people"?"Search people and skills…":tab==="projects"?"Search projects and topics…":"Search Circles…"} value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" onClick={()=>setQuery("")} aria-label="Clear search"><X size={15}/></button>}</label>
   <nav className="explore-tabs" aria-label="Explore categories">
    <button className={tab==="people"?"selected":""} onClick={()=>{setTab("people");setQuery("")}}><Users size={16}/> People <span>{members.length}</span></button>
    <button className={tab==="projects"?"selected":""} onClick={()=>{setTab("projects");setQuery("")}}><Sparkles size={16}/> Projects <span>{projects.length}</span></button>
    <button className={tab==="circles"?"selected":""} onClick={()=>{setTab("circles");setQuery("")}}><Compass size={16}/> Circles <span>{circles.length}</span></button>
   </nav>
   {safetyNotice&&<p className="explore-safety-notice" role="status">{safetyNotice}</p>}
   {tab==="people"&&<><div className="explore-filter-row"><span><SlidersHorizontal size={14}/> Show</span><button className={peopleFilter==="all"?"active":""} onClick={()=>setPeopleFilter("all")}>Everyone</button><button className={peopleFilter==="following"?"active":""} onClick={()=>setPeopleFilter("following")}>Following</button></div><div className="explore-grid people-explore">{filteredMembers.map((member,i)=><article className="explore-person" key={member.id}><button className={"explore-person-avatar tone-"+(i%4)} onClick={()=>onViewProfile(member.username)} aria-label={"View "+member.name+" profile"}>{member.name.slice(0,2).toUpperCase()}</button><button className="explore-person-info explore-person-profile-link" onClick={()=>onViewProfile(member.username)}><strong>{member.name}</strong><span>@{member.username}</span><p>{member.headline||member.college||"SOCIALX member"}</p><small>{member.followers} followers</small></button><div className="explore-card-actions"><button className="explore-message-action" onClick={()=>onMessage(member)}><MessageCircle size={15}/> Message</button><button className={member.is_following?"following explore-follow-action":"explore-follow-action"} onClick={()=>onFollow(member)}>{member.is_following?"Following":"Follow"}</button><button className="safety-action" onClick={()=>setReportingMember(reportingMember===member.id?null:member.id)}>Report</button><button className="safety-action" onClick={()=>blockMember(member)}>Block</button></div>{reportingMember===member.id&&<div className="explore-report-form"><select value={reportReason} onChange={e=>setReportReason(e.target.value)}><option value="spam">Spam</option><option value="harassment">Harassment</option><option value="hate_or_abuse">Hate or abuse</option><option value="impersonation">Impersonation</option><option value="scam_or_fraud">Scam or fraud</option><option value="other">Other</option></select><button onClick={()=>reportMember(member)}>Submit report</button></div>}</article>)}</div></>}
   {tab==="projects"&&<><div className="explore-filter-row"><span><SlidersHorizontal size={14}/> Category</span>{categories.map(category=><button key={category} className={projectCategory===category?"active":""} onClick={()=>setProjectCategory(category)}>{category}</button>)}</div><div className="explore-grid project-explore">{filteredProjects.map(project=><article className="explore-project" key={project.id}><span className="explore-project-tag">{project.category} · {project.update_count} updates</span><h3>{project.title}</h3><p>{project.summary}</p><div className="explore-project-footer"><span>By {project.owner_name}{project.looking_for?" · Looking for "+project.looking_for:""}</span><button onClick={()=>onProject(project)}>View project <ArrowUpRight size={14}/></button></div></article>)}</div></>}
   {tab==="circles"&&<><div className="explore-section-head"><p>Smaller communities around shared interests.</p><button onClick={()=>signedIn?setCreating(v=>!v):onRequireAuth()}><Plus size={15}/> Create Circle</button></div>{creating&&<div className="circle-create-card"><input placeholder="Circle name" maxLength={60} value={circleName} onChange={e=>setCircleName(e.target.value)}/><textarea placeholder="What brings this Circle together?" maxLength={400} value={circleDescription} onChange={e=>setCircleDescription(e.target.value)}/><button disabled={saving||circleName.trim().length<3} onClick={createCircle}>{saving?"Creating…":"Create Circle"}</button></div>}{error&&<p className="explore-error">{error}</p>}<div className="explore-grid circle-explore">{filteredCircles.map((circle,i)=><article className={"explore-circle circle-tone-"+(i%3)} key={circle.id}><div className="circle-emblem">{circle.name.slice(0,1).toUpperCase()}</div><div><h3>{circle.name}</h3><p>{circle.description||"A SOCIALX community for shared interests."}</p><small>{circle.member_count} members · Started by {circle.creator_name}</small></div><button onClick={()=>onJoin(circle)}>{circle.is_member?"Joined":"Join Circle"}</button></article>)}</div></>}
   {empty&&<div className="explore-empty"><Compass size={25}/><strong>{query?"No matches found":"Nothing here yet"}</strong><span>{query?"Try a different keyword or clear your search.":"Be among the first to make this space active."}</span>{query&&<button onClick={()=>setQuery("")}>Clear search</button>}</div>}
  </section>
 </div>;
}
