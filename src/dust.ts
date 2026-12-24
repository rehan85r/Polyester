import { polyesterConnectRpc } from "./polyester-auth.js";
import { assetMeta, toNumber } from "./trader.js";
import { qty } from "./format.js";

type U128 = { hi?: string; lo?: string };
type DustBalance = { assetId?: number; eligibility?: string };
type Conversion = {
  conversionId?: string;
  state?: string;
  refusalCode?: string;
  sources?: { assetId?: number }[];
  payoutE18?: U128;
  feeE18?: U128;
};

const SERVICE = "transfer.v1.DustConversionService";
const amount = (v?: U128) => toNumber((BigInt(v?.hi ?? 0) << 64n) + BigInt(v?.lo ?? 0));

function explain(error: unknown): string {
  const text = error instanceof Error ? error.message : String(error);
  if (text.includes("DUST_WINDOW_ACTIVE")) return "⏳ Dust can be converted only once every 6 hours. Try again later.";
  if (/permission_denied|PERMISSION_DENIED|POLICY_DENIED/.test(text)) return "⚠️ This API key is not allowed to convert dust. Enable the \"Convert Dust\" permission on the key in Polyester.";
  if (text.includes("DUST_DAILY_LIMIT")) return "⏳ The daily dust conversion limit is reached. Try again tomorrow.";
  if (text.includes("DUST_NOT_ELIGIBLE")) return "Nothing to convert: the dust is too small to pay out any USDT.";
  return `⚠️ Dust conversion failed: ${text.slice(0, 200)}`;
}

/** Converts every eligible small balance into USDT and returns the message for the user. */
export async function convertDust(): Promise<string> {
  try {
    const meta = await assetMeta();
    const targetAssetId = meta.USDT.id;
    const symbol = (id?: number) => Object.keys(meta).find((name) => meta[name].id === id) ?? `#${id}`;

    const list = await polyesterConnectRpc<{ balances?: DustBalance[] }>(`${SERVICE}/ListDustBalances`, { targetAssetId });
    const eligible = (list.balances ?? []).filter((row) => /_(ELIGIBLE|SOURCE_LIMIT)$/.test(row.eligibility ?? ""));
    if (!eligible.length) return "Nothing to convert: there is no eligible dust.";

    const quote = await polyesterConnectRpc<{ quoteId?: string }>(`${SERVICE}/QuoteDustConversion`, { targetAssetId });
    if (!quote.quoteId) return "Nothing to convert: the dust is too small to pay out any USDT.";

    const created = await polyesterConnectRpc<{ conversion?: Conversion }>(`${SERVICE}/CreateDustConversion`, { quoteId: quote.quoteId, idempotencyKey: `tg-${quote.quoteId}` });
    let conversion = created.conversion ?? {};
    for (let attempt = 0; attempt < 10 && conversion.state?.endsWith("PROCESSING"); attempt++) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      const read = await polyesterConnectRpc<{ conversion?: Conversion }>(`${SERVICE}/GetDustConversion`, { conversionId: conversion.conversionId });
      conversion = read.conversion ?? conversion;
    }
    if (conversion.state?.endsWith("REFUSED")) return explain(new Error(conversion.refusalCode ?? "refused"));
    if (!conversion.state?.endsWith("COMPLETED")) return "⏳ Dust conversion is still processing. Check the balance in a minute.";

    const names = (conversion.sources ?? []).map((source) => symbol(source.assetId));
    return ["✅ Dust converted", "", `${names.join(", ")} → ${qty(amount(conversion.payoutE18))} USDT`, `Fee: ${qty(amount(conversion.feeE18))} USDT`].join("\n");
  } catch (error) {
    return explain(error);
  }
}
