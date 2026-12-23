export const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#07090d">
<title>Polyester Dashboard</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&display=swap" rel="stylesheet">
<style>
:root{color-scheme:dark;--bg:#07090d;--card:#0f131a;--line:rgba(255,255,255,.08);--text:#f3f5f8;--muted:#8b95a7;--mint:#4ce0b3;--sky:#4aa8ff;--gold:#e8c477}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg) radial-gradient(900px 420px at 50% -120px,rgba(76,224,179,.13),transparent 70%) no-repeat;color:var(--text);font:500 14px/1.45 Manrope,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-variant-numeric:tabular-nums;min-height:100vh;-webkit-font-smoothing:antialiased}
main{max-width:980px;margin:0 auto;padding:18px 16px calc(32px + env(safe-area-inset-bottom))}
header{display:flex;align-items:center;gap:12px;margin-bottom:18px}
.logo{width:40px;height:40px;border-radius:12px;background:linear-gradient(135deg,var(--mint),var(--sky));display:grid;place-items:center;color:#04110d;font-weight:800;font-size:19px;box-shadow:0 8px 24px rgba(76,224,179,.25)}
h1{font-size:16px;font-weight:800;letter-spacing:-.2px}
.sub{color:var(--muted);font-size:12px}
.live{margin-left:auto;display:flex;align-items:center;gap:7px;font-size:12px;color:var(--muted);border:1px solid var(--line);border-radius:99px;padding:6px 11px;white-space:nowrap}
.dot{width:7px;height:7px;border-radius:50%;background:var(--mint);box-shadow:0 0 0 4px rgba(76,224,179,.15)}
.live.err .dot{background:#ff7a7a;box-shadow:0 0 0 4px rgba(255,122,122,.15)}
#content{display:grid;gap:12px}
section{background:linear-gradient(180deg,rgba(255,255,255,.028),transparent 60%),var(--card);border:1px solid var(--line);border-radius:20px;padding:18px;min-width:0}
h2{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.1px;color:var(--muted);margin-bottom:14px}
.head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:14px}
.head h2{margin:0}
.pill{font-size:11px;font-weight:700;border-radius:99px;padding:4px 10px;background:rgba(255,255,255,.06);color:var(--muted);white-space:nowrap}
.pill.on{background:rgba(76,224,179,.14);color:var(--mint)}
.pill.gold{background:rgba(232,196,119,.14);color:var(--gold)}
.hero{position:relative;overflow:hidden;background:linear-gradient(140deg,#10332c 0%,#0f1c2b 55%,#0f131a 100%);border-color:rgba(76,224,179,.22);padding:22px 20px}
.hero:after{content:"";position:absolute;right:-70px;top:-90px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,rgba(74,168,255,.28),transparent 70%)}
.hero h2{color:#a8c7c0}
.big{font-size:clamp(34px,10vw,52px);font-weight:800;letter-spacing:-1.6px;line-height:1.1;overflow-wrap:anywhere}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.chips .pill{background:rgba(255,255,255,.08);color:#d9e6e3}
.chips .pill.gold{background:rgba(232,196,119,.18);color:var(--gold)}
.chips .pill.on{background:rgba(76,224,179,.18);color:var(--mint)}
.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.tile{padding:15px}
.tile .label{color:var(--muted);font-size:12px}
.tile .value{font-size:clamp(17px,5.2vw,23px);font-weight:800;letter-spacing:-.5px;margin-top:6px;overflow-wrap:anywhere}
.row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:11px 0;border-top:1px solid var(--line)}
.row span{color:var(--muted)}
.row b{text-align:right;font-weight:700}
.row:last-child{padding-bottom:0}
.track{height:8px;background:rgba(255,255,255,.07);border-radius:99px;overflow:hidden;margin:12px 0 8px}
.fill{height:100%;border-radius:99px;background:linear-gradient(90deg,var(--mint),var(--sky))}
.between{display:flex;justify-content:space-between;gap:10px;color:var(--muted);font-size:12px;margin-bottom:12px}
.idle{display:flex;align-items:center;gap:12px;margin-bottom:14px;color:var(--muted)}
.idle i{width:38px;height:38px;border-radius:12px;background:rgba(255,255,255,.05);display:grid;place-items:center;font-style:normal}
.readout{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:14px}
.readout b{font-size:24px;font-weight:800;letter-spacing:-.6px}
.readout span{color:var(--muted);font-size:12px}
.bars{display:flex;gap:8px;height:170px;background:repeating-linear-gradient(to top,var(--line) 0 1px,transparent 1px 36px);background-position:0 -22px;background-size:100% calc(100% - 22px);background-repeat:no-repeat}
.col{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;background:none;border:0;color:var(--muted);font:inherit;font-size:10.5px;cursor:pointer}
.stem{flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center}
.bar{width:100%;max-width:38px;min-height:3px;border-radius:8px 8px 3px 3px;background:linear-gradient(180deg,rgba(74,168,255,.55),rgba(74,168,255,.14))}
.col.sel .bar{background:linear-gradient(180deg,var(--mint),rgba(76,224,179,.28));box-shadow:0 0 22px rgba(76,224,179,.22)}
.col.sel{color:var(--text)}
.col:focus-visible{outline:2px solid var(--sky);border-radius:8px}
.vip{display:flex;align-items:center;gap:18px;margin-bottom:14px}
.ring{width:108px;height:108px;flex:none;border-radius:50%;display:grid;place-items:center;position:relative}
.ring:before{content:"";position:absolute;inset:9px;border-radius:50%;background:var(--card)}
.ring div{position:relative;text-align:center;font-weight:800;font-size:19px;line-height:1.15}
.ring small{display:block;color:var(--muted);font-size:11px;font-weight:600}
.vip p{color:var(--muted);font-size:12px}
.vip strong{display:block;color:var(--text);font-size:18px;font-weight:800;margin:2px 0 8px}
.coin{display:flex;align-items:center;gap:11px}
.coin i{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:800;font-size:12px;background:linear-gradient(135deg,rgba(76,224,179,.22),rgba(74,168,255,.22));border:1px solid var(--line);color:var(--text)}
.coin em{font-style:normal;color:var(--text);font-weight:700}
.skel{height:110px;background:linear-gradient(90deg,var(--card) 30%,#171c25 50%,var(--card) 70%);background-size:200% 100%;animation:sh 1.3s linear infinite}
@keyframes sh{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.skel{animation:none}}
@media (min-width:780px){#content{grid-template-columns:repeat(2,minmax(0,1fr))}.wide{grid-column:1/-1}.tiles{grid-template-columns:repeat(4,minmax(0,1fr))}}
</style>
</head>
<body>
<main>
<header>
<div class="logo">P</div>
<div><h1>Polyester</h1><div class="sub">Testnet portfolio</div></div>
<div class="live" id="live"><span class="dot"></span><span id="updated">Loading</span></div>
</header>
<div id="content"><section class="skel wide"></section><section class="skel wide"></section><section class="skel"></section><section class="skel"></section></div>
</main>
<script>
const whole = n => Math.floor(Number(n) + 1e-6).toLocaleString("en-US");
const money = n => "$" + whole(n);
const qty = n => Math.abs(n) >= 100 ? whole(n) : Number(n).toLocaleString("en-US", { maximumFractionDigits: 6 });
const compact = n => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const dayName = s => new Date(s + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const card = (title, cls, pill, pillCls) => {
  const s = el("section", cls), head = el("div", "head");
  head.append(el("h2", "", title));
  if (pill) head.append(el("span", "pill " + (pillCls || ""), pill));
  s.append(head); document.getElementById("content").append(s); return s;
};
const row = (s, label, value) => { const r = el("div", "row"); r.append(el("span", "", label), el("b", "", value)); s.append(r); };
const pctOf = (a, b) => b > 0 ? Math.min(100, a / b * 100) : 0;
const missing = s => s.append(el("div", "sub", "Could not load this section."));
let selected = null;

function render(d) {
  document.getElementById("content").textContent = "";

  const acc = d.account;
  const hero = card("Lifetime volume", "hero wide");
  if (!acc) missing(hero);
  else {
    hero.append(el("div", "big", money(acc.lifetime.volume)));
    const chips = el("div", "chips");
    if (acc.lifetime.since) chips.append(el("span", "pill", "Since " + dayName(acc.lifetime.since.slice(0, 10))));
    if (d.vip) chips.append(el("span", "pill gold", "VIP " + d.vip.tier));
    hero.append(chips);
    const tiles = el("div", "tiles wide");
    for (const [label, value] of [["Today", money(acc.today.volume)], ["Last 30 days", money(acc.month.volume)], ["Total trades", whole(acc.lifetime.trades)], ["Total fees", money(acc.lifetime.fees)]]) {
      const t = el("section", "tile");
      t.append(el("div", "label", label), el("div", "value", value));
      tiles.append(t);
    }
    document.getElementById("content").append(tiles);
  }

  const j = d.bot && d.bot.job;
  const bot = card("Trading bot", "wide", !d.bot ? "" : j ? "Running" : "Idle", j ? "on" : "");
  if (!d.bot) missing(bot);
  else {
    if (!j) {
      const idle = el("div", "idle"); idle.append(el("i", "", "\u23F8\uFE0F"), el("span", "", "No job is running right now.")); bot.append(idle);
    } else {
      const out = el("div", "readout"); bot.append(out); out.append(el("b", "", money(j.done)), el("span", "", "of " + money(j.target)));
      const track = el("div", "track"), fill = el("div", "fill"); fill.style.width = pctOf(j.done, j.target) + "%"; track.append(fill);
      const info = el("div", "between"); info.append(el("span", "", j.type + " orders"), el("span", "", Math.floor(pctOf(j.done, j.target)) + "% complete"));
      bot.append(track, info);
      row(bot, j.type === "Limit" ? "Filled orders" : "Swaps", whole(j.fills));
      if (j.canceled !== undefined) row(bot, "Canceled orders", whole(j.canceled));
      row(bot, "Running time", whole(Math.max(1, (Date.now() - new Date(j.startedAt)) / 60000)) + " min");
    }
    row(bot, "Bot lifetime volume", money(d.bot.lifetime));
  }

  if (d.daily) {
    const week = d.daily.reduce((sum, x) => sum + x.volume, 0);
    const chart = card("Last 7 days", "wide", money(week) + " total");
    const out = el("div", "readout"), bars = el("div", "bars");
    const max = Math.max(1, ...d.daily.map(x => x.volume));
    const show = x => {
      selected = x.day; out.textContent = "";
      out.append(el("b", "", money(x.volume)), el("span", "", "on " + dayName(x.day) + " (UTC)"));
      for (const col of bars.children) col.classList.toggle("sel", col.dataset.day === x.day);
    };
    for (const x of d.daily) {
      const col = el("button", "col"), stem = el("div", "stem"), bar = el("div", "bar");
      col.type = "button"; col.dataset.day = x.day; col.setAttribute("aria-label", dayName(x.day) + ": " + money(x.volume));
      bar.style.height = (x.volume / max * 100) + "%"; stem.append(bar);
      col.append(el("span", "", compact(x.volume)), stem, el("span", "", x.day.slice(8) + "/" + x.day.slice(5, 7)));
      col.onclick = () => show(x);
      bars.append(col);
    }
    chart.append(out, bars);
    show(d.daily.find(x => x.day === selected) || d.daily[d.daily.length - 1]);
  }

  const v = card("VIP status", "");
  if (!d.vip) missing(v);
  else {
    const pct = d.vip.nextVolume ? pctOf(d.vip.volume, d.vip.nextVolume) : 100;
    const box = el("div", "vip"), ring = el("div", "ring"), mid = el("div", "", "VIP " + d.vip.tier), side = el("div");
    ring.style.background = "conic-gradient(var(--gold) " + pct + "%, rgba(255,255,255,.08) 0)";
    mid.append(el("small", "", Math.floor(pct) + "%")); ring.append(mid);
    if (d.vip.nextVolume) side.append(el("p", "", "To VIP " + d.vip.nextTier), el("strong", "", money(Math.max(0, d.vip.nextVolume - d.vip.volume))), el("p", "", "more 30 day volume"));
    else side.append(el("p", "", "Highest tier reached"));
    box.append(ring, side); v.append(box);
    row(v, "30 day volume", money(d.vip.volume));
    if (d.vip.nextVolume) row(v, "Target", money(d.vip.nextVolume));
    row(v, "Average portfolio", money(d.vip.portfolio));
  }

  const w = card("Balances", "");
  if (!d.balances) missing(w);
  else if (!d.balances.length) w.append(el("div", "sub", "No balances."));
  else for (const x of d.balances) {
    const r = el("div", "row"), coin = el("div", "coin");
    coin.append(el("i", "", x.symbol.slice(0, 1)), el("em", "", x.symbol));
    r.append(coin, el("b", "", qty(x.available) + (x.reserved > 0 ? " (+" + qty(x.reserved) + " reserved)" : "")));
    w.append(r);
  }
}

let busy = false;
async function load() {
  if (busy || document.hidden) return;
  busy = true;
  const live = document.getElementById("live"), label = document.getElementById("updated");
  try {
    const r = await fetch("/api/dashboard?data=1", { cache: "no-store" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json();
    render(d);
    live.classList.remove("err");
    label.textContent = new Date(d.updatedAt).toLocaleTimeString("en-GB");
  } catch (e) {
    live.classList.add("err");
    label.textContent = "Retrying";
  }
  busy = false;
}
load();
setInterval(load, 20000);
document.addEventListener("visibilitychange", load);
</script>
</body>
</html>`;
