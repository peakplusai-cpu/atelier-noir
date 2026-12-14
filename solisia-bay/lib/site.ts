export const SITE = {
  name: "CLACK",
  currency: "TWD",
  freeShippingThreshold: 120,
  flatShipping: 12,
  returnDays: 30,
  email: "leegiant0211@gmail.com",
  // Drop real campaign media into /public and set these to switch the hero from the art-directed scene to photography/video.
  heroImage: "",
  heroVideo: "",
} as const;

/** Store settings email when it is set, otherwise the CLACK contact address. */
export function contactEmail(email?: string | null): string {
  const value = typeof email === "string" ? email.trim() : "";
  return value || SITE.email;
}

export function siteOrigin(): string {
  const explicit = process.env.SITE_ORIGIN;
  if (explicit) return explicit.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return "http://localhost:3200";
}
