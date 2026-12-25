import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./socialx-interactions.css";
import PwaRegister from "./components/PwaRegister";

export const metadata: Metadata = {
  title: "SOCIALX — Connect. Create. Build.",
  description: "A social space for people, ideas, projects and meaningful connections.",
  applicationName: "SOCIALX",
  appleWebApp: { capable: true, statusBarStyle: "default", title: "SOCIALX" },
  formatDetection: { telephone: false },
};
export const viewport: Viewport = {
  themeColor: "#f5f2e9",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<PwaRegister /></body></html>;
}
