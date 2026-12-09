import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SOCIALX — Your Campus. Your World.",
  description: "The private social space for your campus community.",
  applicationName: "SOCIALX",
};
export const viewport: Viewport = { themeColor: "#10110f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
