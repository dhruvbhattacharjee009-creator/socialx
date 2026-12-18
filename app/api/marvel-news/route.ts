import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const revalidate = 600;

type Category = "All" | "Movies & TV" | "Comics" | "Games";
type Story = { id: string; title: string; url: string; source: string; publishedAt: string | null; category: Exclude<Category,"All">; description: string };

const queries: Record<Exclude<Category,"All">, string> = {
  "Movies & TV": '(Marvel Studios OR MCU OR Marvel movie OR Marvel television) news',
  Comics: '(Marvel Comics OR Marvel comic book) news',
  Games: '(Marvel video game OR Marvel Rivals OR Marvel game) news',
};

function decodeXml(value: string) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g,"&").replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'")
    .replace(/&lt;/g,"<").replace(/&gt;/g,">").trim();
}
function tag(block: string, name: string) {
  const match = block.match(new RegExp("<"+name+"(?:\\s[^>]*)?>([\\s\\S]*?)</"+name+">","i"));
  return match ? decodeXml(match[1].replace(/<[^>]+>/g," ")) : "";
}
function safeUrl(value: string) {
  try { const u = new URL(value); return u.protocol === "https:" ? u.toString() : null; } catch { return null; }
}
async function fetchCategory(category: Exclude<Category,"All">): Promise<Story[]> {
  const url = "https://news.google.com/rss/search?q="+encodeURIComponent(queries[category])+"&hl=en-US&gl=US&ceid=US:en";
  const response = await fetch(url, { headers: { "User-Agent": "SOCIALX-Marvel-News/1.0", Accept: "application/rss+xml, application/xml, text/xml" }, next: { revalidate: 600 }, signal: AbortSignal.timeout(9000) });
  if (!response.ok) throw new Error("News feed unavailable ("+response.status+")");
  const xml = await response.text();
  return [...xml.matchAll(/<item(?:\\s[^>]*)?>([\\s\\S]*?)<\\/item>/gi)].slice(0,12).map((match,index) => {
    const block = match[1], title = tag(block,"title"), link = safeUrl(tag(block,"link")), source = tag(block,"source") || "Google News";
    const dateText = tag(block,"pubDate"), parsedDate = dateText ? new Date(dateText) : null;
    if (!title || !link) return null;
    return { id: category.toLowerCase().replace(/[^a-z]+/g,"-")+"-"+index+"-"+encodeURIComponent(title.slice(0,36)), title, url: link, source, publishedAt: parsedDate && !Number.isNaN(parsedDate.getTime()) ? parsedDate.toISOString() : null, category, description: "Open the original report for the full story and context." } satisfies Story;
  }).filter((story): story is Story => story !== null);
}
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const requested = searchParams.get("category") || "All";
  const categories: Exclude<Category,"All">[] = requested === "All" ? ["Movies & TV","Comics","Games"] : (requested in queries ? [requested as Exclude<Category,"All">] : ["Movies & TV"]);
  const results = await Promise.allSettled(categories.map(fetchCategory));
  const stories = results.flatMap(result => result.status === "fulfilled" ? result.value : []).sort((a,b) => (b.publishedAt || "").localeCompare(a.publishedAt || ""));
  const failed = results.filter(result => result.status === "rejected").length;
  return NextResponse.json({ stories, updatedAt: new Date().toISOString(), partial: failed > 0 && stories.length > 0, message: stories.length ? undefined : "Marvel headlines are temporarily unavailable. Please try again shortly.", sources: ["Google News RSS","Original publishers"] }, { status: stories.length ? 200 : 503, headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } });
}
