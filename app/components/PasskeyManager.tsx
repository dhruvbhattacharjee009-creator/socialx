"use client";
import {useEffect,useState} from "react";
import {startRegistration} from "@simplewebauthn/browser";
import {Fingerprint,Plus,Trash2,ShieldCheck} from "lucide-react";
type Passkey={id:string;device_type:string|null;backed_up:boolean;created_at:string;last_used_at:string|null};
export default function PasskeyManager(){
 const [items,I]=useState<Passkey[]>([]),[busy,B]=useState(false),[error,E]=useState(""),[message,M]=useState("");
 async function load(){try{const r=await fetch("/api/auth/passkeys",{cache:"no-store"});const d=await r.json();if(!r.ok)throw Error(d.error);I(d.passkeys||[])}catch(e){E(e instanceof Error?e.message:"Unable to load passkeys.")}}
 useEffect(()=>{void load()},[]);
 async function add(){
  B(true);E("");M("");
  try{
   const a=await fetch("/api/auth/passkeys/register/options",{method:"POST",headers:{"Content-Type":"application/json"},body:"{}"});const ad=await a.json();if(!a.ok)throw Error(ad.error);
   const response=await startRegistration({optionsJSON:ad.options});
   const v=await fetch("/api/auth/passkeys/register/verify",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(response)});const vd=await v.json();if(!v.ok)throw Error(vd.error);
   M("Passkey added. Your device can now verify sign-ins.");await load();
  }catch(e){E(e instanceof Error?e.message:"Could not add passkey.");}
  finally{B(false);}
 }
 async function remove(id:string){
  if(!window.confirm("Remove this passkey from your SOCIALX account?"))return;
  B(true);E("");
  try{const r=await fetch("/api/auth/passkeys",{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({id})});const d=await r.json();if(!r.ok)throw Error(d.error);await load();M("Passkey removed.");}
  catch(e){E(e instanceof Error?e.message:"Unable to remove passkey.");}
  finally{B(false);}
 }
 return <section style={{border:"1px solid var(--line,#e5e5e5)",borderRadius:18,padding:18,marginTop:20,background:"var(--surface,#fff)",color:"var(--text,#17181d)"}}>
  <div style={{display:"flex",alignItems:"center",gap:10}}><Fingerprint size={22}/><div><h2 style={{fontSize:18,margin:0}}>Passkey sign-in</h2><p style={{fontSize:13,opacity:.7,margin:"4px 0 0"}}>Use your device fingerprint or screen lock instead of a password.</p></div></div>
  <button type="button" onClick={add} disabled={busy} style={{marginTop:16,width:"100%",padding:13,border:0,borderRadius:12,background:"#17171c",color:"#fff",fontWeight:800,display:"flex",justifyContent:"center",alignItems:"center",gap:8}}><Plus size={16}/>{busy?"Working…":"Add this device's passkey"}</button>
  <div style={{display:"grid",gap:9,marginTop:14}}>
   {items.map(p=><div key={p.id} style={{display:"flex",alignItems:"center",gap:10,padding:11,border:"1px solid var(--line,#eee)",borderRadius:12}}><ShieldCheck size={18}/><div style={{flex:1,minWidth:0}}><strong style={{fontSize:13}}>Registered device</strong><div style={{fontSize:11,opacity:.65}}>Added {new Date(p.created_at).toLocaleDateString()} · {p.device_type||"Passkey"}</div></div><button type="button" onClick={()=>remove(p.id)} disabled={busy||items.length<2} title={items.length<2?"Keep at least one passkey":"Remove passkey"} style={{border:0,background:"transparent",padding:8}}><Trash2 size={16}/></button></div>)}
   {!items.length&&<p style={{fontSize:13,opacity:.7}}>No passkeys registered yet. Add one on this device.</p>}
  </div>
  <p style={{fontSize:11,opacity:.65,lineHeight:1.5,marginBottom:0}}>Passkey credentials are stored by your device or passkey provider. SOCIALX stores public-key verification data, never your fingerprint.</p>
  {message&&<p role="status" style={{color:"#16845b",fontSize:13}}>{message}</p>}{error&&<p role="alert" style={{color:"#b42318",fontSize:13}}>{error}</p>}
 </section>;
}
