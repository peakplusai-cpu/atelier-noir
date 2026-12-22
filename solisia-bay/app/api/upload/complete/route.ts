import { apiJson } from "@/lib/api";
import { isStaff } from "@/lib/auth";
import { clientIpFrom, originAllowed, readJson } from "@/lib/guard";
import { imageContentType, safeUploadName, sniffImage } from "@/lib/images";
import { rateLimit } from "@/lib/rate-limit";
import { UPLOAD_BUCKET } from "@/lib/shop";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase";
import { isTempUploadName, MAX_UPLOAD_BYTES, UPLOAD_LIMIT_LABEL } from "@/lib/upload-limits";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function drop(path: string) {
  await supabaseAdmin().storage.from(UPLOAD_BUCKET).remove([path]);
}

export async function POST(request: Request) {
  if (!originAllowed(request)) return apiJson({ error: "unauthorized" }, 403);
  if (!(await isStaff())) return apiJson({ error: "unauthorized" }, 401);
  if (!rateLimit(`upload:${clientIpFrom(request.headers)}`, 80, 10 * 60 * 1000).ok) {
    return apiJson({ error: "上傳太頻繁，請稍後再試" }, 429);
  }
  if (!supabaseConfigured()) return apiJson({ error: "正式環境請先設定 Supabase 才能上傳圖片" }, 503);
  let body: unknown;
  try {
    body = await readJson(request, 2_000);
  } catch {
    return apiJson({ error: "請求無效。" }, 400);
  }
  const path = body && typeof body === "object" ? (body as { path?: unknown }).path : "";
  if (typeof path !== "string" || !isTempUploadName(path)) return apiJson({ error: "上傳無效。" }, 400);

  const db = supabaseAdmin();
  const { data, error } = await db.storage.from(UPLOAD_BUCKET).download(path);
  if (error || !data) return apiJson({ error: "上傳中斷，請再試一次。" }, 400);
  const buffer = Buffer.from(await data.arrayBuffer());
  if (buffer.length > MAX_UPLOAD_BYTES) {
    await drop(path);
    return apiJson({ error: `單張圖片請小於 ${UPLOAD_LIMIT_LABEL}。` }, 400);
  }
  const kind = sniffImage(buffer);
  if (!kind) {
    await drop(path);
    return apiJson({ error: "只接受 JPG、PNG、WebP、GIF。iPhone 照片請用 Safari 上傳，或先轉成 JPG。" }, 400);
  }
  const name = safeUploadName(kind, path.replace(/\.upload$/, ""));
  const stored = await db.storage.from(UPLOAD_BUCKET).upload(name, buffer, {
    contentType: imageContentType(kind),
    cacheControl: "31536000",
    upsert: false,
  });
  await drop(path);
  if (stored.error) return apiJson({ error: "上傳失敗。請確認已建立 solisia-uploads 儲存桶。" }, 500);
  return apiJson({ url: db.storage.from(UPLOAD_BUCKET).getPublicUrl(name).data.publicUrl });
}
