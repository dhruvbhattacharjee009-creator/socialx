import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "SOCIALX — Your people. Your projects. Your next move.",
    short_name: "SOCIALX",
    description: "A social space for people, ideas, projects and meaningful connections.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "any",
    background_color: "#090910",
    theme_color: "#090910",
    categories: ["social", "education", "productivity"],
    icons: [
      { src: "/icons/socialx.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }
    ]
  };
}
