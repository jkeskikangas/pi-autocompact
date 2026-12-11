# pi-autocompact

A [Pi](https://github.com/earendil-works/pi) extension that compacts a session automatically once context usage reaches **40% of the model's context window or 400k tokens, whichever is lower**.

| Window | Triggers at |
|---|---|
| 256k | ~102k |
| 500k | 200k |
| 1M+ | 400k (cap) |

## Install

```sh
pi install npm:@jkeskikangas/pi-autocompact   # once published
# or from git
pi install git:github.com/jkeskikangas/pi-autocompact
```

Or copy/symlink `extensions/auto-compact.ts` into `~/.pi/agent/extensions/` and run `/reload`.

## Configuration (env vars)

- `PI_AUTOCOMPACT_PCT` — fraction of the window (`0.4` or `40`). Default `0.4`.
- `PI_AUTOCOMPACT_MAX_TOKENS` — absolute cap. Default `400000`.

## How it works

On every `turn_end` it reads `ctx.getContextUsage()` and calls `ctx.compact()` when `tokens >= min(window × pct, max)`. If the window is unknown, only the token cap applies. It logs one line via `ctx.ui.notify`.

Loop guards:
- skipped when usage is unavailable (e.g. right after a compaction);
- skipped while a compaction is in progress (cleared on completion, error, `session_compact`, `session_compact_failed`);
- re-arms only after usage drops below the threshold;
- at least 3 turns between triggers.

Pi's built-in compaction (`compaction.reserveTokens`) still works alongside this.

## License

MIT
