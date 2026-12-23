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
.shell{display:flex;min-height:calc(100vh - 50px)}
.side{width:232px;flex:none;background:#fff;border-right:1px solid var(--line);padding:18px 12px 16px;display:flex;flex-direction:column;position:sticky;top:50px;height:calc(100vh - 50px)}
.brand{display:flex;align-items:center;gap:10px;padding:4px 8px 18px}
.brand strong{font-size:16px;font-weight:700;letter-spacing:-.3px}
.brand span{display:block;color:var(--muted);font-size:11px;font-weight:600;margin-top:1px}
.nav{display:flex;flex-direction:column;gap:4px}
.navbtn{width:100%;text-align:left;border:0;background:transparent;border-radius:12px;padding:10px 12px;font:inherit;font-weight:600;color:var(--muted);cursor:pointer;display:flex;align-items:center;gap:10px}
.navbtn svg{width:18px;height:18px;flex:none;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.navbtn.on{background:#fff0f6;color:var(--pink)}
.navbtn:hover{background:#F7F7F7}
.navbtn.on:hover{background:#fff0f6}
.side-foot{margin-top:auto;padding:12px 10px 4px;color:var(--muted);font-size:11.5px;font-weight:600}
.backdrop{display:none}
.menu-btn{display:none;width:30px;height:30px;border:0;border-radius:12px;background:transparent;color:var(--text);cursor:pointer;place-items:center}
.menu-btn svg{width:30px;height:30px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round}
main{flex:1;min-width:0;max-width:1080px;margin:0;padding:20px 20px calc(40px + env(safe-area-inset-bottom))}
header{height:50px;display:flex;align-items:center;gap:5px;padding:0 20px;border-bottom:1px solid var(--line);background:#fff;position:sticky;top:0;z-index:40}
.header-brand{display:flex;align-items:center;gap:5px;min-width:0}
.logo{width:40px;height:40px;flex:none;display:block}
.logo svg{width:40px;height:40px;display:block}
h1{font-size:20px;font-weight:700;letter-spacing:-.4px}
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
.pill.ink{color:var(--text)}
.hero{background:#fff;border-color:rgba(255,33,111,.18);padding:15px 22px 24px 15px}
.who{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.who img{width:40px;height:40px;border-radius:50%;object-fit:cover;display:block;flex:none;box-shadow:0 0 0 1px var(--line)}
.who b{font-size:18px;font-weight:700;letter-spacing:-.3px}
.big{font-size:clamp(22px,6.4vw,40px);font-weight:700;letter-spacing:-.8px;line-height:1.15;white-space:nowrap}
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
@media (max-width:860px){.side{background:#fff;position:fixed;z-index:30;left:0;top:50px;height:calc(100vh - 50px);transform:translateX(-105%);transition:transform .2s ease;box-shadow:var(--shadow)}body.nav-open .side{transform:none}.backdrop{position:fixed;top:50px;right:0;bottom:0;left:0;background:rgba(10,10,10,.36);z-index:20}body.nav-open .backdrop{display:block}.menu-btn{display:grid}main{padding:16px 16px calc(32px + env(safe-area-inset-bottom))}header{padding:0 16px}}
</style>
</head>
<body>
<header>
<button class="menu-btn" id="menuBtn" type="button" aria-label="Open menu"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
<div class="header-brand"><div class="logo" aria-hidden="true"><svg viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg"><path d="M695.411 668.917C688.302 672.37 681.057 668.578 679.838 661.13L679.771 661.062C662.099 553 625.198 447.036 572.521 348.927C568.932 342.156 570.422 333.896 576.041 331.323C629.057 306.135 712.745 348.047 755.672 440.469C798.937 532.891 766.708 636.146 695.411 668.917Z" fill="#FF216F"/><path d="M215 540C215 360.505 360.505 215 540 215C719.495 215 865 360.505 865 540C865 719.495 719.495 865 540 865C360.505 865 215 719.495 215 540ZM430.245 581.505C482.651 704.938 606.286 770.479 706.427 727.958C806.568 685.438 845.297 550.901 792.891 427.536C740.484 304.104 616.849 238.562 516.708 281.083C416.568 323.604 377.839 458.141 430.245 581.505Z" fill-rule="evenodd" clip-rule="evenodd" fill="#FF216F"/></svg></div><h1>Polyester</h1></div>
<div class="live" id="live"><span class="dot"></span><span id="updated">Loading</span></div>
</header>
<div class="shell">
<aside class="side" id="side">
<nav class="nav" id="nav">
<button class="navbtn on" type="button" data-nav="all"><svg viewBox="0 0 24 24"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>Overview</button>
<button class="navbtn" type="button" data-nav="volume"><svg viewBox="0 0 24 24"><path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 15l4-5 3 3 5-7"/></svg>Volume</button>
<button class="navbtn" type="button" data-nav="bot"><svg viewBox="0 0 24 24"><rect x="5" y="8" width="14" height="10" rx="2"/><path d="M12 8V5"/><path d="M9 13h.01M15 13h.01"/></svg>Bot</button>
<button class="navbtn" type="button" data-nav="activity"><svg viewBox="0 0 24 24"><path d="M4 19V10"/><path d="M10 19V5"/><path d="M16 19v-7"/><path d="M22 19H2"/></svg>Activity</button>
<button class="navbtn" type="button" data-nav="vip"><svg viewBox="0 0 24 24"><path d="M12 3l2.2 4.6L19 8.2l-3.5 3.4.8 4.9L12 14.8 7.7 16.5l.8-4.9L5 8.2l4.8-.6L12 3z"/></svg>VIP</button>
<button class="navbtn" type="button" data-nav="balances"><svg viewBox="0 0 24 24"><ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7"/><path d="M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/></svg>Balances</button>
</nav>
<div class="side-foot">Read only</div>
</aside>
<div class="backdrop" id="backdrop"></div>
<main>

<div id="content"><section class="skel wide"></section><section class="skel wide"></section><section class="skel"></section><section class="skel"></section></div>
</main>
</div>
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
let view = "all";
function pane(node, name) { if (node) node.dataset.pane = name; return node; }
function applyView() {
  document.body.dataset.view = view;
  for (const b of document.querySelectorAll(".navbtn")) b.classList.toggle("on", b.dataset.nav === view);
  for (const s of document.querySelectorAll("[data-pane]")) s.hidden = view !== "all" && s.dataset.pane !== view;
}

function render(d) {
  document.getElementById("content").textContent = "";

  const acc = d.account;
  const hero = pane(el("section", "hero wide"), "volume");
  document.getElementById("content").append(hero);
  const who = el("div", "who"), pic = document.createElement("img");
  pic.alt = "";
  pic.src = "data:image/jpeg;base64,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";
  who.append(pic, el("b", "", "Rehan"));
  hero.append(who);
  if (!acc) missing(hero);
  else {
    hero.append(el("div", "big", "Volume $" + compact(acc.lifetime.volume) + " " + String.fromCharCode(92) + " $10M"));
    const chips = el("div", "chips");
    chips.append(el("span", "pill gold", "Checkpoint 4"));
    chips.append(el("span", "pill ink", "Since 20 Dec 2026"));
    hero.append(chips);
    const tiles = el("div", "tiles wide");
    for (const [label, value] of [["Today", money(acc.today.volume)], ["Last 30 days", money(acc.month.volume)], ["Total trades", whole(acc.lifetime.trades)], ["Total fees", money(acc.lifetime.fees)]]) {
      const t = el("section", "tile");
      t.append(el("div", "label", label), el("div", "value", value));
      tiles.append(t);
    }
    pane(tiles, "volume"); document.getElementById("content").append(tiles);
  }

  const j = d.bot && d.bot.job;
  const bot = pane(card("Trading bot", "wide", !d.bot ? "" : j ? "Running" : "Idle", j ? "on" : ""), "bot");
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
    const chart = pane(card("Last 7 days", "wide", money(week) + " total"), "activity");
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

  const v = pane(card("VIP status", ""), "vip");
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

  const w = pane(card("Balances", ""), "balances");
  if (!d.balances) missing(w);
  else if (!d.balances.length) w.append(el("div", "sub", "No balances."));
  else for (const x of d.balances) {
    const r = el("div", "row"), coin = el("div", "coin");
    coin.append(el("i", "", x.symbol.slice(0, 1)), el("em", "", x.symbol));
    r.append(coin, el("b", "", qty(x.available) + (x.reserved > 0 ? " (+" + qty(x.reserved) + " reserved)" : "")));
    w.append(r);
  }
  applyView();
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
for (const b of document.querySelectorAll(".navbtn")) b.addEventListener("click", () => { view = b.dataset.nav; applyView(); document.body.classList.remove("nav-open"); });
document.getElementById("menuBtn").addEventListener("click", () => document.body.classList.toggle("nav-open"));
document.getElementById("backdrop").addEventListener("click", () => document.body.classList.remove("nav-open"));
load();
setInterval(load, 20000);
document.addEventListener("visibilitychange", load);
</script>
</body>
</html>`;
