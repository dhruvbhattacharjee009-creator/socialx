import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SOCIALX — Connect. Create. Build.",
    short_name: "SOCIALX",
    description: "A social space for people, ideas, projects and meaningful connections.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "portrait-primary",
    background_color: "#f5f2e9",
    theme_color: "#f5f2e9",
    categories: ["social", "education", "productivity"],
    icons: [
      { src: "/icons/socialx.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }
    ]
  };
}
