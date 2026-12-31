import { polyesterConnectRpc } from "./polyester-auth.js";
import { num } from "./format.js";

/**
 * Volume and fees as Polyester reports them, read live each time they are shown.
 * "Fees" is Polyester's Realized figure (trade losses including fees), shown as a cost.
 */

const DAY = 86_400_000;

async function read(period: Record<string, unknown>): Promise<{ volume: number; fees: number } | null> {
  try {
    const r = await polyesterConnectRpc<{ volumeUsd?: string; realizedPnlUsd?: string }>("pnl.v1.ProfitAndLossService/GetTradingStatistics", period);
    return { volume: Number(r.volumeUsd ?? 0), fees: 0 - Number(r.realizedPnlUsd ?? 0) };
  } catch (error) {
    console.error(error);
    return null;
  }
}

/** Polyester only splits statistics by whole UTC days, so a job is measured from what its first day already had. */
const fromDay = (day: string) => read({ range: { startTime: `${day}T00:00:00Z`, endTime: new Date((Math.floor(Date.now() / DAY) + 1) * DAY).toISOString() } });

export type Baseline = { day: string; volume: number; fees?: number };

export async function baseline(): Promise<Baseline | undefined> {
  const day = new Date().toISOString().slice(0, 10);
  const stats = await fromDay(day);
  return stats ? { day, volume: stats.volume, fees: stats.fees } : undefined;
}

/**
 * Account volume added since the job started, manual trades included. Null if Polyester cannot be read.
 * A job without a baseline (started before this existed, or Polyester unreachable then) uses its own count.
 */
export async function jobVolume(base: Baseline | undefined, counted: number): Promise<number | null> {
  if (!base) return counted;
  const stats = await fromDay(base.day);
  return stats ? Math.max(0, stats.volume - base.volume) : null;
}

/** Realized cost added since the job started. Null if it cannot be worked out. */
export async function jobFees(base: Baseline | undefined): Promise<number | null> {
  if (base?.fees === undefined) return null;
  const stats = await fromDay(base.day);
  return stats ? Math.max(0, stats.fees - base.fees) : null;
}

/** A job trades a little past its target, so the volume Polyester reports does not end up just under it. */
export const aim = (target: number) => target * 1.01;

/**
 * Polyester counts the newest trades with a delay. Read the job volume again until it has caught up
 * with the bot's own count (or about 30 seconds pass). `late` means it is still behind.
 */
export async function settledVolume(base: Baseline | undefined, counted: number): Promise<{ volume: number | null; late: boolean }> {
  const behind = (v: number | null) => v === null || v < counted * 0.995;
  let volume = await jobVolume(base, counted);
  for (let i = 0; i < 10 && behind(volume); i++) {
    await new Promise((resolve) => setTimeout(resolve, 3_000));
    volume = await jobVolume(base, counted);
  }
  return { volume, late: behind(volume) };
}

export const LATE_NOTE = "ℹ️ Polyester is still counting the last trades. Send /update in a minute.";

export const shown = (value: number | null) => (value === null ? "—" : num(value));
