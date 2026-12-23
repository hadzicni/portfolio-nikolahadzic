# nikolahadzic.dev

Personal portfolio of Nikola Hadzic — software developer in Basel, Switzerland.

Laid out like a workspace rather than a landing page: a fixed identity rail on
the left, an editorial column in the middle, and a status line pinned to the
bottom of the window in the spirit of tmux.

## Stack

- [Next.js](https://nextjs.org) 16 (App Router)
- [Tailwind CSS](https://tailwindcss.com) v4
- [shadcn/ui](https://ui.shadcn.com) on [Base UI](https://base-ui.com)
- [next-themes](https://github.com/pacocoursey/next-themes) for light/dark
- Bricolage Grotesque, Inter and JetBrains Mono via `next/font`

## What is on the page

- A boot sequence, once per browser session: a screen of code glyphs collapses
  into the hero name, which flies to its place on the page
  (`lib/boot-field.ts`). Any key or click cuts it short.
- The hero name drawn in code glyphs that run from the pointer. A click morphs
  it into other words, scrolling away scatters it. Section titles assemble from
  the same glyphs when they come into view, then turn into plain text
  (`lib/glyph-field.ts`).
- The toolbox printed like `tree` output, one line after another.
- A contact form shaped like a shell script. Sending hands subject and message
  to the visitor's own mail app; nothing passes through a server.
- The side rail's navigation as a server rack. The unit for the section in
  view slides out.
- A working shell in the hero. Type `help`, `whoami`, `stack`, `projects`,
  `contact`, `neofetch`, `uptime`, `theme` or `clear`. Arrow keys walk the
  history.
- A status line showing the current section, scroll progress, the commit the
  page was built from and the local time in Basel.
- A theme switch that spreads the new theme in a circle from where it was
  triggered (`lib/use-theme-switch.ts`).
- A career timeline, newest first, with the running position marked.
- A command palette on `Cmd/Ctrl+K` for sections, repositories and actions.
- A curated projects list whose numbers are live: stars, language and last
  push come from the GitHub API. A failed request falls back to the copy in
  `lib/content.ts`.
- A 404 page that answers the way a shell would.
- Scroll reveals and a slow keyword ticker.

Every motion effect is disabled under `prefers-reduced-motion`. Without
JavaScript the glyphs and the rack fall back to plain text and links.

## Development

```bash
pnpm install
pnpm dev
```

The site runs at [localhost:3000](http://localhost:3000).

## Editing the content

All copy lives in [`lib/content.ts`](lib/content.ts) — profile details, the
career timeline, tech stack, projects, ticker strings, boot lines and the
terminal's command list.
The sections in `components/sections/` render from that file, so text changes
rarely need a component change.

The projects list is deliberately closed: only what `lib/content.ts` names is
shown, in the order it names it, with its hand-written description.
[`lib/github.ts`](lib/github.ts) merges in stars, language and last push once
an hour and nothing else — a repository that is not in the content file never
reaches the page.

Design tokens (the warm paper palette, the green accent, the `display`/`ruled`
utilities and the always-dark `terminal-dark` surface) sit at the bottom of
[`app/globals.css`](app/globals.css).

## Build

```bash
pnpm build
pnpm start
```

## Checks

```bash
pnpm typecheck
pnpm lint
```

Both run in CI on every push and pull request via
`.github/workflows/lint.yml`.

### Build provenance

The status line links the commit the bundle was built from, and the terminal's
`uptime` reports how long that build has been live. Both read values inlined by
the `env` block in `next.config.ts`.

Both also show the first line of the commit message, the status line as a
tooltip. It comes from the GitHub API and is left out when the request fails or
the commit has not been pushed.

The commit comes from `git rev-parse`, or straight from the files in `.git`
where git is not installed, as in the image build. No arguments are needed:

```bash
docker build -t portfolio .
```

Pass `--build-arg BUILD_COMMIT=…` or `--build-arg BUILD_TIME=…` to override
either value, for example when building from a source archive without `.git`.
Without a commit the page simply omits it — nothing breaks.
