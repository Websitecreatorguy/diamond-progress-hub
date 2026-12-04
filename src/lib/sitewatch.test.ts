import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { APPROVED_ORIGINS, isPublicAddress, SCANS_PER_MINUTE, SCAN_TIMEOUT_MS, validateScanUrl } from "./sitewatch";
import { performWebsiteScan } from "./sitewatch.server";

describe("SiteWatch network boundaries", () => {
  it.each(APPROVED_ORIGINS)("accepts the exact approved origin %s", (origin) => { expect(validateScanUrl(origin).origin).toBe(origin); });
  it.each(["http://example.com", "http://localhost", "http://127.0.0.1", "https://10.0.0.1", "https://[::1]", "https://169.254.169.254", "https://example.com.evil.com", "https://evil.com", "https://example.com:8443", "https://user:pass@example.com", "https://example.com/?url=http://localhost", "https://example.com/path", "https://example.com/#secret", "file:///etc/passwd", "https://2130706433"])("blocks unsafe or unapproved URL %s", (url) => { expect(() => validateScanUrl(url)).toThrow(); });
  it.each(["127.0.0.1", "10.1.1.1", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0", "224.0.0.1", "192.0.2.1", "198.51.100.1", "203.0.113.1", "::1", "::", "fc00::1", "fe80::1", "ff02::1", "2001:db8::1", "::ffff:127.0.0.1"])("rejects nonpublic address %s", (ip) => { expect(isPublicAddress(ip)).toBe(false); });
  it("accepts public IPv4 and IPv6", () => { expect(isPublicAddress("1.1.1.1")).toBe(true); expect(isPublicAddress("2606:4700:4700::1111")).toBe(true); });
});

function mockNetwork(status = 200, address = "1.1.1.1") {
  return vi.fn<typeof fetch>().mockImplementation(async (input) => {
    if (String(input).includes("/dns-query?")) return Response.json({ Status: 0, Answer: [{ type: 1, data: address }] });
    return new Response(null, { status, headers: { "x-content-type-options": "nosniff", ...(status === 302 ? { location: "http://127.0.0.1/admin" } : {}) } });
  });
}
describe("SiteWatch real-response processing", () => {
  it("reports measured status, HTTPS, and received header values", async () => {
    const network = mockNetwork(503);
    const reply = await performWebsiteScan("example.com", network);
    expect(reply.ok).toBe(true);
    if (!reply.ok) throw new Error(reply.error);
    expect(reply.result.status).toBe(503);
    expect(reply.result.https).toBe(true);
    expect(reply.result.responseTimeMs).toBeGreaterThanOrEqual(0);
    expect(reply.result.headers.find((header) => header.name === "x-content-type-options")?.value).toBe("nosniff");
    expect(reply.result.headers.find((header) => header.name === "content-security-policy")?.value).toBeNull();
  });
  it("never follows redirects, including redirects into private networks", async () => {
    const network = mockNetwork(302);
    const reply = await performWebsiteScan("https://example.com", network);
    expect(reply.ok && reply.result.redirectBlocked).toBe(true);
    expect(network).toHaveBeenCalledTimes(3);
    expect(network.mock.calls[2]?.[1]?.redirect).toBe("manual");
  });
  it("blocks private DNS before requesting the target", async () => {
    const network = mockNetwork(200, "10.0.0.1");
    const reply = await performWebsiteScan("example.com", network);
    expect(reply.ok).toBe(false);
    expect(network).toHaveBeenCalledTimes(2);
  });
  it("makes zero network requests for unapproved domains", async () => {
    const network = mockNetwork();
    expect((await performWebsiteScan("evil.com", network)).ok).toBe(false);
    expect(network).not.toHaveBeenCalled();
  });
  it("returns a clear unreachable error instead of fabricated results", async () => {
    const reply = await performWebsiteScan("example.com", vi.fn().mockRejectedValue(new Error("network")));
    expect(reply).toEqual({ ok: false, error: "The website could not be reached. Its DNS, network connection, or HTTPS certificate may be unavailable." });
  });
  it("stops the scan after the required ten-second timeout", async () => {
    vi.useFakeTimers();
    try {
      const network = vi.fn<typeof fetch>().mockImplementation((_input, init) => new Promise((_resolve, reject) => { init?.signal?.addEventListener("abort", () => reject(new Error("aborted"))); }));
      const pending = performWebsiteScan("example.com", network);
      await vi.advanceTimersByTimeAsync(10_000);
      expect(await pending).toEqual({ ok: false, error: "The website did not respond within 10 seconds. Please try again later." });
      expect(SCAN_TIMEOUT_MS).toBe(10_000);
    } finally { vi.useRealTimers(); }
  });
  it("enforces the approved five-per-minute quota atomically in the database", () => {
    expect(SCANS_PER_MINUTE).toBe(5);
    const migration = readFileSync(new URL("../../drizzle/migrations/0002_sitewatch_scan_limits.sql", import.meta.url), "utf8");
    expect(migration).toContain("ON CONFLICT (user_id) DO UPDATE");
    expect(migration).toContain("OR limits.scan_count < 5");
    expect(migration).toContain("now() - interval '1 minute'");
    expect(migration).toContain("REVOKE ALL ON FUNCTION public.consume_sitewatch_scan() FROM PUBLIC, anon");
    expect(migration).toContain("VALUES (auth.uid(), now(), 1)");
  });
});