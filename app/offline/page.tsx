import Link from "next/link";
export default function OfflinePage() {
  return <main className="offline-page">
    <div className="offline-mark">S<span>X</span></div>
    <p className="section-kicker">SOCIALX · OFFLINE</p>
    <h1>You’re temporarily offline.</h1>
    <p>Your private feed and messages are not stored on this device. Reconnect to the internet to safely load your SOCIALX space.</p>
    <Link href="/">Try again</Link>
  </main>;
}
