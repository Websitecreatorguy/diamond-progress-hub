import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowUpRight,
  Calculator,
  Dices,
  Gamepad2,
  Sparkles,
  Trophy,
} from "lucide-react";
import { buildHead } from "@/lib/seo-head";

export const Route = createFileRoute("/arcade")({
  head: () =>
    buildHead({
      title: "Diamond Arcade — Secret Gaming Hub",
      description:
        "Diamond Arcade is a hidden corner of Diamond Development with quick links to trusted browser game sites for young athletes.",
      path: "/arcade",
    }),
  component: ArcadePage,
});

const GAMES = [
  {
    name: "CrazyGames",
    url: "https://www.crazygames.com",
    blurb: "Hundreds of browser games, from racing and sports to puzzles.",
    tag: "Arcade library",
    icon: Gamepad2,
  },
  {
    name: "Coolmath Games",
    url: "https://www.coolmathgames.com",
    blurb: "Logic and strategy games that make thinking feel like play.",
    tag: "Brain games",
    icon: Calculator,
  },
  {
    name: "Poki",
    url: "https://poki.com",
    blurb: "Popular one-click games you can play solo or with friends.",
    tag: "Quick play",
    icon: Dices,
  },
  {
    name: "Hooda Math",
    url: "https://www.hoodamath.com",
    blurb: "Math and problem-solving games built for students.",
    tag: "Learning",
    icon: Trophy,
  },
];

function ArcadePage() {
  return (
    <div className="arcade-theme min-h-screen bg-background text-foreground">
      <header className="border-b border-border/70">
        <div className="mx-auto flex min-h-16 max-w-5xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-3">
            <div className="arcade-neon grid size-10 place-items-center rounded-xl border border-primary/50 bg-primary/10 text-primary">
              <Gamepad2 className="size-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
                Diamond
              </div>
              <div className="text-xl font-bold">
                Arcade<span className="text-primary">.</span>
              </div>
            </div>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-full border border-border px-4 py-2 text-sm text-muted-foreground transition-colors hover:border-primary/60 hover:text-foreground"
          >
            <ArrowLeft className="size-4" /> Back to Diamond Development
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-5 pb-16 pt-12 sm:px-8 sm:pt-16">
        <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles className="size-3.5" /> Hidden level unlocked
        </div>
        <h1 className="max-w-2xl text-4xl font-bold leading-tight sm:text-5xl">
          Diamond Arcade
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted-foreground sm:text-lg">
          Take a break, then get back to work. Pick a game site below and it
          opens in its own tab.
        </p>

        <ul className="mt-10 grid gap-5 sm:grid-cols-2">
          {GAMES.map(({ name, url, blurb, tag, icon: Icon }) => (
            <li key={name}>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="arcade-neon group flex h-full flex-col rounded-2xl border border-border bg-card p-6 transition-transform duration-200 hover:-translate-y-1 focus-visible:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="grid size-12 place-items-center rounded-xl border border-primary/40 bg-primary/10 text-primary">
                    <Icon className="size-6" />
                  </div>
                  <ArrowUpRight className="size-5 text-muted-foreground transition-colors group-hover:text-primary" />
                </div>
                <div className="mt-5 text-lg font-semibold">{name}</div>
                <p className="mt-2 flex-1 text-sm text-muted-foreground">
                  {blurb}
                </p>
                <div className="mt-4 inline-flex w-fit rounded-full bg-secondary px-3 py-1 text-xs text-secondary-foreground">
                  {tag}
                </div>
              </a>
            </li>
          ))}
        </ul>

        <p className="mt-10 max-w-2xl text-xs leading-relaxed text-muted-foreground">
          Diamond Arcade is a collection of links, not a game host. Diamond
          Arcade is not affiliated with, endorsed by, or sponsored by the
          linked gaming websites. All game names, titles, and artwork belong to
          their owners, and each site has its own rules, privacy policy, and
          age guidance. Ask a parent or coach before playing, and keep the
          baseball work first.
        </p>
      </main>

      <footer className="border-t border-border/70">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-5 py-6 text-xs text-muted-foreground sm:px-8">
          <span>Diamond Arcade · By Diamond Development</span>
          <span>Not affiliated with the linked gaming websites.</span>
        </div>
      </footer>
    </div>
  );
}
