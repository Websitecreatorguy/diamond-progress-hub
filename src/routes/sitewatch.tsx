import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type FormEvent } from "react";
import { Activity, ArrowLeft, ArrowUpRight, Check, Circle, Clock3, Globe2, Loader2, LockKeyhole, Radar, Search, ShieldCheck, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSession } from "@/hooks/use-session";
import { scanWebsite } from "@/lib/sitewatch.functions";
import { APPROVED_ORIGINS, type ScanResult } from "@/lib/sitewatch";
import { buildHead } from "@/lib/seo-head";

export const Route = createFileRoute("/sitewatch")({
  head: () => buildHead({
    title: "Diamond SiteWatch — Know Your Website's Health",
    description: "Check real HTTP status, server response time, HTTPS, and security headers for approved websites with Diamond SiteWatch.",
    path: "/sitewatch",
  }),
  component: SiteWatchPage,
});

function SiteWatchPage() {
  const { user, loading: sessionLoading } = useSession();
  const scan = useServerFn(scanWebsite);
  const [url, setUrl] = useState("");
  const [result, setResult] = useState<ScanResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const present = result?.headers.filter((header) => header.value).length ?? 0;
  const healthy = result && result.status >= 200 && result.status < 300;

  async function handleScan(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setNeedsSignIn(false);
    if (!user) {
      setNeedsSignIn(true);
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const reply = await scan({ data: { url } });
      if (reply.ok) setResult(reply.result);
      else setError(reply.error);
    } catch {
      setError("The scan could not be completed. Check your connection and sign-in, then try again.");
    } finally { setBusy(false); }
  }

  return (
    <div className="sitewatch-theme min-h-screen bg-background text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex min-h-20 max-w-6xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link to="/sitewatch" className="flex items-center gap-3" aria-label="Diamond SiteWatch home">
            <div className="grid size-10 place-items-center rounded-lg border border-primary/40 bg-primary/10 text-primary"><Activity className="size-6" /></div>
            <div><div className="text-xs text-muted-foreground">DIAMOND</div><div className="text-xl font-semibold">SiteWatch<span className="text-primary">.</span></div></div>
          </Link>
          <Button asChild variant="ghost" size="sm"><Link to="/"><ArrowLeft /> Diamond Development</Link></Button>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-16 pt-10 sm:px-8 sm:pt-16">
        <div className="mb-5 flex items-center gap-2 text-xs font-medium text-muted-foreground"><span className="size-1.5 rounded-full bg-primary" /> ON-DEMAND WEBSITE CHECKS</div>
        <h1 className="max-w-3xl text-4xl font-semibold leading-tight sm:text-5xl">Know Your Website's Health.</h1>
        <p className="mt-4 text-base text-muted-foreground sm:text-lg">Monitor performance, availability and security in seconds.</p>

        <form onSubmit={handleScan} className="mt-9">
          <label htmlFor="website-url" className="mb-2 block text-sm font-medium">Website URL</label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1"><Search className="absolute left-4 top-4 size-5 text-muted-foreground" /><input id="website-url" type="text" inputMode="url" autoComplete="url" spellCheck={false} required maxLength={2048} value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com" disabled={busy} className="h-14 w-full min-w-0 rounded-lg border border-input bg-card pl-12 pr-4 text-base outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-2 focus:ring-ring/20 disabled:opacity-60" /></div>
            <Button type="submit" disabled={busy || sessionLoading} className="h-14 px-7 text-base">{busy ? <Loader2 className="motion-safe:animate-spin" /> : <Radar />}{busy ? "Scanning website…" : "Scan Website"}</Button>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground">
            <div className="flex items-center gap-2"><LockKeyhole className="size-3.5" /> Approved domains only · 5 scans per minute per account</div>
            <label className="flex items-center gap-2">Approved sites<select aria-label="Choose approved website" value={APPROVED_ORIGINS.includes(url as typeof APPROVED_ORIGINS[number]) ? url : ""} disabled={busy} onChange={(event) => { if (event.target.value) setUrl(event.target.value); }} className="max-w-48 rounded border border-input bg-background px-2 py-1 text-foreground"><option value="">Choose a website</option>{APPROVED_ORIGINS.map((origin) => <option key={origin} value={origin}>{new URL(origin).hostname}</option>)}</select></label>
          </div>
        </form>

        {needsSignIn && <div role="status" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-primary/40 bg-primary/10 p-4 text-sm"><span>Sign in to run a real website scan.</span><Button asChild size="sm"><Link to="/auth">Sign in <ArrowUpRight /></Link></Button></div>}
        {error && <div role="alert" className="mt-5 flex items-start gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm"><TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" />{error}</div>}

        <section aria-label="Scan overview" aria-busy={busy} className="mt-12">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-medium">Website overview</h2><span className="flex items-center gap-2 text-xs text-muted-foreground">{busy ? <Loader2 className="size-3 motion-safe:animate-spin" /> : <Circle className="size-2" />}{busy ? "Checking live response" : result ? "Live scan completed" : "Awaiting first scan"}</span></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="HTTP status" icon={Globe2} value={result ? String(result.status) : "—"} detail={result ? result.redirectBlocked ? "Redirect not followed" : healthy ? "Website is reachable" : "Website returned an error" : "Not yet checked"} tone={result ? healthy ? "success" : "warning" : "muted"} />
            <Metric label="Server response" icon={Clock3} value={result ? `${result.responseTimeMs}` : "—"} unit={result ? "ms" : ""} detail="Time to response headers" />
            <Metric label="HTTPS" icon={LockKeyhole} value={result ? result.https ? "Detected" : "Not detected" : "—"} detail={result ? "HTTPS connection established" : "Not yet checked"} tone={result ? "success" : "muted"} />
            <Metric label="Security headers" icon={ShieldCheck} value={result ? `${present} / ${result.headers.length}` : "—"} detail={result ? `${result.headers.length - present} headers not detected` : "Not yet checked"} tone={result ? present === result.headers.length ? "success" : "warning" : "muted"} />
          </div>
        </section>

        <section className="mt-9 border-t border-border pt-7" aria-label="Security inspection">
          <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-base font-medium">Security inspection</h2><span className="text-xs text-muted-foreground">Response headers · Presence checks</span></div>
          {!result ? <div className="flex min-h-52 flex-col items-center justify-center gap-3 py-8 text-center"><Radar className={`size-10 text-primary ${busy ? "motion-safe:animate-pulse" : "opacity-60"}`} strokeWidth={1.3} /><p className="text-sm font-medium">{busy ? "Inspecting your website" : "No scan results yet"}</p><p className="max-w-sm text-xs text-muted-foreground">{busy ? "Checking DNS, HTTP response, and security headers…" : "Your website's latest response will appear here."}</p></div>
          : <>
            {result.redirectBlocked && <p role="status" className="mt-4 rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm">This site returned a redirect. SiteWatch did not follow it; these results describe the initial response only.</p>}
            <div className="mt-4 divide-y divide-border">{result.headers.map((header) => <div key={header.name} className="grid gap-2 py-4 sm:grid-cols-[240px_1fr_auto]"><div><div className="text-sm font-medium">{header.label}</div><div className="mt-1 break-all font-mono text-xs text-muted-foreground">{header.name}</div></div><div className="min-w-0 break-all text-xs leading-relaxed text-muted-foreground sm:py-1">{header.value ?? "Not included in the response"}</div><div className={`flex items-start gap-1.5 text-xs ${header.value ? "text-success" : "text-warning"}`}>{header.value ? <Check className="size-3.5" /> : <TriangleAlert className="size-3.5" />}{header.value ? "Present" : "Missing"}</div></div>)}</div>
            <div className="mt-5 flex flex-wrap justify-between gap-3 border-t border-border pt-4 font-mono text-xs text-muted-foreground"><span className="break-all">{result.url}</span><time dateTime={result.checkedAt}>{new Date(result.checkedAt).toLocaleString()}</time></div>
            <p className="mt-4 text-xs leading-relaxed text-muted-foreground">Header presence is not a full security audit. Response time is measured from the scan server, not your browser. No continuous monitoring is running.</p>
          </>}
        </section>
      </main>
      <footer className="border-t border-border"><div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-3 px-5 py-6 text-xs text-muted-foreground sm:px-8"><span>Diamond SiteWatch · By Diamond Development</span><span>Real responses. No simulated results.</span></div></footer>
    </div>
  );
}

function Metric({ label, icon: Icon, value, unit, detail, tone = "muted" }: { label: string; icon: typeof Activity; value: string; unit?: string; detail: string; tone?: "success" | "warning" | "muted" }) {
  return <div className="min-w-0 rounded-lg border border-border bg-card p-5"><div className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span>{label}</span><Icon className="size-4 text-primary" /></div><div className="mt-5 flex min-h-10 flex-wrap items-baseline gap-1.5"><span className="text-3xl font-semibold tabular-nums">{value}</span>{unit && <span className="text-sm text-muted-foreground">{unit}</span>}</div><div className={`mt-2 text-xs ${tone === "success" ? "text-success" : tone === "warning" ? "text-warning" : "text-muted-foreground"}`}>{detail}</div></div>;
}