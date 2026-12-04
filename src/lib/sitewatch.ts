import ipaddr from "ipaddr.js";

// Exact origins only. Never populate this list from user input or editable DNS.
export const APPROVED_ORIGINS = [
  "https://example.com",
  "https://vercel.com",
  "https://www.cloudflare.com",
] as const;
export const SCAN_TIMEOUT_MS = 10_000;
export const SCANS_PER_MINUTE = 5;

export function validateScanUrl(input: string): URL {
  const text = input.trim();
  if (!text || text.length > 2048) throw new Error("Enter a valid website URL.");
  let url: URL;
  try { url = new URL(text.includes("://") ? text : `https://${text}`); }
  catch { throw new Error("Enter a valid website URL, such as https://example.com."); }
  if (url.username || url.password || url.port || url.search || url.hash || url.pathname !== "/") {
    throw new Error("Scan a website's homepage without credentials, ports, query strings, or fragments.");
  }
  if (!(APPROVED_ORIGINS as readonly string[]).includes(url.origin)) {
    throw new Error("This domain is not approved. Choose example.com, vercel.com, or www.cloudflare.com.");
  }
  return url;
}

export function isPublicAddress(address: string): boolean {
  try {
    // IPv4-mapped IPv6 addresses must be classified as their IPv4 address.
    return ipaddr.process(address).range() === "unicast";
  } catch { return false; }
}

export const SECURITY_HEADERS = [
  { name: "strict-transport-security", label: "Strict Transport Security" },
  { name: "content-security-policy", label: "Content Security Policy" },
  { name: "x-content-type-options", label: "Content Type Options" },
  { name: "x-frame-options", label: "Frame Protection" },
  { name: "referrer-policy", label: "Referrer Policy" },
  { name: "permissions-policy", label: "Permissions Policy" },
] as const;

export type ScanResult = {
  url: string;
  status: number;
  responseTimeMs: number;
  https: boolean;
  checkedAt: string;
  headers: { name: string; label: string; value: string | null }[];
  redirectBlocked: boolean;
};
export type ScanReply = { ok: true; result: ScanResult } | { ok: false; error: string };