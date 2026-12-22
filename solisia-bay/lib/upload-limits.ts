/** Staff photo uploads. The file goes straight to storage, so this is not capped by the 4.5MB function body limit. */
export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

export const UPLOAD_LIMIT_LABEL = "25MB";

const TEMP_NAME = /^[a-z0-9]+-[a-f0-9]+\.upload$/;

export function tempUploadName(id: string): string {
  return `${id}.upload`;
}

export function isTempUploadName(name: string): boolean {
  return TEMP_NAME.test(name);
}

export function isSignedUploadUrl(url: string, storageOrigin: string): boolean {
  if (!storageOrigin) return false;
  try {
    const parsed = new URL(url);
    return parsed.origin === storageOrigin && parsed.pathname.startsWith("/storage/v1/object/upload/sign/solisia-uploads/");
  } catch {
    return false;
  }
}
