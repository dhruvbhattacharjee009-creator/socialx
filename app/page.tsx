"use client";

import { useMemo, useState } from "react";
import {
  Bell, Bookmark, Check, ChevronDown, Compass, Ellipsis, Flame, Heart,
  Home, Image as ImageIcon, MessageCircle, MoreHorizontal, Plus, Search,
  Send, Settings2, Share2, ShieldCheck, Sparkles, Users, Video, X,
  GraduationCap, CalendarDays, BriefcaseBusiness, Hash, Smile, Menu
} from "lucide-react";

type Post = { id:number; name:string; handle:string; role:string; time:string; avatar:string; text:string; tags:string[]; likes:number; comments:number; image?:string; liked?:boolean; saved?:boolean; };

const initialPosts:Post[] = [
 {id:1,name:"Aarav Mehta",handle:"aarav.mehta",role:"Computer Science · 2nd year",time:"12 min ago",avatar:"AM",text:"The energy at yesterday’s tech meetup was unreal. Met people building some genuinely interesting things. If you’re working on something, let’s connect. 🚀",tags:["CampusLife","TechCommunity"],likes:128,comments:24},
 {id:2,name:"Isha Sharma",handle:"isha.creates",role:"Design Society · 3rd year",time:"38 min ago",avatar:"IS",text:"A little reminder that you don’t need to have everything figured out. Start the project, share the idea, ask the question. Your people are out there. ✳",tags:["CreativeCorner","StudentLife"],likes:86,comments:17},
 {id:3,name:"Rohan Das",handle:"rohan.d",role:"Electronics · 1st year",time:"1 hr ago",avatar:"RD",text:"Looking for 2–3 people interested in building a small robotics project this semester. Beginners are absolutely welcome. Curiosity > experience.",tags:["Collaboration","Robotics"],likes:64,comments:11}
];

const stories = [{name:"Your story",initial:"+",fresh:false},{name:"Aarav",initial:"AM",fresh:true},{name:"Maya",initial:"MK",fresh:true},{name:"Kabir",initial:"KS",fresh:true},{name:"Isha",initial:"IS",fresh:true},{name:"Rohan",initial:"RD",fresh:false}];
const navItems = [{label:"Home",icon:Home},{label:"Discover",icon:Compass},{label:"Communities",icon:Users},{label:"Events",icon:CalendarDays},{label:"Opportunities",icon:BriefcaseBusiness}];

export default function HomePage(){
 const [posts,setPosts]=useState(initialPosts);
 const [active,setActive]=useState("Home");
 const [query,setQuery]=useState("");
 const [composer,setComposer]=useState(false);
 const [draft,setDraft]=useState("");
 const [tab,setTab]=useState("For you");
 const [notice,setNotice]=useState("");
 const [mobileMenu,setMobileMenu]=useState(false);
 const [showAll,setShowAll]=useState(false);
 const filtered=useMemo(()=>posts.filter(p=>(p.name+" "+p.text+" "+p.tags.join(" ")).toLowerCase().includes(query.toLowerCase())),[posts,query]);
 const toggleLike=(id:number)=>setPosts(old=>old.map(p=>p.id===id?{...p,liked:!p.liked,likes:p.likes+(p.liked?-1:1)}:p));
 const toggleSave=(id:number)=>setPosts(old=>old.map(p=>p.id===id?{...p,saved:!p.saved}:p));
 const publish=()=>{if(!draft.trim())return;setPosts(old=>[{id:Date.now(),name:"You",handle:"you",role:"Student · Your campus",time:"Just now",avatar:"YO",text:draft.trim(),tags:["CampusLife"],likes:0,comments:0},...old]);setDraft("");setComposer(false);setNotice("Your post is live on SOCIALX.");setTimeout(()=>setNotice(""),2600);};
 const changeSection=(label:string)=>{setActive(label);setMobileMenu(false);if(label!=="Home"){setNotice(label+" is coming in the next build phase.");setTimeout(()=>setNotice(""),2600);}};
 return <main className="app-shell">
  <aside className={"sidebar "+(mobileMenu?"sidebar-open":"")}>
   <a className="brand" href="#"><span className="brand-mark">S<span>X</span></span><span className="brand-word">SOCIAL<span>X</span></span></a>
   <div className="campus-pill"><span className="pulse-dot"/><span>YOUR CAMPUS</span><ChevronDown size={14}/></div>
   <div className="side-label">MENU</div>
   <nav className="side-nav">{navItems.map(({label,icon:Icon})=><button key={label} className={"nav-link "+(active===label?"active":"")} onClick={()=>changeSection(label)}><Icon size={19}/><span>{label}</span>{label==="Communities"&&<span className="nav-count">4</span>}</button>)}</nav>
   <div className="side-divider"/>
   <div className="side-label">YOUR SPACE</div>
   <button className="nav-link" onClick={()=>setNotice("Your saved posts will appear here.")}><Bookmark size={19}/><span>Saved posts</span></button>
   <button className="nav-link" onClick={()=>changeSection("Messages")}><MessageCircle size={19}/><span>Messages</span><span className="unread-dot"/></button>
   <div className="sidebar-bottom">
    <div className="upgrade-card"><div className="upgrade-icon"><Sparkles size={17}/></div><strong>Your campus, closer.</strong><p>Find your people. Build your circle.</p><button onClick={()=>setNotice("Invite links will be available after campus verification is enabled.")}>Invite friends <span>↗</span></button></div>
    <button className="profile-mini" onClick={()=>setNotice("Profile setup will be available with account registration.")}><div className="avatar avatar-you">YO</div><div className="profile-mini-text"><strong>Your profile</strong><span>Set up your identity</span></div><Ellipsis size={18}/></button>
   </div>
  </aside>
  <section className="main-column">
   <header className="topbar"><button className="mobile-menu icon-button" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="Open menu"><Menu/></button><div className="breadcrumb"><span>YOUR CAMPUS</span><span className="crumb-slash">/</span><strong>{active.toUpperCase()}</strong></div><div className="top-actions"><label className="search-box"><Search size={17}/><input placeholder="Search anything..." value={query} onChange={e=>setQuery(e.target.value)}/><kbd>⌘ K</kbd></label><button className="icon-button notification-button" aria-label="Notifications" onClick={()=>setNotice("You're all caught up. New notifications will appear here.")}><Bell size={19}/><i/></button><div className="top-avatar">YO</div></div></header>
   <div className="feed-wrap">
    <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-line"/> A SPACE TO CONNECT</div><h1>Your world.<br/><span>Your people.</span></h1><p className="welcome-sub">The conversations, people and moments that make campus yours.</p></div><div className="welcome-orb"><div className="orb-ring ring-one"/><div className="orb-ring ring-two"/><div className="orb-core"><span>S</span><b>X</b></div><Sparkles className="orb-spark" size={17}/></div></div>
    <div className="stories-section"><div className="section-head"><div><span className="section-kicker">IN YOUR ORBIT</span><h2>Campus stories</h2></div><button className="text-button" onClick={()=>setNotice("All campus stories will be available soon.")}>View all <span>↗</span></button></div><div className="stories-row">{stories.map((s,i)=><button className="story" key={s.name} onClick={()=>setNotice(i===0?"Story creation is coming soon.":s.name+"'s story is not available in this preview.")}><span className={"story-ring "+(s.fresh?"fresh":"")}><span className={"story-avatar story-"+i}>{s.initial}</span>{i===0&&<i className="story-add"><Plus size={12}/></i>}</span><span>{s.name}</span></button>)}</div></div>
    <div className="feed-heading"><div><span className="section-kicker">THE LATEST</span><h2>Your feed<span className="feed-live-dot"/></h2></div><button className="filter-button" onClick={()=>setTab(tab==="For you"?"Following":"For you")}><Settings2 size={15}/>{tab}<ChevronDown size={14}/></button></div>
    <div className="composer-card"><div className="avatar avatar-you">YO</div><button className="composer-prompt" onClick={()=>setComposer(true)}>Share something with your campus...</button><button className="composer-action" onClick={()=>setComposer(true)}><Plus size={18}/></button><button className="composer-send" onClick={()=>setComposer(true)}><span>Post</span><Send size={15}/></button></div>
    <div className="feed-list">{filtered.length===0?<div className="empty-state"><Search size={24}/><strong>No posts found</strong><span>Try another search term.</span></div>:filtered.map((post,index)=><article className="post-card" key={post.id} style={{animationDelay:(index*70)+"ms"}}><div className="post-top"><div className={"avatar avatar-"+(index%4)}>{post.avatar}</div><div className="post-author"><strong>{post.name} <span className="verified"><Check size={10}/></span></strong><span>{post.role}</span><small>{post.time}</small></div><button className="post-more" aria-label="More options" onClick={()=>toggleSave(post.id)}><Ellipsis size={20}/></button></div><p className="post-copy">{post.text}</p><div className="post-tags">{post.tags.map(tag=><button key={tag} onClick={()=>setQuery(tag)}>#{tag}</button>)}</div>{post.image&&<div className="post-image"><img src={post.image} alt="Post attachment"/></div>}<div className="post-stats"><span>{post.likes} appreciations</span><span>{post.comments} comments</span></div><div className="post-actions"><button className={post.liked?"liked":""} onClick={()=>toggleLike(post.id)}><Heart size={18} fill={post.liked?"currentColor":"none"}/><span>Appreciate</span></button><button onClick={()=>setNotice("Comments are coming in the next build phase.")}><MessageCircle size={18}/><span>Comment</span></button><button onClick={()=>setNotice("Sharing will be enabled with public post links.")}><Share2 size={18}/><span>Share</span></button><button className={"save-action "+(post.saved?"saved":"")} onClick={()=>toggleSave(post.id)}><Bookmark size={17} fill={post.saved?"currentColor":"none"}/></button></div></article>)}</div>
    <button className="load-more" onClick={()=>{setShowAll(!showAll);setNotice(showAll?"You're viewing the latest posts.":"You're all caught up on this preview feed.")}}>{showAll?"Back to latest":"You're all caught up"} <span>✳</span></button>
    <footer className="footer-note">MADE FOR THE MOMENTS THAT MAKE CAMPUS <span>✳</span></footer>
   </div>
  </section>
  <aside className="right-column">
   <div className="right-top"><span className="section-kicker">THE SOCIALX SPACE</span><span className="live-label">COMMUNITY</span></div>
   <section className="pulse-card"><div className="pulse-head"><div><span className="mini-label">MADE FOR STUDENTS</span><h3>Your campus.<br/>Your world.</h3></div><div className="pulse-graphic" aria-hidden="true"><span/><span/><span/><span/><span/><span/><span/></div></div><p className="pulse-description">A place to share ideas, find collaborators and make meaningful campus connections.</p></section>
   <section className="right-section"><div className="section-head compact"><div><span className="section-kicker">YOUR PEOPLE</span><h3>People to know</h3></div><button className="dots-button" onClick={()=>setNotice("More student recommendations coming soon.")}><MoreHorizontal size={19}/></button></div><div className="people-list">{[{n:"Maya Kapoor",r:"Visual Arts · 2nd year",a:"MK",c:"mint"},{n:"Kabir Singh",r:"Computer Science · 3rd year",a:"KS",c:"blue"},{n:"Zoya Ali",r:"Business · 1st year",a:"ZA",c:"rose"}].map(p=><div className="person-row" key={p.a}><div className={"avatar person-"+p.c}>{p.a}</div><div className="person-info"><strong>{p.n}</strong><span>{p.r}</span></div><button className="follow-button" onClick={e=>{const b=e.currentTarget;b.classList.toggle("following");b.textContent=b.classList.contains("following")?"Following":"Follow";}}>+</button></div>)}</div><button className="see-all" onClick={()=>changeSection("Discover")}>Discover your people <span>↗</span></button></section>
   <section className="right-section trend-section"><div className="section-head compact"><div><span className="section-kicker">THE CONVERSATION</span><h3>Trending on campus</h3></div><Flame size={17} className="trend-icon"/></div>{[{tag:"TechFest2026",posts:"86 posts",n:"01"},{tag:"DesignWeek",posts:"54 posts",n:"02"},{tag:"CampusConfessions",posts:"32 posts",n:"03"}].map(t=><button className="trend-row" key={t.tag} onClick={()=>setQuery(t.tag)}><span className="trend-number">{t.n}</span><span><strong>#{t.tag}</strong><small>{t.posts} this week</small></span><span className="trend-arrow">↗</span></button>)}</section>
   <section className="event-card"><div className="event-icon"><CalendarDays size={18}/></div><span className="mini-label">SAVE THE DATE</span><h3>Something good<br/>is around the corner.</h3><p>Campus events and meetups, all in one place.</p><button onClick={()=>changeSection("Events")}>Explore events <span>↗</span></button><div className="event-decoration">✳</div></section>
   <div className="right-footer">ABOUT · GUIDELINES · PRIVACY<br/>© 2026 SOCIALX COMMUNITY</div>
  </aside>
  <nav className="mobile-bottom-nav" aria-label="Main navigation">
   <button className={active==="Home"?"active":""} onClick={()=>changeSection("Home")}><Home size={19}/><span>Home</span></button>
   <button className={active==="Discover"?"active":""} onClick={()=>changeSection("Discover")}><Compass size={19}/><span>Discover</span></button>
   <button className="mobile-create" onClick={()=>setComposer(true)} aria-label="Create a post"><Plus size={22}/></button>
   <button className={active==="Messages"?"active":""} onClick={()=>changeSection("Messages")}><MessageCircle size={19}/><span>Chats</span></button>
   <button className={active==="Profile"?"active":""} onClick={()=>changeSection("Profile")}><Users size={19}/><span>Profile</span></button>
  </nav>
  {composer&&<div className="modal-backdrop" onClick={()=>setComposer(false)}><div className="composer-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="section-kicker">YOUR CAMPUS, YOUR VOICE</span><h2>Create a post</h2></div><button className="icon-button" onClick={()=>setComposer(false)}><X size={19}/></button></div><textarea autoFocus placeholder="What’s happening in your world?" value={draft} onChange={e=>setDraft(e.target.value)}/><div className="modal-tools"><span><ImageIcon size={17}/> Photo <Video size={17}/> Video <Smile size={17}/> Feeling</span><button disabled={!draft.trim()} onClick={publish}>Publish <Send size={15}/></button></div></div></div>}
  {notice&&<div className="toast"><Sparkles size={16}/>{notice}<button onClick={()=>setNotice("")}><X size={14}/></button></div>}
 </main>;
}
