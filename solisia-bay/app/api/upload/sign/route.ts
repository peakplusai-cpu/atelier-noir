import { randomBytes } from "crypto";
import { apiJson } from "@/lib/api";
import { isStaff } from "@/lib/auth";
import { clientIpFrom, originAllowed, readJson } from "@/lib/guard";
import { rateLimit } from "@/lib/rate-limit";
import { UPLOAD_BUCKET } from "@/lib/shop";
import { supabaseAdmin, supabaseConfigured } from "@/lib/supabase";
import { MAX_UPLOAD_BYTES, tempUploadName, UPLOAD_LIMIT_LABEL } from "@/lib/upload-limits";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!originAllowed(request)) return apiJson({ error: "unauthorized" }, 403);
  if (!(await isStaff())) return apiJson({ error: "unauthorized" }, 401);
  if (!rateLimit(`upload:${clientIpFrom(request.headers)}`, 80, 10 * 60 * 1000).ok) {
    return apiJson({ error: "上傳太頻繁，請稍後再試" }, 429);
  }
  let body: unknown;
  try {
    body = await readJson(request, 2_000);
  } catch {
    return apiJson({ error: "請求無效。" }, 400);
  }
  const size = body && typeof body === "object" ? Number((body as { size?: unknown }).size) : NaN;
  if (!Number.isFinite(size) || size <= 0) return apiJson({ error: "缺少圖片" }, 400);
  if (size > MAX_UPLOAD_BYTES) return apiJson({ error: `單張圖片請小於 ${UPLOAD_LIMIT_LABEL}。` }, 400);
  if (!supabaseConfigured()) {
    if (process.env.VERCEL) return apiJson({ error: "正式環境請先設定 Supabase 才能上傳圖片" }, 503);
    return apiJson({ mode: "local" });
  }
  const path = tempUploadName(`${Date.now().toString(36)}-${randomBytes(4).toString("hex")}`);
  const { data, error } = await supabaseAdmin().storage.from(UPLOAD_BUCKET).createSignedUploadUrl(path);
  if (error || !data?.signedUrl) return apiJson({ error: "上傳失敗。請確認已建立 solisia-uploads 儲存桶。" }, 500);
  return apiJson({ mode: "direct", path, signedUrl: data.signedUrl });
}
