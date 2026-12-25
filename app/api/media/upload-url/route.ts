import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getSessionUser } from "@/lib/auth";

export const runtime = "nodejs";

const MIME_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "audio/webm": "webm",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
};

export async function POST(request: Request) {
  try {
    const user = await getSessionUser();
    if (!user) return NextResponse.json({ error: "Sign in before uploading media." }, { status: 401 });

    const body = await request.json();
    const contentType = typeof body.contentType === "string" ? body.contentType.toLowerCase() : "";
    const purpose = body.purpose;
    const size = Number(body.size);
    const ext = MIME_EXT[contentType];

    if (!ext) return NextResponse.json({ error: "Choose JPG, PNG, WebP, GIF, MP4 or WebM media." }, { status: 400 });
    if (!Number.isFinite(size) || size <= 0) return NextResponse.json({ error: "The selected file is empty." }, { status: 400 });
    if (!["avatar", "cover", "moment", "post", "voice"].includes(purpose)) return NextResponse.json({ error: "Invalid upload purpose." }, { status: 400 });
    const isVideo = contentType.startsWith("video/");
    const isAudio = contentType.startsWith("audio/");
    if (purpose === "voice" && !isAudio) return NextResponse.json({ error: "Voice messages must be audio." }, { status: 400 });
    if (purpose !== "voice" && isAudio) return NextResponse.json({ error: "Audio files are only accepted as voice messages." }, { status: 400 });
    if (!["moment", "post"].includes(purpose) && isVideo) return NextResponse.json({ error: "Profile photos and covers must be images." }, { status: 400 });
    const maxBytes = purpose === "voice" ? 8 * 1024 * 1024 : (purpose === "moment" || purpose === "post") && isVideo ? 25 * 1024 * 1024 : purpose === "cover" ? 10 * 1024 * 1024 : purpose === "moment" || purpose === "post" ? 25 * 1024 * 1024 : 8 * 1024 * 1024;
    if (size > maxBytes) return NextResponse.json({ error: "File is too large for this upload." }, { status: 413 });

    const bucket = process.env.SOCIALX_MEDIA_BUCKET;
    const endpoint = process.env.AWS_ENDPOINT_URL_S3;
    const region = process.env.AWS_REGION;
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
    if (!bucket || !endpoint || !region || !accessKeyId || !secretAccessKey)
      return NextResponse.json({ error: "Media storage is not configured yet." }, { status: 503 });

    const folder = purpose === "voice" ? "voice" : purpose === "moment" ? "moments" : purpose === "post" ? "posts" : purpose === "avatar" ? "avatars" : "covers";
    const key = `${folder}/${user.id}/${randomUUID()}.${ext}`;
    const s3 = new S3Client({
      region,
      endpoint,
      forcePathStyle: true,
      credentials: { accessKeyId, secretAccessKey },
    });
    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    });
    const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });
    const publicUrl = `${endpoint.replace(/\/$/, "")}/${bucket}/${key.split("/").map(encodeURIComponent).join("/")}`;
    return NextResponse.json({ uploadUrl, publicUrl, key, method: "PUT", headers: { "Content-Type": contentType, "Cache-Control": "public, max-age=31536000, immutable" }, expiresIn: 300 });
  } catch {
    return NextResponse.json({ error: "Unable to prepare this upload." }, { status: 500 });
  }
}
