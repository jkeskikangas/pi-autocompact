import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

const MIN_TURNS_BETWEEN = 3;

function envNumber(name: string): number | undefined {
  const n = Number(process.env[name]);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function fraction(): number {
  const v = envNumber("PI_AUTOCOMPACT_PCT");
  if (v === undefined) return 0.4;
  const f = v > 1 ? v / 100 : v; // accepts 0.4 or 40
  return f > 1 ? 0.4 : f;
}

export default function (pi: ExtensionAPI) {
  let inProgress = false;
  let armed = true; // re-armed once usage drops below threshold
  let turnsSince = MIN_TURNS_BETWEEN;

  pi.on("session_compact", async () => { inProgress = false; });
  pi.on("session_compact_failed", async () => { inProgress = false; });

  pi.on("turn_end", async (_event, ctx) => {
    turnsSince++;
    if (inProgress) return;
    const usage = ctx.getContextUsage();
    if (!usage || usage.tokens == null) return;
    const cap = envNumber("PI_AUTOCOMPACT_MAX_TOKENS") ?? 400_000;
    const win = usage.contextWindow;
    const threshold = win && win > 0 ? Math.min(cap, win * fraction()) : cap;
    if (usage.tokens < threshold) { armed = true; return; }
    if (!armed || turnsSince < MIN_TURNS_BETWEEN) return;
    inProgress = true;
    armed = false;
    turnsSince = 0;
    try {
      ctx.ui.notify(`auto-compact: ${usage.tokens} tokens >= ${Math.round(threshold)}`, "info");
      ctx.compact({
        onComplete: () => { inProgress = false; },
        onError: () => { inProgress = false; },
      });
    } catch {
      inProgress = false;
    }
  });
}
