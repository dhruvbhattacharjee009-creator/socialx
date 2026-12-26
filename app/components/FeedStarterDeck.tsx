"use client";
import {Compass, Rocket, ArrowUpRight, Sparkles, Users} from "lucide-react";

type Props = {
  visible: boolean;
  memberCount: number;
  projectCount: number;
  onUsePrompt: (prompt: string) => void;
  onExplore: () => void;
  onCreateProject: () => void;
};

const starters = [
  {tag:"INTRODUCTIONS",title:"What are you curious about lately?",copy:"A new skill, a subject, a side project — give people a starting point.",prompt:"Lately, I've been curious about…"},
  {tag:"BUILD IN PUBLIC",title:"Show the work in progress.",copy:"Share a small win, a rough prototype or the problem you're trying to solve.",prompt:"I'm currently building… Here's what I've figured out so far:"},
  {tag:"COMMUNITY QUESTION",title:"Ask the room something.",copy:"Good communities grow when people ask questions they genuinely want answered.",prompt:"Question for the SOCIALX community:"}
];

export default function FeedStarterDeck({visible,memberCount,projectCount,onUsePrompt,onExplore,onCreateProject}:Props){
  if(!visible)return null;
  return <section className="sx-starter-deck" aria-label="SOCIALX discovery starters">
    <div className="sx-starter-head"><div><span className="sx-starter-kicker"><Sparkles size={12}/> THE COMMUNITY IS TAKING SHAPE</span><h3>There's more than one way to get started.</h3><p>Explore ideas, ask something, or show what you're making. These are prompts — not fake member posts.</p></div><span className="sx-starter-count">{memberCount} {memberCount===1?"member":"members"} found</span></div>
    <div className="sx-starter-grid">{starters.map((item,i)=><article className="sx-starter-card" key={item.tag}><span className="sx-starter-index">0{i+1} / {item.tag}</span><h4>{item.title}</h4><p>{item.copy}</p><button onClick={()=>onUsePrompt(item.prompt)}>Start a post <ArrowUpRight size={14}/></button></article>)}</div>
    <div className="sx-starter-footer"><div><span className="sx-starter-icon"><Users size={16}/></span><span><strong>{projectCount} community {projectCount===1?"project":"projects"}</strong><small>Find something to build together.</small></span></div><button onClick={onCreateProject}>Launch a project <Rocket size={14}/></button><button className="sx-starter-explore" onClick={onExplore}>Explore circles <Compass size={14}/></button></div>
  </section>;
}
