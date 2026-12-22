/** Browser-only. Phone photos upload as-is, up to the staff limit. HEIC is converted when the browser can read it. */

import { isSignedUploadUrl, MAX_UPLOAD_BYTES, UPLOAD_LIMIT_LABEL } from "@/lib/upload-limits";

const STORAGE_ORIGIN = "https://wgrwwuyxhdyakchuiubi.supabase.co";

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode"))), type, quality);
  });
}

async function decode(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file);
    } catch {
      /* fall through to HTMLImageElement */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

function sizeOf(source: ImageBitmap | HTMLImageElement): { width: number; height: number } {
  if ("naturalWidth" in source) return { width: source.naturalWidth, height: source.naturalHeight };
  return { width: source.width, height: source.height };
}

function looksHeic(file: File): boolean {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return type === "image/heic" || type === "image/heif" || name.endsWith(".heic") || name.endsWith(".heif");
}

async function jpegFrom(file: File): Promise<File> {
  const source = await decode(file);
  const { width, height } = sizeOf(source);
  if (!width || !height) throw new Error("讀不到這張圖片。");
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("這台裝置無法處理圖片。");
  ctx.drawImage(source, 0, 0);
  if ("close" in source) source.close();
  const blob = await canvasBlob(canvas, "image/jpeg", 0.92);
  const base = file.name.replace(/\.[^.]+$/, "") || "photo";
  return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
}

async function readJson(res: Response): Promise<{ url?: string; error?: string; mode?: string; path?: string; signedUrl?: string } | null> {
  return (await res.json().catch(() => null)) as { url?: string; error?: string; mode?: string; path?: string; signedUrl?: string } | null;
}

async function postLocal(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file, file.name);
  let res: Response;
  try {
    res = await fetch("/api/upload", { method: "POST", body, signal: AbortSignal.timeout(180_000) });
  } catch {
    throw new Error("上傳中斷，請檢查網路後再試。");
  }
  const json = await readJson(res);
  if (!res.ok || !json?.url) throw new Error(json?.error || "上傳失敗。");
  return json.url;
}

export async function prepareUpload(file: File): Promise<File> {
  if (file.size > MAX_UPLOAD_BYTES) throw new Error(`單張圖片請小於 ${UPLOAD_LIMIT_LABEL}。`);
  if (!looksHeic(file)) return file;
  try {
    const jpeg = await jpegFrom(file);
    if (jpeg.size > MAX_UPLOAD_BYTES) throw new Error(`單張圖片請小於 ${UPLOAD_LIMIT_LABEL}。`);
    return jpeg;
  } catch (err) {
    if (err instanceof Error && err.message.includes(UPLOAD_LIMIT_LABEL)) throw err;
    throw new Error("這張 HEIC 照片這台瀏覽器讀不到。請用 iPhone 的 Safari 上傳，或先轉成 JPG。");
  }
}

export async function postAdminImage(file: File): Promise<string> {
  const ready = await prepareUpload(file);
  let signed: Response;
  try {
    signed = await fetch("/api/upload/sign", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ size: ready.size }),
      signal: AbortSignal.timeout(30_000),
    });
  } catch {
    throw new Error("上傳中斷，請檢查網路後再試。");
  }
  const ticket = await readJson(signed);
  if (signed.status === 503 && ticket?.mode !== "direct") {
    if (ticket?.error) throw new Error(ticket.error);
  }
  if (!signed.ok) throw new Error(ticket?.error || "上傳失敗。");
  if (ticket?.mode === "local") return postLocal(ready);
  if (ticket?.mode !== "direct" || !ticket.path || !ticket.signedUrl || !isSignedUploadUrl(ticket.signedUrl, STORAGE_ORIGIN)) {
    throw new Error("上傳失敗。");
  }

  const payload = new FormData();
  payload.append("cacheControl", "31536000");
  payload.append("", ready, ready.name);
  let put: Response;
  try {
    put = await fetch(ticket.signedUrl, {
      method: "PUT",
      headers: { "x-upsert": "false" },
      body: payload,
      signal: AbortSignal.timeout(180_000),
    });
  } catch {
    throw new Error("上傳中斷，請檢查網路後再試。");
  }
  if (!put.ok) throw new Error("圖片沒有傳上去，請再試一次。");

  let done: Response;
  try {
    done = await fetch("/api/upload/complete", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ path: ticket.path }),
      signal: AbortSignal.timeout(60_000),
    });
  } catch {
    throw new Error("上傳中斷，請檢查網路後再試。");
  }
  const json = await readJson(done);
  if (!done.ok || !json?.url) throw new Error(json?.error || "上傳失敗。");
  return json.url;
}
