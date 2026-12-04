import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { validateScanUrl, type ScanReply } from "./sitewatch";

export const scanWebsite = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ url: z.string().min(1).max(2048) }).parse(input))
  .handler(async ({ data, context }): Promise<ScanReply> => {
    setResponseHeader("Cache-Control", "no-store");
    try { validateScanUrl(data.url); }
    catch (error) { return { ok: false, error: error instanceof Error ? error.message : "Invalid URL." }; }
    const { data: allowed, error } = await context.supabase.rpc("consume_sitewatch_scan");
    // Fail closed: no request leaves the server when quota storage is unavailable.
    if (error) return { ok: false, error: "Scan limits could not be verified. Please try again later." };
    if (!allowed) return { ok: false, error: "You've reached five scans per minute. Wait one minute before scanning again." };
    const { performWebsiteScan } = await import("./sitewatch.server");
    return performWebsiteScan(data.url);
  });