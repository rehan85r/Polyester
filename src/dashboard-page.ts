import { AGENT_AVATAR } from "./dashboard-avatar.js";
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
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400..600&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
<style>
:root{
  color-scheme:light;
  --bg:#F7F7F7;
  --card:#FFFFFF;
  --line:rgba(10,10,10,.08);
  --text:#0A0A0A;
  --muted:#6B6F76;
  --pink:#FF216F;
  --positive:#12a36a;
  --shadow:0 1px 2px rgba(10,10,10,.04),0 10px 28px rgba(10,10,10,.05);
}
*{box-sizing:border-box;margin:0;padding:0}
body{letter-spacing:-.01em;background:var(--bg);color:var(--text);font:400 14px/1.5 InterVariable,Inter,system-ui,-apple-system,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums;min-height:100vh;-webkit-font-smoothing:antialiased}
.shell{display:flex;min-height:calc(100vh - 50px)}
.side{width:232px;flex:none;background:#fff;border-right:1px solid var(--line);padding:18px 12px 16px;display:flex;flex-direction:column;position:sticky;top:50px;height:calc(100vh - 50px)}
.brand{display:flex;align-items:center;gap:10px;padding:4px 8px 18px}
.brand strong{font-size:16px;font-weight:500;letter-spacing:-.3px}
.brand span{display:block;color:var(--muted);font-size:11px;font-weight:500;margin-top:1px}
.nav{display:flex;flex-direction:column;gap:4px}
.navbtn{width:100%;text-align:left;border:0;background:transparent;border-radius:6px;padding:10px 12px;font:inherit;font-weight:500;color:var(--muted);cursor:pointer;display:flex;align-items:center;gap:10px}
.navbtn svg{width:18px;height:18px;flex:none;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.navbtn.on{background:#fff0f6;color:var(--pink)}
.navbtn:hover{background:#F7F7F7}
.navbtn.on:hover{background:#fff0f6}
.side-foot{margin-top:auto;padding:12px 10px 4px;color:var(--muted);font-size:11.5px;font-weight:500}
.backdrop{display:none}
.menu-btn{display:none;width:30px;height:30px;border:0;border-radius:6px;background:transparent;color:var(--text);cursor:pointer;place-items:center}
.menu-btn svg{width:30px;height:30px;stroke:currentColor;fill:none;stroke-width:1.8;stroke-linecap:round}
main{flex:1;min-width:0;max-width:1080px;margin:0;padding:20px 20px calc(40px + env(safe-area-inset-bottom))}
header{height:50px;display:flex;align-items:center;gap:5px;padding:0 20px;border-bottom:1px solid var(--line);background:#fff;position:sticky;top:0;z-index:40}
.header-brand{display:flex;align-items:center;gap:5px;min-width:0}
.logo{width:40px;height:40px;flex:none;display:block}
.logo svg{width:40px;height:40px;display:block}
h1{font-size:20px;font-weight:500;letter-spacing:-.4px}
.sub{color:var(--muted);font-size:12.5px;font-weight:400;margin-top:1px}
.live{margin-left:auto;position:relative;display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--muted);background:#fff;border:1px solid var(--line);border-radius:6px;padding:7px 12px;white-space:nowrap}
.dot{width:8px;height:8px;border-radius:50%;background:var(--positive);box-shadow:0 0 0 4px rgba(18,163,106,.16)}
.live.err .dot{background:#e11d48;box-shadow:0 0 0 4px rgba(225,29,72,.16)}
#content{display:grid;gap:14px}
section{background:var(--card);border:1px solid var(--line);border-radius:8px;padding:20px;min-width:0;}
h2{font-size:14px;font-weight:500;letter-spacing:-.01em;color:var(--text);margin-bottom:16px}
.head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:16px}
.head h2{margin:0}
.pill{font-size:11.5px;font-weight:500;border-radius:6px;padding:5px 11px;background:#F7F7F7;color:var(--muted);white-space:nowrap}
.pill.on{background:#ecfdf5;color:#047857}
.pill.ink{color:var(--text)}
.hero{background:#fff;padding:18px 16px 20px}
.meter-top{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.kicker{font-size:18px;font-weight:500;letter-spacing:-.3px;color:var(--text)}
.fig{display:flex;align-items:baseline;gap:6px;white-space:nowrap}
.fig b{font-size:18px;font-weight:500;letter-spacing:-.3px}
.fig span{color:#9a9a9a;font-size:18px;font-weight:500}
.bar-row{display:flex;align-items:center;gap:14px;margin-top:22px}
.vbar{position:relative;flex:1;height:8px;border-radius:99px;background:#ececec;overflow:visible}
.vfill{position:absolute;left:0;top:0;height:8px;width:0;border-radius:99px;background:#FF216F}
.knob{position:absolute;top:50%;width:14px;height:14px;border-radius:50%;background:#fff;border:2px solid #FF216F;transform:translate(-50%,-50%)}
.vbadge{width:50px;height:50px;flex:none;border-radius:50%;border:1.5px solid #FF216F;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px}
.vbadge svg{width:16px;height:16px;display:block;color:#FF216F}
.vbadge b{font-size:10px;font-weight:500;color:var(--text);line-height:1.1}
.with-icon{display:flex;align-items:center;gap:6px}
.vicon{width:16px;height:16px;flex:none;display:grid;place-items:center;color:var(--muted)}
.vicon svg{width:16px;height:16px;display:block}
.avatar{display:inline-block;width:40px;height:40px;margin:-6px 10px 0 0;vertical-align:middle;border-radius:50%;background:url(${AGENT_AVATAR}) center/cover;box-shadow:inset 0 0 0 1px var(--line)}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.chips .pill{background:#F7F7F7;border:1px solid var(--line)}
.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.tile{padding:16px}
.tile .label{color:var(--muted);font-size:13px;font-weight:400}
.tile .value{font-size:clamp(18px,5.6vw,22px);font-weight:500;letter-spacing:-.02em;margin-top:8px;overflow-wrap:anywhere}
.row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--line)}
.row span{color:var(--muted);font-weight:400}
.row b{text-align:right;font-weight:500}
.row:last-child{padding-bottom:0}
.track{height:8px;background:#ececec;border-radius:99px;overflow:hidden;margin:14px 0 8px}
.fill{height:100%;border-radius:99px;background:var(--pink)}
.between{display:flex;justify-content:space-between;gap:10px;color:var(--muted);font-size:12.5px;margin-bottom:14px}
.idle{display:flex;align-items:center;gap:12px;margin-bottom:16px;color:var(--muted)}
.idle i{width:40px;height:40px;border-radius:6px;background:#F7F7F7;display:grid;place-items:center;font-style:normal}
.idle i svg{width:18px;height:18px;display:block}
.readout{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-bottom:16px}
.readout b{font-size:26px;font-weight:500;letter-spacing:-.7px}
.readout span{color:var(--muted);font-size:13px}
.bars{display:flex;gap:8px;height:180px;background:repeating-linear-gradient(to top,rgba(10,10,10,.08) 0 1px,transparent 1px 36px);background-position:0 -24px;background-size:100% calc(100% - 24px);background-repeat:no-repeat}
.col{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:8px;background:none;border:0;color:var(--muted);font:inherit;font-size:11px;cursor:pointer}
.stem{flex:1;width:100%;display:flex;align-items:flex-end;justify-content:center}
.bar{width:100%;max-width:42px;min-height:3px;border-radius:8px 8px 3px 3px;background:rgba(255,33,111,.35)}
.col.sel .bar{background:var(--pink)}
.col.sel{color:var(--text);font-weight:500}
.col:focus-visible{outline:2px solid var(--pink);border-radius:8px}
.vip{display:flex;align-items:center;gap:20px;margin-bottom:16px}
.ring{width:112px;height:112px;flex:none;border-radius:50%;display:grid;place-items:center;position:relative}
.ring:before{content:"";position:absolute;inset:10px;border-radius:50%;background:var(--card)}
.ring div{position:relative;text-align:center;font-weight:500;font-size:20px;line-height:1.15}
.ring small{display:block;color:var(--muted);font-size:11px;font-weight:500}
.vip p{color:var(--muted);font-size:13px}
.vip strong{display:block;color:var(--pink);font-size:19px;font-weight:500;margin:3px 0 8px}
.coin{display:flex;align-items:center;gap:12px}
.coin i{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:500;font-size:12px;background:#fff0f6;border:1px solid rgba(255,33,111,.2);color:var(--pink)}
.coin em{font-style:normal;color:var(--text);font-weight:500}
.skel{height:120px;background:linear-gradient(90deg,#fff 30%,#F7F7F7 50%,#fff 70%);background-size:200% 100%;animation:sh 1.3s linear infinite}
@keyframes sh{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.skel{animation:none}}
@media (min-width:780px){#content{grid-template-columns:repeat(2,minmax(0,1fr))}.wide{grid-column:1/-1}.tiles{grid-template-columns:repeat(4,minmax(0,1fr))}}
@media (max-width:860px){.side{background:#fff;position:fixed;z-index:30;left:0;top:50px;height:calc(100vh - 50px);transform:translateX(-105%);transition:transform .2s ease;}body.nav-open .side{transform:none}.backdrop{position:fixed;top:50px;right:0;bottom:0;left:0;background:rgba(10,10,10,.36);z-index:20}body.nav-open .backdrop{display:block}.menu-btn{display:grid}main{padding:16px 16px calc(32px + env(safe-area-inset-bottom))}header{padding:0 16px}}
</style>
</head>
<body>
<header>
<button class="menu-btn" id="menuBtn" type="button" aria-label="Open menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16"/><path d="M4 12h16"/><path d="M4 19h16"/></svg></button>
<div class="header-brand"><div class="logo" aria-hidden="true"><svg viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg"><path d="M695.411 668.917C688.302 672.37 681.057 668.578 679.838 661.13L679.771 661.062C662.099 553 625.198 447.036 572.521 348.927C568.932 342.156 570.422 333.896 576.041 331.323C629.057 306.135 712.745 348.047 755.672 440.469C798.937 532.891 766.708 636.146 695.411 668.917Z" fill="#FF216F"/><path d="M215 540C215 360.505 360.505 215 540 215C719.495 215 865 360.505 865 540C865 719.495 719.495 865 540 865C360.505 865 215 719.495 215 540ZM430.245 581.505C482.651 704.938 606.286 770.479 706.427 727.958C806.568 685.438 845.297 550.901 792.891 427.536C740.484 304.104 616.849 238.562 516.708 281.083C416.568 323.604 377.839 458.141 430.245 581.505Z" fill-rule="evenodd" clip-rule="evenodd" fill="#FF216F"/></svg></div><h1>Polyester</h1></div>
<div class="live" id="live"><span class="dot"></span><span id="updated">Loading</span></div>
</header>
<div class="shell">
<aside class="side" id="side">
<nav class="nav" id="nav">
<button class="navbtn on" type="button" data-nav="all"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="7" height="7" x="3" y="3" rx="1"/><rect width="7" height="7" x="14" y="3" rx="1"/><rect width="7" height="7" x="14" y="14" rx="1"/><rect width="7" height="7" x="3" y="14" rx="1"/></svg>Overview</button>
<button class="navbtn" type="button" data-nav="volume"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/></svg>Volume</button>
<button class="navbtn" type="button" data-nav="bot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 8V4H8"/><rect width="16" height="12" x="4" y="8" rx="2"/><path d="M2 14h2"/><path d="M20 14h2"/><path d="M15 13v2"/><path d="M9 13v2"/></svg>Agent</button>
<button class="navbtn" type="button" data-nav="activity"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/></svg>Activity</button>
<button class="navbtn" type="button" data-nav="vip"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.12 2.12 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.12 2.12 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.12 2.12 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.12 2.12 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.12 2.12 0 0 0 1.597-1.16z"/></svg>VIP</button>
<button class="navbtn" type="button" data-nav="balances"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>Balances</button>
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
const shortUsd = n => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(n);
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
  if (!acc) missing(hero);
  else {
    const steps = {1:[1e5,5e4],2:[5e5,1e5],3:[1e6,2.5e5],4:[5e6,5e5],5:[1e7,1e6],6:[2.5e7,2.5e6],7:[5e7,5e6],8:[1e8,1e7],9:[2.5e8,2.5e7],10:[5e8,0]};
    const live = d.vip;
    const goal = live && live.nextTier ? live.nextTier : live && live.tier < 10 ? live.tier + 1 : live ? live.tier : 5;
    const step = steps[goal] || steps[5];
    const done = live ? Number(live.volume) : Number(acc.lifetime.volume);
    const target = live && live.nextVolume > 0 ? Number(live.nextVolume) : step[0];
    const pct = target > 0 ? Math.max(0, Math.min(100, done / target * 100)) : 100;
    const meter = el("div", "meter");
    const top = el("div", "meter-top");
    const fig = el("div", "fig");
    fig.append(el("b", "", "$" + compact(done)), el("span", "", "/ $" + compact(target)));
    top.append(el("div", "kicker", "Volume"), fig);
    const row = el("div", "bar-row");
    const track = el("div", "vbar"), fill = el("div", "vfill"), knob = el("i", "knob");
    fill.style.width = pct + "%";
    knob.style.left = pct + "%";
    track.append(fill, knob);
    const vip = el("div", "vbadge");
    vip.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.83 2.38a2 2 0 0 1 2.34 0l8 5.74a2 2 0 0 1 .73 2.25l-3.04 9.26a2 2 0 0 1-1.9 1.37H7.04a2 2 0 0 1-1.9-1.37L2.1 10.37a2 2 0 0 1 .73-2.25z"/></svg>';
    vip.append(el("b", "", "VIP " + goal));
    row.append(track, vip);
    meter.append(top, row);
    hero.append(meter);
    if (acc.lifetime.since) {
      const chips = el("div", "chips");
      chips.append(el("span", "pill ink", "Since " + new Date(acc.lifetime.since).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })));
      hero.append(chips);
    }
    const tiles = el("div", "tiles wide");
    for (const [label, value] of [["Balance", d.balanceUsd == null ? "\u2014" : "$" + shortUsd(d.balanceUsd)], ["Today Volume", money(acc.today.volume)], ["Total Trades", whole(acc.lifetime.trades)], ["Total Fees", money(acc.lifetime.fees)]]) {
      const t = el("section", "tile");
      t.append(el("div", "label", label), el("div", "value", value));
      const art = { "Balance": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>', "Today Volume": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 21v-6"/><path d="M12 21V3"/><path d="M19 21V9"/></svg>', "Total Trades": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/></svg>', "Total Fees": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17V7"/><path d="M16 8h-6a2 2 0 0 0 0 4h4a2 2 0 0 1 0 4H8"/><path d="M4 3a1 1 0 0 1 1-1 1.3 1.3 0 0 1 .7.2l.933.6a1.3 1.3 0 0 0 1.4 0l.934-.6a1.3 1.3 0 0 1 1.4 0l.933.6a1.3 1.3 0 0 0 1.4 0l.933-.6a1.3 1.3 0 0 1 1.4 0l.934.6a1.3 1.3 0 0 0 1.4 0l.933-.6A1.3 1.3 0 0 1 19 2a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1 1.3 1.3 0 0 1-.7-.2l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.934.6a1.3 1.3 0 0 1-1.4 0l-.933-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-1.4 0l-.934-.6a1.3 1.3 0 0 0-1.4 0l-.933.6a1.3 1.3 0 0 1-.7.2 1 1 0 0 1-1-1z"/></svg>' }[label];
      if (art) {
        const icon = el("div", "vicon");
        icon.setAttribute("aria-hidden", "true");
        icon.innerHTML = art;
        t.firstChild.classList.add("with-icon");
        t.firstChild.prepend(icon);
      }
      tiles.append(t);
    }
    pane(tiles, "volume"); document.getElementById("content").append(tiles);
  }

  const j = d.bot && d.bot.job;
  const bot = pane(card("Trading Agent", "wide", !d.bot ? "" : j ? "Running" : "Idle", j ? "on" : ""), "bot");
    const face = el("span", "avatar");
    face.setAttribute("aria-hidden", "true");
    bot.querySelector("h2").prepend(face);
  if (!d.bot) missing(bot);
  else {
    if (!j) {
      const idle = el("div", "idle"), mark = el("i"); mark.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/></svg>'; idle.append(mark, el("span", "", "No job is running right now.")); bot.append(idle);
    } else {
      const out = el("div", "readout"); bot.append(out); out.append(el("b", "", money(j.done)), el("span", "", "of " + money(j.target)));
      const track = el("div", "track"), fill = el("div", "fill"); fill.style.width = pctOf(j.done, j.target) + "%"; track.append(fill);
      const info = el("div", "between"); info.append(el("span", "", j.type + " orders"), el("span", "", Math.floor(pctOf(j.done, j.target)) + "% complete"));
      bot.append(track, info);
      row(bot, j.type === "Limit" ? "Filled orders" : "Swaps", whole(j.fills));
      if (j.canceled !== undefined) row(bot, "Canceled orders", whole(j.canceled));
      row(bot, "Running time", whole(Math.max(1, (Date.now() - new Date(j.startedAt)) / 60000)) + " min");
    }
    row(bot, "Agent lifetime volume", money(d.bot.lifetime));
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

// Telegram passes the signed launch data in the address after "#". Reading it here avoids loading a script from telegram.org.
const initData = new URLSearchParams(location.hash.slice(1)).get("tgWebAppData") || "";
function tell(eventType) {
  try {
    if (window.TelegramWebviewProxy) window.TelegramWebviewProxy.postEvent(eventType, "");
    else if (window.external && typeof window.external.notify === "function") window.external.notify(JSON.stringify({ eventType }));
    else if (window.parent !== window) window.parent.postMessage(JSON.stringify({ eventType }), "https://web.telegram.org");
  } catch (e) {}
}
if (initData) { tell("web_app_ready"); tell("web_app_expand"); }
const CACHE = "polyester-dashboard";
let busy = false;
async function load() {
  if (busy || document.hidden) return;
  busy = true;
  const live = document.getElementById("live"), label = document.getElementById("updated");
  try {
    const r = await fetch("/api/dashboard?data=1", { cache: "no-store", headers: { "X-Telegram-Init-Data": initData } });
    if (r.status === 401) {
      try { localStorage.removeItem(CACHE); } catch (e) {}
      document.getElementById("content").replaceChildren(el("section", "wide", "Open this dashboard from your Telegram bot. If it is already open there, close it and open it again."));
      live.classList.add("err");
      label.textContent = "Locked";
      busy = false;
      return;
    }
    if (!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json();
    render(d);
    try { localStorage.setItem(CACHE, JSON.stringify(d)); } catch (e) {}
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
if (initData) {
  // Show the last figures at once, then replace them with fresh ones.
  try {
    const last = JSON.parse(localStorage.getItem(CACHE));
    if (last) { render(last); document.getElementById("updated").textContent = "Updating"; }
  } catch (e) {}
  load();
  setInterval(load, 20000);
  document.addEventListener("visibilitychange", load);
} else {
  document.title = "Not found";
  document.body.textContent = "404 - Not found";
}
</script>
</body>
</html>`;
