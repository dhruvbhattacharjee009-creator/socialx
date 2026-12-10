"use client";
import { useEffect, useState } from "react";
import { Bell, X } from "lucide-react";

type Notification = {
  id: string;
  type: string;
  read_at: string | null;
  created_at: string;
  actor_name: string;
  actor_username: string;
};

export default function NotificationsCenter({ signedIn, onRequireAuth }: { signedIn: boolean; onRequireAuth: () => void }) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function refreshUnread() {
    if (!signedIn) { setUnread(0); return; }
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      if (!response.ok) return;
      const data = await response.json();
      setUnread(data.unread || 0);
      if (open) setItems(data.notifications || []);
    } catch {}
  }

  useEffect(() => {
    refreshUnread();
    if (!signedIn) return;
    const timer = window.setInterval(refreshUnread, 60000);
    return () => window.clearInterval(timer);
  }, [signedIn, open]);

  async function show() {
    if (!signedIn) {
      onRequireAuth();
      return;
    }
    setOpen(true);
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/notifications", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load notifications.");
      setItems(data.notifications || []);
      setUnread(data.unread || 0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  }

  async function markOneRead(id: string) {
    try {
      const response = await fetch("/api/notifications", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update notification.");
      setItems(old => old.map(item => item.id === id ? { ...item, read_at: new Date().toISOString() } : item));
      setUnread(value => Math.max(0, value - 1));
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to update notification."); }
  }

  async function markAllRead() {
    try {
      const response = await fetch("/api/notifications", { method: "PATCH" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to update notifications.");
      setItems(old => old.map(item => ({ ...item, read_at: item.read_at || new Date().toISOString() })));
      setUnread(0);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to update notifications.");
    }
  }

  function messageFor(type: string) {
    const messages: Record<string, string> = {
      follow: "started following you",
      like: "appreciated your post",
      comment: "commented on your post",
      message: "sent you a message",
      community_invite: "invited you to a Circle",
      event: "shared an update with you",
    };
    return messages[type] || "interacted with you";
  }

  return <>
    <button className="icon-button notification-button" onClick={show} aria-label="Open notifications">
      <Bell />{unread > 0 && <i />}
    </button>
    {open && <div className="modal-backdrop notification-backdrop" onClick={() => setOpen(false)}>
      <section className="composer-modal notification-center" onClick={event => event.stopPropagation()}>
        <div className="modal-head">
          <div><span className="section-kicker">YOUR SOCIALX ACTIVITY</span><h2>Notifications {unread > 0 && <span className="notification-count">{unread} new</span>}</h2></div>
          <button className="icon-button" onClick={() => setOpen(false)} aria-label="Close notifications"><X /></button>
        </div>
        <div className="notification-toolbar"><span>Updates from your network</span><button disabled={!unread} onClick={markAllRead}>Mark all as read</button></div>
        <div className="notification-list">
          {loading && <div className="notification-empty">Loading your activity…</div>}
          {error && <div className="notification-error">{error}</div>}
          {!loading && !error && items.map(item => <article className={item.read_at ? "notification-item" : "notification-item unread"} key={item.id}>
            <div className="notification-avatar">{(item.actor_name || "S").slice(0, 1).toUpperCase()}</div>
            <div className="notification-copy"><p><strong>{item.actor_name}</strong> {messageFor(item.type)}.</p><small>@{item.actor_username} · {new Date(item.created_at).toLocaleString()}</small></div>
            {!item.read_at && <button className="notification-mark-one" onClick={() => markOneRead(item.id)} aria-label="Mark notification as read">Mark read</button>}
            {!item.read_at && <span className="notification-unread-dot" />}
          </article>)}
          {!loading && !error && !items.length && <div className="notification-empty"><Bell size={24} /><strong>You're all caught up.</strong><span>When people interact with you, updates will appear here.</span></div>}
        </div>
      </section>
    </div>}
  </>;
}
