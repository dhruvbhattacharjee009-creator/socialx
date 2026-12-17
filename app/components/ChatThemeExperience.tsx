"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ImagePlus, Palette, X, Check, Sparkles, Eye } from "lucide-react";

type Props = {
  conversationId: string;
  onQuickEmoji?: (emoji: string) => void;
  children: ReactNode;
};

type Theme = { id: string; name: string; description: string; background: string; accent: string; ink: string };

const THEMES: Theme[] = [
  { id: "arc", name: "Arc Reactor", description: "Electric blue energy", background: "radial-gradient(circle at 78% 12%, #1677c455, transparent 36%), linear-gradient(145deg,#071426,#102b45 55%,#081321)", accent: "#69d9ff", ink: "#f3faff" },
  { id: "shield", name: "Vibranium", description: "Midnight blue & silver", background: "radial-gradient(circle at 50% 0%,#8bb5d633,transparent 42%),linear-gradient(145deg,#101a2b,#26364a 58%,#0c1421)", accent: "#9cc8ee", ink: "#f5f8fc" },
  { id: "thunder", name: "Stormbreaker", description: "Violet lightning", background: "radial-gradient(circle at 85% 15%,#9b7cff55,transparent 34%),linear-gradient(145deg,#17112a,#30204c 58%,#100e1d)", accent: "#c4a8ff", ink: "#fbf8ff" },
  { id: "panther", name: "Wakanda", description: "Obsidian & purple", background: "radial-gradient(circle at 15% 85%,#8c4bdb44,transparent 38%),linear-gradient(145deg,#080a12,#191629 60%,#090a12)", accent: "#c49aff", ink: "#f7f2ff" },
  { id: "team", name: "Assemble", description: "Cinematic team glow", background: "radial-gradient(circle at 15% 10%,#e86d4c44,transparent 32%),radial-gradient(circle at 85% 85%,#478de955,transparent 36%),linear-gradient(145deg,#111522,#202638 58%,#10131d)", accent: "#ffbd83", ink: "#fff8f1" },
  { id: "aurora", name: "Aurora", description: "SOCIALX signature", background: "radial-gradient(circle at 80% 0%,#a78bfa44,transparent 38%),linear-gradient(145deg,#101729,#172239)", accent: "#a78bfa", ink: "#f5f7ff" },
];

const DB_NAME = "socialx-chat-wallpapers";
const STORE = "wallpapers";
function openWallpaperDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") return reject(new Error("Local wallpaper storage is unavailable."));
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE); };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function saveWallpaper(id: string, blob: Blob) {
  const db = await openWallpaperDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(blob, id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}
async function readWallpaper(id: string): Promise<Blob | null> {
  const db = await openWallpaperDb();
  const result = await new Promise<Blob | null>((resolve, reject) => {
    const request = db.transaction(STORE, "readonly").objectStore(STORE).get(id);
    request.onsuccess = () => resolve((request.result as Blob) || null);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return result;
}

export default function ChatThemeExperience({ conversationId, onQuickEmoji, children }: Props) {
  const [open, setOpen] = useState(false);
  const [themeId, setThemeId] = useState("arc");
  const [fit, setFit] = useState<"contain" | "cover">("contain");
  const [wallpaperUrl, setWallpaperUrl] = useState("");
  const [hasWallpaper, setHasWallpaper] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [notice, setNotice] = useState("");
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const storageKey = useMemo(() => "socialx-chat-theme:" + conversationId, [conversationId]);
  const theme = THEMES.find(item => item.id === themeId) || THEMES[0];

  useEffect(() => {
    let cancelled = false;
    let activeUrl = "";
    setHydratedKey(null);
    setWallpaperUrl("");
    setHasWallpaper(false);
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "{}");
      setThemeId(saved.themeId && THEMES.some(item => item.id === saved.themeId) ? saved.themeId : "arc");
      setFit(saved.fit === "cover" || saved.fit === "contain" ? saved.fit : "contain");
    } catch {
      setThemeId("arc");
      setFit("contain");
    }
    readWallpaper(conversationId).then(blob => {
      if (!blob || cancelled) return;
      const nextUrl = URL.createObjectURL(blob);
      if (cancelled) { URL.revokeObjectURL(nextUrl); return; }
      activeUrl = nextUrl;
      setWallpaperUrl(nextUrl);
      setHasWallpaper(true);
    }).catch(() => {});
    setHydratedKey(storageKey);
    return () => {
      cancelled = true;
      if (activeUrl) URL.revokeObjectURL(activeUrl);
    };
  }, [conversationId, storageKey]);

  useEffect(() => {
    if (hydratedKey !== storageKey) return;
    try { localStorage.setItem(storageKey, JSON.stringify({ themeId, fit })); } catch {}
  }, [storageKey, themeId, fit, hydratedKey]);

  async function chooseWallpaper(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) { setNotice("Choose an image file."); return; }
    if (file.size > 15 * 1024 * 1024) { setNotice("Choose an image under 15 MB."); return; }
    try {
      await saveWallpaper(conversationId, file);
      const nextUrl = URL.createObjectURL(file);
      setWallpaperUrl(old => { if (old) URL.revokeObjectURL(old); return nextUrl; });
      setHasWallpaper(true);
      setNotice("Wallpaper saved on this device for this chat.");
    } catch { setNotice("Couldn't save this wallpaper on your device."); }
  }

  async function clearWallpaper() {
    try {
      const db = await openWallpaperDb();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(conversationId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
      setWallpaperUrl(old => { if (old) URL.revokeObjectURL(old); return ""; });
      setHasWallpaper(false);
      setNotice("Custom wallpaper removed.");
    } catch { setNotice("Couldn't remove the wallpaper."); }
  }

  const surfaceStyle: CSSProperties = {
    backgroundColor: "#101729",
    backgroundImage: !focusMode && wallpaperUrl ? "linear-gradient(#07101b55,#07101b55),url(" + JSON.stringify(wallpaperUrl) + ")" : !focusMode ? theme.background : "none",
    backgroundSize: wallpaperUrl && !focusMode ? fit : "cover",
    backgroundPosition: "center",
    backgroundRepeat: "no-repeat",
    color: theme.ink,
  };

  return <div className="sx-chat-theme-experience" style={{ "--sx-chat-accent": theme.accent } as CSSProperties}>
    <div className="sx-chat-tools">
      <div className="sx-chat-tools-left"><span className="sx-chat-live-dot"/><span>YOUR CHAT SPACE</span></div>
      <div className="sx-chat-tools-actions">
        <button type="button" onClick={() => setOpen(v => !v)} aria-expanded={open}><Palette size={15}/> Themes</button>
        <button type="button" className={focusMode ? "active" : ""} onClick={() => setFocusMode(v => !v)} title="Toggle focus mode"><Eye size={15}/><span>Focus</span></button>
        <div className="sx-chat-quick-reactions" aria-label="Quick emoji">
          {["❤️","😂","🔥","👏"].map(emoji => <button key={emoji} type="button" onClick={() => onQuickEmoji?.(emoji)} aria-label={"Insert " + emoji}>{emoji}</button>)}
        </div>
      </div>
    </div>
    {open && <section className="sx-chat-theme-panel">
      <div className="sx-chat-theme-panel-head"><div><strong>Make this chat yours</strong><small>Theme settings are saved separately for each conversation.</small></div><button type="button" onClick={() => setOpen(false)} aria-label="Close themes"><X size={17}/></button></div>
      <div className="sx-chat-theme-grid">{THEMES.map(item => <button key={item.id} type="button" className={"sx-chat-theme-choice " + (themeId === item.id && !hasWallpaper ? "selected" : "")} onClick={() => {setThemeId(item.id);clearWallpaper();}}><span style={{background:item.background}}/><strong>{item.name}</strong><small>{item.description}</small>{themeId === item.id && !hasWallpaper && <Check size={14}/>}</button>)}</div>
      <div className="sx-chat-wallpaper-row"><div><strong>Use your own wallpaper</strong><small>Choose a movie wallpaper you are authorized to use. Original file stays on this device.</small></div><button type="button" onClick={() => inputRef.current?.click()}><ImagePlus size={15}/> Upload</button><input ref={inputRef} type="file" accept="image/*" hidden onChange={e => {chooseWallpaper(e.target.files?.[0]);e.currentTarget.value="";}}/></div>
      {hasWallpaper && <div className="sx-chat-wallpaper-controls"><label>Image display<select value={fit} onChange={e => setFit(e.target.value as "contain" | "cover")}><option value="contain">Fit — show full artwork</option><option value="cover">Fill — crop edges</option></select></label><button type="button" onClick={clearWallpaper}>Remove wallpaper</button></div>}
      {notice && <p className="sx-chat-theme-notice">{notice}</p>}
      <div className="sx-chat-theme-foot"><Sparkles size={14}/> Wallpapers are stored locally in this browser, not uploaded to SOCIALX.</div>
    </section>}
    <div className={"sx-chat-themed-surface " + (focusMode ? "focus-mode" : "")} style={surfaceStyle}>{children}</div>
  </div>;
}
