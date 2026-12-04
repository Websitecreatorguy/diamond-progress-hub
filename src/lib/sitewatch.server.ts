import { isPublicAddress, SCAN_TIMEOUT_MS, SECURITY_HEADERS, validateScanUrl, type ScanReply } from "./sitewatch";

type DnsReply = { Status?: number; Answer?: { type: number; data: string }[] };

export async function performWebsiteScan(input: string, request: typeof fetch = fetch): Promise<ScanReply> {
  let url: URL;
  try { url = validateScanUrl(input); }
  catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Invalid website URL." }; }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SCAN_TIMEOUT_MS);
  try {
    // Defense in depth only: fetch cannot pin resolved IPs. Arbitrary domains
    // are therefore forbidden, even if a preliminary DNS lookup is public.
    const replies = await Promise.all(["A", "AAAA"].map(async (type) => {
      const dns = await request(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(url.hostname)}&type=${type}`, {
        headers: { accept: "application/dns-json" }, redirect: "manual", signal: controller.signal,
      });
      if (!dns.ok) throw new Error("dns");
      const reply = await dns.json() as DnsReply;
      if (reply.Status !== 0) throw new Error("dns");
      return reply.Answer ?? [];
    }));
    const addresses = replies.flat().filter((record) => record.type === 1 || record.type === 28);
    if (!addresses.length || addresses.some((record) => !isPublicAddress(record.data))) {
      return { ok: false, error: "Scan blocked: the domain does not resolve exclusively to public network addresses." };
    }
    const started = performance.now();
    const response = await request(url.href, {
      method: "GET", redirect: "manual", signal: controller.signal,
      headers: { "User-Agent": "Diamond-SiteWatch/1.0", Accept: "text/html" },
      credentials: "omit", cache: "no-store",
    });
    const responseTimeMs = Math.max(0, Math.round(performance.now() - started));
    const result = {
      url: url.href, status: response.status, responseTimeMs,
      https: url.protocol === "https:", checkedAt: new Date().toISOString(),
      headers: SECURITY_HEADERS.map(({ name, label }) => ({ name, label, value: response.headers.get(name)?.slice(0, 4096) ?? null })),
      redirectBlocked: response.status >= 300 && response.status < 400,
    };
    await response.body?.cancel();
    return { ok: true, result };
  } catch {
    return { ok: false, error: controller.signal.aborted
      ? "The website did not respond within 10 seconds. Please try again later."
      : "The website could not be reached. Its DNS, network connection, or HTTPS certificate may be unavailable." };
  } finally { clearTimeout(timer); }
}