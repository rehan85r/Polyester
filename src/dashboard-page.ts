export const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#F7F7F7">
<title>Polyester Dashboard</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700&display=swap" rel="stylesheet">
<style>
:root{
  color-scheme:light;
  --bg:#F7F7F7;
  --card:#FFFFFF;
  --line:rgba(10,10,10,.08);
  --text:#0A0A0A;
  --muted:#5C5C5C;
  --pink:#FF216F;
  --positive:#12a36a;
  --shadow:0 1px 2px rgba(10,10,10,.04),0 10px 28px rgba(10,10,10,.05);
}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg);color:var(--text);font:500 14px/1.5 InterVariable,Inter,system-ui,-apple-system,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums;min-height:100vh;-webkit-font-smoothing:antialiased}
main{max-width:1040px;margin:0 auto;padding:20px 16px calc(40px + env(safe-area-inset-bottom))}
header{display:flex;align-items:center;gap:12px;margin-bottom:22px}
.logo{width:44px;height:44px;flex:none;display:block}
.logo svg{width:44px;height:44px;display:block}
h1{font-size:20px;font-weight:700;letter-spacing:-.4px;text-transform:lowercase}
.sub{color:var(--muted);font-size:12.5px;font-weight:500;margin-top:1px}
.live{margin-left:auto;display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--muted);background:#fff;border:1px solid var(--line);border-radius:99px;padding:7px 12px;box-shadow:var(--shadow);white-space:nowrap}
.dot{width:8px;height:8px;border-radius:50%;background:var(--positive);box-shadow:0 0 0 4px rgba(18,163,106,.16)}
.live.err .dot{background:#e11d48;box-shadow:0 0 0 4px rgba(225,29,72,.16)}
#content{display:grid;gap:14px}
section{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:20px;min-width:0;box-shadow:var(--shadow)}
h2{font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.15px;color:var(--muted);margin-bottom:16px}
.head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:16px}
.head h2{margin:0}
.pill{font-size:11.5px;font-weight:700;border-radius:99px;padding:5px 11px;background:#F7F7F7;color:var(--muted);white-space:nowrap}
.pill.on{background:#ecfdf5;color:#047857}
.pill.gold{background:#fff0f6;color:var(--pink)}
.hero{background:#fff;border-color:rgba(255,33,111,.18);padding:24px 22px}
.hero h2{color:var(--pink)}
.big{font-size:clamp(36px,9vw,56px);font-weight:700;letter-spacing:-1.8px;line-height:1.05;overflow-wrap:anywhere}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.chips .pill{background:#F7F7F7;border:1px solid var(--line)}
.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.tile{padding:16px}
.tile .label{color:var(--muted);font-size:12.5px;font-weight:600}
.tile .value{font-size:clamp(18px,5vw,24px);font-weight:700;letter-spacing:-.45px;margin-top:6px;overflow-wrap:anywhere}
.row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--line)}
.row span{color:var(--muted);font-weight:500}
.row b{text-align:right;font-weight:700}
.row:last-child{padding-bottom:0}
.track{height:8px;background:#ececec;border-radius:99px;overflow:hidden;margin:14px 0 8px}
.fill{height:100%;border-radius:99px;background:var(--pink)}
.between{display:flex;justify-content:space-between;gap:10px;color:var(--muted);font-size:12.5px;margin-bottom:14px}
.idle{display:flex;align-items:center;gap:12px;margin-bottom:16px;color:var(--muted)}
.idle i{width:40px;height:40px;border-radius:12px;background:#F7F7F7;display:grid;place-items:center;font-style:normal}
.readout{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.readout b{font-size:26px;font-weight:700;letter-spacing:-.7px}
.readout span{color:var(--muted);font-size:13px}
.bars{display:flex;gap:8px;height:180px;background:repeating-linear-gradient(to top,rgba(10,10,10,.08) 0 1px,transparent 1px 36px);background-position:0 -24px;background-size:100% calc(100% - 24px);background-repeat:no-repeat}
.col{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;background:none;border:0;color:var(--muted);font:inherit;font-size:11px;cursor:pointer}
.stem{flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center}
.bar{width:100%;max-width:42px;min-height:3px;border-radius:8px 8px 3px 3px;background:rgba(255,33,111,.35)}
.col.sel .bar{background:var(--pink)}
.col.sel{color:var(--text);font-weight:700}
.col:focus-visible{outline:2px solid var(--pink);border-radius:8px}
.vip{display:flex;align-items:center;gap:20px;margin-bottom:16px}
.ring{width:112px;height:112px;flex:none;border-radius:50%;display:grid;place-items:center;position:relative}
.ring:before{content:"";position:absolute;inset:10px;border-radius:50%;background:var(--card)}
.ring div{position:relative;text-align:center;font-weight:700;font-size:20px;line-height:1.15}
.ring small{display:block;color:var(--muted);font-size:11px;font-weight:600}
.vip p{color:var(--muted);font-size:13px}
.vip strong{display:block;color:var(--pink);font-size:19px;font-weight:700;margin:3px 0 8px}
.coin{display:flex;align-items:center;gap:12px}
.coin i{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:700;font-size:12px;background:#fff0f6;border:1px solid rgba(255,33,111,.2);color:var(--pink)}
.coin em{font-style:normal;color:var(--text);font-weight:700}
.skel{height:120px;background:linear-gradient(90deg,#fff 30%,#F7F7F7 50%,#fff 70%);background-size:200% 100%;animation:sh 1.3s linear infinite}
@keyframes sh{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.skel{animation:none}}
@media (min-width:780px){#content{grid-template-columns:repeat(2,minmax(0,1fr))}.wide{grid-column:1/-1}.tiles{grid-template-columns:repeat(4,minmax(0,1fr))}}
</style>
</head>
<body>
<main>
<header>
<div class="logo" aria-hidden="true"><svg viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg"><path d="M695.411 668.917C688.302 672.37 681.057 668.578 679.838 661.13L679.771 661.062C662.099 553 625.198 447.036 572.521 348.927C568.932 342.156 570.422 333.896 576.041 331.323C629.057 306.135 712.745 348.047 755.672 440.469C798.937 532.891 766.708 636.146 695.411 668.917Z" fill="#FF216F"/><path d="M215 540C215 360.505 360.505 215 540 215C719.495 215 865 360.505 865 540C865 719.495 719.495 865 540 865C360.505 865 215 719.495 215 540ZM430.245 581.505C482.651 704.938 606.286 770.479 706.427 727.958C806.568 685.438 845.297 550.901 792.891 427.536C740.484 304.104 616.849 238.562 516.708 281.083C416.568 323.604 377.839 458.141 430.245 581.505Z" fill-rule="evenodd" clip-rule="evenodd" fill="#FF216F"/></svg></div>
<div><h1>polyester</h1><div class="sub">Testnet portfolio</div></div>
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
    ring.style.background = "conic-gradient(#FF216F " + pct + "%, #e2e8f0 0)";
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
