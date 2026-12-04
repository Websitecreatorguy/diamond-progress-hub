<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- SiteWatch uses an authenticated TanStack server function and an atomic database quota; no client-side or process-global limit can authorize outbound scans.
- SiteWatch scans only fixed trusted HTTPS origins at their root, never follows redirects, and checks DNS for nonpublic addresses; do not enable arbitrary domains without connection-level IP pinning and rebinding protection.
- Keep SiteWatch's dark theme scoped to its page so existing baseball pages retain their design.
