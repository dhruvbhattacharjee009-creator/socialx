import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 600;

type Story = { id: string; title: string; url: string; source: string; description: string; publishedAt?: string; score?: number; topic: string };

function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}

async function hackerNews(): Promise<Story[]> {
  const idsResponse = await fetch("https://hacker-news.firebaseio.com/v0/topstories.json", { next: { revalidate: 600 }, signal: AbortSignal.timeout(8000) });
  if (!idsResponse.ok) throw new Error("Hacker News unavailable");
  const ids = (await idsResponse.json() as number[]).slice(0, 18);
  const items = await Promise.all(ids.map(async id => {
    try {
      const response = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, { next: { revalidate: 600 }, signal: AbortSignal.timeout(6000) });
      if (!response.ok) return null;
      const item = await response.json();
      const safeUrl = safeHttpUrl(item?.url);
      if (!item?.title || !safeUrl || item.dead || item.deleted) return null;
      return { id: `hn-${id}`, title: String(item.title).slice(0, 240), url: safeUrl, source: "Hacker News", description: `Community discussion with ${Number(item.descendants || 0)} comments and ${Number(item.score || 0)} points.`, publishedAt: item.time ? new Date(item.time * 1000).toISOString() : undefined, score: Number(item.score || 0), topic: "Technology" } satisfies Story;
    } catch { return null; }
  }));
  return items.filter((item): item is NonNullable<typeof item> => item !== null) as Story[];
}

async function githubProjects(): Promise<Story[]> {
  const response = await fetch("https://api.github.com/search/repositories?q=stars:%3E1000&sort=updated&order=desc&per_page=12", {
    headers: { Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
    next: { revalidate: 600 }, signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) throw new Error("GitHub unavailable");
  const data = await response.json();
  return (data.items || []).slice(0, 12).map((repo: any) => ({
    id: `gh-${repo.id}`, title: String(repo.full_name || "Open-source project").slice(0, 240),
    url: String(repo.html_url), source: "GitHub", description: String(repo.description || "Public open-source repository.") .slice(0, 420),
    publishedAt: repo.updated_at, score: Number(repo.stargazers_count || 0), topic: "Open source",
  }));
}

export async function GET() {
  const [hn, gh] = await Promise.allSettled([hackerNews(), githubProjects()]);
  const stories = [
    ...(hn.status === "fulfilled" ? hn.value : []),
    ...(gh.status === "fulfilled" ? gh.value : []),
  ].sort((a, b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
  return NextResponse.json({
    stories,
    sources: { hackerNews: hn.status === "fulfilled", github: gh.status === "fulfilled" },
    updatedAt: new Date().toISOString(),
    message: stories.length ? undefined : "Hacker News and GitHub are temporarily unavailable. Please retry shortly.",
    errors: {
      hackerNews: hn.status === "rejected" ? String(hn.reason?.message || "Source request failed") : undefined,
      github: gh.status === "rejected" ? String(gh.reason?.message || "Source request failed") : undefined,
    },
  }, { status: stories.length ? 200 : 503, headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}
