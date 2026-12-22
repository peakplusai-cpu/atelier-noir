/** Browser-only. Shrinks phone photos so they fit the upload request limit. */

const MAX_EDGE = 2400;
const TARGET_BYTES = 3.2 * 1024 * 1024;
const HARD_BYTES = 3.8 * 1024 * 1024;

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

export async function prepareUpload(file: File): Promise<File> {
  if (file.type === "image/gif" && file.size <= HARD_BYTES) return file;

  let source: ImageBitmap | HTMLImageElement;
  try {
    source = await decode(file);
  } catch {
    if (file.size <= HARD_BYTES) return file;
    throw new Error("這張圖太大或格式無法處理。請改存成 JPG 再上傳。");
  }

  const { width, height } = sizeOf(source);
  if (!width || !height) throw new Error("讀不到這張圖片。");
  const scale = Math.min(1, MAX_EDGE / Math.max(width, height));
  const alreadySmall = scale === 1 && file.size <= TARGET_BYTES && (file.type === "image/jpeg" || file.type === "image/png" || file.type === "image/webp");
  if (alreadySmall) {
    if ("close" in source) source.close();
    return file;
  }

  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("這台裝置無法處理圖片。");
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  if ("close" in source) source.close();

  let quality = 0.86;
  let blob = await canvasBlob(canvas, "image/jpeg", quality);
  while (blob.size > TARGET_BYTES && quality > 0.62) {
    quality -= 0.08;
    blob = await canvasBlob(canvas, "image/jpeg", quality);
  }
  if (blob.size > HARD_BYTES) throw new Error("壓縮後仍太大，請換一張圖或先縮小再上傳。");
  const base = file.name.replace(/\.[^.]+$/, "") || "photo";
  return new File([blob], `${base}.jpg`, { type: "image/jpeg" });
}

export async function postAdminImage(file: File): Promise<string> {
  const ready = await prepareUpload(file);
  const body = new FormData();
  body.append("file", ready, ready.name);
  let res: Response;
  try {
    res = await fetch("/api/upload", { method: "POST", body });
  } catch {
    throw new Error("上傳中斷，請檢查網路後再試。");
  }
  const json = (await res.json().catch(() => null)) as { url?: string; error?: string } | null;
  if (res.status === 413) throw new Error("圖片太大，請再試一次。");
  if (!res.ok || !json?.url) throw new Error(json?.error || "上傳失敗。");
  return json.url;
}
