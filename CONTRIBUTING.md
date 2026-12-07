# Contributing

Thanks for helping. Bug reports, docs fixes and features are all welcome.

## Setup

You need Node 20+ and [pnpm](https://pnpm.io).

```sh
pnpm install
pnpm test        # Vitest (jsdom)
pnpm build       # CDN bundle -> packages/nativesheet/dist, plus examples/ and site/ standalone pages
pnpm docs:dev    # docs with live demos at http://localhost:5173
```

## Ground rules

- **Plain JavaScript only**, no TypeScript. Use JSDoc comments for types where it helps.
- **MIT-compatible dependencies only** (MIT, Apache-2.0, BSD, ISC). No GPL/LGPL/AGPL.
- **Keep it small.** Prefer a well-known library over writing a lot of code, and prefer a plugin over growing `grid.js`.
- New features come with a test in `tests/` and a docs page or section in `docs/`.

## Layout

```
packages/core/src/grid.js      grid: data, rendering, selection, keyboard, editing, hooks
packages/core/src/plugins/     formulas, history, clipboard, validation, save
packages/nativesheet/              <native-sheet> + the CDN build
packages/react/, packages/vue/ thin wrappers
docs/                          VitePress docs
tests/                         Vitest
```

## Pull requests

1. Fork and create a branch.
2. `pnpm test` must pass.
3. Describe what changed and why. Screenshots help for visual changes.

## Releasing (maintainers)

1. Bump the version in all four `packages/*/package.json` files (keep them the same).
2. Commit, then tag and push: `git tag v0.2.0 && git push --follow-tags`.
3. The Release workflow tests, builds and publishes every package to npm.
