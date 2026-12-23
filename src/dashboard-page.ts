export const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>Polyester Dashboard</title>
<style>
:root{--bg:#f4f5f7;--card:#fff;--text:#16181d;--muted:#667085;--line:#e4e7ec;--accent:#2563eb;--ok:#15803d}
@media (prefers-color-scheme:dark){:root{--bg:#0f1115;--card:#181b21;--text:#eceef2;--muted:#98a2b3;--line:#2a2f38;--accent:#60a5fa;--ok:#4ade80}}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--text);font:15px/1.45 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;font-variant-numeric:tabular-nums}
main{max-width:720px;margin:0 auto;padding:16px}
header{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:12px}
h1{font-size:19px;margin:0}
h2{font-size:13px;margin:0 0 10px;color:var(--muted);font-weight:600}
section{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px;margin-bottom:12px}
.muted{color:var(--muted);font-size:13px}
.big{font-size:30px;font-weight:700;letter-spacing:-.5px;overflow-wrap:anywhere}
.row{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid var(--line)}
.row:first-of-type{border-top:0}
.row b{text-align:right}
.track{height:10px;background:var(--line);border-radius:99px;overflow:hidden;margin:10px 0 6px}
.fill{height:100%;background:var(--accent);border-radius:99px}
.on{color:var(--ok);font-weight:700}
.bars{display:flex;align-items:flex-end;gap:6px;height:150px}
.col{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;gap:4px}
.bar{width:100%;max-width:44px;background:var(--accent);border-radius:4px 4px 0 0;min-height:2px}
.col span{font-size:11px;color:var(--muted);white-space:nowrap}
</style>
</head>
<body>
<main>
<header><h1>Polyester Dashboard</h1><span class="muted" id="updated">Loading...</span></header>
<div id="content"></div>
</main>
<script>
const whole = n => Math.floor(Number(n) + 1e-6).toLocaleString("en-US");
const money = n => "$" + whole(n);
const qty = n => Math.abs(n) >= 100 ? whole(n) : Number(n).toLocaleString("en-US", { maximumFractionDigits: 6 });
const compact = n => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const card = title => { const s = el("section"); s.append(el("h2", "", title)); document.getElementById("content").append(s); return s; };
const row = (s, label, value) => { const r = el("div", "row"); r.append(el("span", "muted", label), el("b", "", value)); s.append(r); };
const progress = (s, done, target) => {
  const pct = target > 0 ? Math.min(100, done / target * 100) : 0;
  const track = el("div", "track"), fill = el("div", "fill"); fill.style.width = pct + "%"; track.append(fill);
  s.append(track, el("div", "muted", money(done) + " of " + money(target) + " (" + Math.floor(pct) + "%)"));
};
const missing = s => s.append(el("div", "muted", "Could not load this section."));

function render(d) {
  document.getElementById("content").textContent = "";
  const b = card("Bot");
  if (!d.bot) missing(b);
  else {
    const j = d.bot.job;
    if (!j) b.append(el("div", "", "Not running"));
    else {
      b.append(el("div", "on", j.type + " order job running"));
      progress(b, j.done, j.target);
      row(b, j.type === "Limit" ? "Filled orders" : "Swaps", whole(j.fills));
      if (j.canceled !== undefined) row(b, "Canceled orders", whole(j.canceled));
      row(b, "Time", whole(Math.max(1, (Date.now() - new Date(j.startedAt)) / 60000)) + " min");
    }
    row(b, "Bot lifetime volume", money(d.bot.lifetime));
  }
  const a = card("Account volume");
  if (!d.account) missing(a);
  else {
    a.append(el("div", "big", money(d.account.lifetime.volume)));
    if (d.account.lifetime.since) a.append(el("div", "muted", "Lifetime, since " + d.account.lifetime.since.slice(0, 10)));
    row(a, "Today", money(d.account.today.volume));
    row(a, "Last 30 days", money(d.account.month.volume));
    row(a, "Lifetime trades", whole(d.account.lifetime.trades));
    row(a, "Lifetime fees", money(d.account.lifetime.fees));
  }
  if (d.daily) {
    const c = card("Daily volume, last 7 days (UTC)");
    const max = Math.max(1, ...d.daily.map(x => x.volume));
    const bars = el("div", "bars");
    for (const x of d.daily) {
      const col = el("div", "col"), bar = el("div", "bar");
      bar.style.height = (x.volume / max * 100) + "px"; bar.title = x.day + ": " + money(x.volume);
      col.append(el("span", "", compact(x.volume)), bar, el("span", "", x.day.slice(8) + "/" + x.day.slice(5, 7)));
      bars.append(col);
    }
    c.append(bars);
  }
  const v = card("VIP");
  if (!d.vip) missing(v);
  else {
    v.append(el("div", "big", "VIP " + d.vip.tier));
    if (d.vip.nextVolume) { v.append(el("div", "muted", "30 day volume towards VIP " + d.vip.nextTier)); progress(v, d.vip.volume, d.vip.nextVolume); }
    else row(v, "30 day volume", money(d.vip.volume));
    row(v, "Average portfolio", money(d.vip.portfolio));
  }
  const w = card("Balances");
  if (!d.balances) missing(w);
  else if (!d.balances.length) w.append(el("div", "muted", "No balances."));
  else for (const x of d.balances) row(w, x.symbol, qty(x.available) + (x.reserved > 0 ? " (+" + qty(x.reserved) + " reserved)" : ""));
}

let busy = false;
async function load() {
  if (busy || document.hidden) return;
  busy = true;
  try {
    const r = await fetch("/api/dashboard?data=1", { cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json();
    render(d);
    document.getElementById("updated").textContent = "Updated " + new Date(d.updatedAt).toLocaleTimeString();
  } catch (e) {
    document.getElementById("updated").textContent = "Update failed, retrying";
  }
  busy = false;
}
load();
setInterval(load, 20000);
document.addEventListener("visibilitychange", load);
</script>
</body>
</html>`;
