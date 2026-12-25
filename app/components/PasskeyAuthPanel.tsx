"use client";
import { useState } from "react";
import { startAuthentication, startRegistration } from "@simplewebauthn/browser";
import { Fingerprint, ShieldCheck, KeyRound } from "lucide-react";

type User={id:string;name:string;email:string};
export default function PasskeyAuthPanel({mode,name,email,onSuccess}:{mode:"register"|"login";name:string;email:string;onSuccess:(user:User)=>void}){
 const [busy,B]=useState(false),[error,E]=useState(""),[legacy,L]=useState(false),[password,P]=useState("");
 async function request(path:string,body?:unknown){
  const r=await fetch(path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body??{})});
  const d=await r.json();if(!r.ok)throw new Error(d.error||"Request failed.");return d;
 }
 async function passkey(){
  B(true);E("");
  try{
   if(!window.PublicKeyCredential)throw new Error("This browser does not support passkeys. Try an updated browser on your device.");
   if(mode==="register"){
    const started=await request("/api/auth/passkeys/register/options",{name,email});
    const response=await startRegistration({optionsJSON:started.options});
    const verified=await request("/api/auth/passkeys/register/verify",response);
    onSuccess(verified.user);
   }else{
    const started=await request("/api/auth/passkeys/login/options");
    const response=await startAuthentication({optionsJSON:started.options});
    const verified=await request("/api/auth/passkeys/login/verify",response);
    onSuccess(verified.user);
   }
  }catch(e){E(e instanceof Error?e.message:"Passkey sign-in was cancelled or unavailable.");}
  finally{B(false);}
 }
 async function legacyLogin(){
  B(true);E("");
  try{
   const d=await request("/api/auth/login",{email,password});
   onSuccess(d.user);
  }catch(e){E(e instanceof Error?e.message:"Unable to sign in.");}
  finally{B(false);}
 }
 return <section style={{display:"grid",gap:10,marginTop:14}}>
  <button type="button" onClick={passkey} disabled={busy||(mode==="register"&&(!email.trim()||!name.trim()))} style={{width:"100%",border:0,borderRadius:14,padding:"15px 16px",background:"#17171c",color:"#fff",fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",gap:10,cursor:"pointer",opacity:busy?0.65:1}}>
   <Fingerprint size={20}/>{busy?"Verifying…":mode==="register"?"Create account with fingerprint":"Continue with fingerprint"}
  </button>
  <div style={{display:"flex",alignItems:"center",justifyContent:"center",gap:7,color:"var(--muted,#777)",fontSize:12}}><ShieldCheck size={14}/> Fingerprint or device screen-lock verification · no password for passkey sign-in</div>{mode==="register"&&<p style={{fontSize:11,lineHeight:1.45,color:"var(--muted,#777)",margin:"0 2px"}}>No email code is sent. Your email stays unverified; use an address you control. If you lose every passkey, email alone cannot recover this account.</p>}
  {mode==="login"&&<div>
   <button type="button" onClick={()=>L(v=>!v)} style={{border:0,background:"transparent",padding:"7px 0",fontSize:12,color:"var(--muted,#777)",textDecoration:"underline"}}><KeyRound size={12} style={{display:"inline",verticalAlign:"middle",marginRight:5}}/>{legacy?"Hide":"Existing account? Use password once to add a passkey"}</button>
   {legacy&&<div style={{display:"grid",gap:8}}><input className="auth-input" type="password" autoComplete="current-password" placeholder="Current password (one-time migration)" value={password} onChange={e=>P(e.target.value)}/><button type="button" onClick={legacyLogin} disabled={busy||!password} style={{padding:12,borderRadius:12,border:"1px solid var(--line,#ddd)",background:"transparent",fontWeight:700}}>Sign in and add a passkey in Settings</button></div>}
  </div>}
  {error&&<p role="alert" style={{margin:0,color:"#c43c48",fontSize:13}}>{error}</p>}
 </section>;
}
