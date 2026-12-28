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
<link href="https://fonts.googleapis.com/css2?family=Geist:wght@400..700&display=swap" rel="stylesheet" media="print" onload="this.media='all'">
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
body{letter-spacing:-.01em;background:var(--bg);color:var(--text);font:400 14px/1.5 Geist,InterVariable,Inter,system-ui,-apple-system,"Segoe UI",sans-serif;font-variant-numeric:tabular-nums;min-height:100vh;-webkit-font-smoothing:antialiased}
main{min-width:0;max-width:1080px;margin:0 auto;padding:16px 16px calc(32px + env(safe-area-inset-bottom))}
.sub{color:var(--muted);font-size:12.5px;font-weight:400;margin-top:1px}
#content{display:grid;gap:14px}
section{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:20px;min-width:0;}
h2{font-size:14px;font-weight:500;letter-spacing:-.01em;color:var(--text);margin-bottom:16px}
.head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:16px}
.head h2{margin:0}
.pill{font-size:11.5px;font-weight:500;border-radius:6px;padding:5px 11px;background:#F7F7F7;color:var(--muted);white-space:nowrap}
.pill.on{background:#ecfdf5;color:#047857}
.pill.ink{color:var(--text)}
.hero{position:relative;overflow:hidden;background:#0F1117;color:#fff;padding:14px;border-radius:20px;border-color:#0F1117;height:170px;display:flex;flex-direction:column}
.hero:before{content:"";position:absolute;right:-52px;top:-42px;width:220px;height:220px;background-image:radial-gradient(circle,#FF216F 1.35px,transparent 1.6px);background-size:13px 13px;-webkit-mask-image:radial-gradient(circle at 58% 46%,#000 18%,transparent 68%);mask-image:radial-gradient(circle at 58% 46%,#000 18%,transparent 68%);pointer-events:none}
.hero:after{content:"";position:absolute;right:-28px;top:-20px;width:176px;height:176px;border-radius:50%;border:1px solid rgba(255,33,111,.35);pointer-events:none}
.hero-top,.hero-fig,.hero-pills{position:relative}
.hero-top{display:flex;justify-content:space-between;align-items:flex-start;gap:12px}
.since{display:flex;align-items:center;gap:6px;color:rgba(255,255,255,.8);font-size:15px;font-weight:500}.since svg{width:16px;height:16px;display:block;flex:none}
.vipchip{display:flex;align-items:center;gap:6px;background:#23232a;color:#fff;border-radius:15px;height:36px;padding:0 12px 0 10px;font-size:13px;font-weight:600;box-shadow:inset 0 0 0 1px rgba(255,255,255,.06)}
.vipchip svg{width:14px;height:14px;display:block;color:#FF216F;flex:none}
.hero-fig{display:flex;align-items:baseline;gap:8px;margin-top:12px}
.hero-fig b{font-size:25px;font-weight:600;letter-spacing:-.045em;line-height:1}
.hero-fig span{color:#8e8e98;font-size:15px;font-weight:500}
.hero-pills{display:flex;gap:10px;margin-top:auto}
.pctpill{position:relative;overflow:hidden;flex:1;display:flex;align-items:center;justify-content:center;gap:7px;height:50px;border-radius:999px;background:#fff;color:#16161a;font-size:15px;font-weight:600;padding-bottom:6px}
.pctpill .bolt{width:15px;height:15px;color:#FF216F;flex:none}
.pctpill .wave{position:absolute;left:0;right:0;bottom:0;width:100%;height:16px}
.leftpill{flex:1;display:flex;align-items:center;justify-content:space-between;gap:12px;height:36px;border-radius:15px;background:rgba(255,255,255,.04);color:#fff;border:1px solid rgba(255,255,255,.12);font-size:13px;font-weight:600;padding:0 19px;white-space:nowrap}.leftpill span:last-child{color:#fff}.vt{position:relative;flex:1;height:8px;border-radius:99px;background:#2c2d34}.vtfill{position:absolute;left:0;top:0;height:8px;width:0;border-radius:99px;background:linear-gradient(90deg,#F43F5E,#FB7185 55%,#FBBF5C)}.vthead{position:absolute;top:50%;width:16px;height:16px;border-radius:50%;transform:translate(-50%,-50%);background:#FDA4AF;border:2.5px solid #0f1016;box-shadow:0 0 14px 2px rgba(244,63,94,.55);box-sizing:border-box}
.tiles{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.tile{min-height:120px;padding:15px 12px 15px 15px;display:flex;flex-direction:column;justify-content:space-between;color:#fff;border:0;border-radius:20px}
.tile.pink{background:#FF216F}
.tile.ink{background:#059669}
.tile.blue{background:#2457E6}
.tile.green{background:#161922}
.tile .label{color:#fff;font-size:15px;font-weight:500;white-space:nowrap}
.tile-top,.tile-bot{display:flex;align-items:center;justify-content:space-between;gap:8px}
.tile-top{align-items:flex-start}.tile-top .label{line-height:1}.tile-top .tile-ico{margin-top:-6px}
.tile-ico{width:34px;height:34px;display:grid;place-items:center;flex:none}
.tile-ico svg{width:32px;height:32px;display:block}
.tile .value{font-size:25px;font-weight:600;letter-spacing:-.04em;line-height:1;margin:0}
.chev{width:28px;height:28px;margin-right:3px;border-radius:50%;background:rgba(255,255,255,.18);display:grid;place-items:center;flex:none}.chev svg{width:16px;height:16px;display:block}

.track{height:8px;background:#ececec;border-radius:99px;overflow:hidden;margin:14px 0 8px}
.fill{height:100%;border-radius:99px;background:var(--pink)}
.between{display:flex;justify-content:space-between;gap:10px;color:var(--muted);font-size:12.5px;margin-bottom:14px}
.agent{background:#10131A;color:#fff;border:0;border-radius:20px;padding:15px}
.agent-top{display:flex;align-items:center;gap:10px}
.agent-ico{width:45px;height:45px;flex:none;display:block}
.agent-copy{flex:1;min-width:0}
.agent-copy h2{margin:0;color:#fff;font-size:18px;font-weight:600;letter-spacing:-.02em}
.agent-copy p{margin-top:2px;color:#9b9ba4;font-size:13px;font-weight:400}
.agent-pill{display:flex;align-items:center;gap:6px;flex:none;background:#2a2a32;color:#e4e4ea;border-radius:15px;padding:7px 12px;font-size:13px;font-weight:500}
.agent-pill i{width:8px;height:8px;border-radius:50%;background:#F59E0B;display:block}
.agent-pill.on i{background:#34d399}
.run-head{display:flex;justify-content:space-between;align-items:center;gap:10px;font-size:13px;font-weight:400;color:#c9c9d0}
.run-head em{font-size:13px;font-style:normal;font-weight:400;color:#FF216F}
.run-track{height:10px;border-radius:99px;background:#2a2a32;overflow:hidden;margin-top:10px}
.run-track div{height:100%;border-radius:99px;background:#FF216F}
.run-ends{display:flex;justify-content:space-between;gap:10px;margin-top:6px;font-size:12px;color:#8e8e98}
.run-boxes{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:6px;margin-top:14px}
.run-boxes div{background:#1f1f27;border-radius:15px;padding:10px 4px;text-align:center}
.run-boxes span{display:block;color:#8e8e98;font-size:12px}
.run-boxes b{display:block;font-size:15px;font-weight:600;white-space:nowrap}
.run-head em.ago{color:#c9c9d0}
.agent-line{height:1px;background:rgba(255,255,255,.12);margin:14px 0 10px}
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
.week{background:#059669;border:0;border-radius:20px;color:#fff;padding:15px}.week h2,.week .readout b,.week .col.sel{color:#fff}.week .readout span,.week .col{color:rgba(255,255,255,.85)}.week .pill{background:rgba(255,255,255,.14);color:#fff}.week .bars{background-image:repeating-linear-gradient(to top,rgba(255,255,255,.12) 0 1px,transparent 1px 36px)}.week .bar{background:rgba(255,255,255,.4)}.week .col.sel .bar{background:#fff}.week .col:focus-visible{outline-color:#fff}
.week h2{display:flex;align-items:center;gap:8px;white-space:nowrap;font-size:15px}.week h2 svg{width:18px;height:18px;flex:none}
.week .pill{font-size:12px}
.run-boxes div:nth-child(1){box-shadow:inset 0 3px 0 #34D399}.run-boxes div:nth-child(2){box-shadow:inset 0 3px 0 #FF4D8D}.run-boxes div:nth-child(3){box-shadow:inset 0 3px 0 #60A5FA}.run-boxes div:nth-child(4){box-shadow:inset 0 3px 0 #FBBF24}
.skel{height:120px;background:linear-gradient(90deg,#fff 30%,#F7F7F7 50%,#fff 70%);background-size:200% 100%;animation:sh 1.3s linear infinite}
@keyframes sh{to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){.skel{animation:none}}
@media (min-width:780px){#content{grid-template-columns:repeat(2,minmax(0,1fr))}.wide{grid-column:1/-1}}

</style>
</head>
<body>
<main>
<div id="content"><section class="skel wide"></section><section class="skel wide"></section><section class="skel"></section><section class="skel"></section></div>
</main>
<script>
const whole = n => Math.floor(Number(n) + 1e-6).toLocaleString("en-US");
const money = n => "$" + whole(n);
const compact = n => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(n);
const shortUsd = n => new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 }).format(n);
const floored = n => { const unit = n >= 1e6 ? 1e5 : n >= 1e3 ? 100 : 0; return compact(unit ? Math.floor(n / unit) * unit : n); };
const dayName = s => new Date(s + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const card = (title, cls, pill, pillCls) => {
  const s = el("section", cls), head = el("div", "head");
  head.append(el("h2", "", title));
  if (pill) head.append(el("span", "pill " + (pillCls || ""), pill));
  s.append(head); document.getElementById("content").append(s); return s;
};
const pctOf = (a, b) => b > 0 ? Math.min(100, a / b * 100) : 0;
const missing = s => s.append(el("div", "sub", "Could not load this section."));
let selected = null;
function pane(node) { return node; }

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
    const top = el("div", "hero-top");
    const since = el("div", "since");
    since.innerHTML = '<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="6" y="20" width="6" height="10" rx="2" fill="currentColor"/><rect x="15" y="14" width="6" height="16" rx="2" fill="currentColor"/><rect x="24" y="7" width="6" height="23" rx="2" fill="currentColor"/></svg>';
    since.append(el("span", "", "Total Volume"));
    top.append(since);
    const vip = el("div", "vipchip");
    vip.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2.2 21.2 8.8 17.7 20.2H6.3L2.8 8.8Z"/></svg>';
    vip.append(el("span", "", "VIP " + (live && live.tier != null ? live.tier : goal)));
    top.append(vip);
    const fig = el("div", "hero-fig");
    fig.append(el("b", "", "$" + compact(done >= 1e6 ? Math.floor(done / 1e5) * 1e5 : done)), el("span", "", "/ $" + shortUsd(target)));
    const pills = el("div", "hero-pills");
    const leftEl = el("div", "leftpill");
    const nowTier = live && live.tier != null ? live.tier : goal;
    leftEl.append(el("span", "", "VIP " + nowTier));
    const vt = el("span", "vt");
    const vtfill = el("i", "vtfill");
    vtfill.style.width = pct + "%";
    const vthead = el("i", "vthead");
    vthead.style.left = pct + "%";
    vt.append(vtfill, vthead);
    leftEl.append(vt, el("span", "", "VIP " + goal));
    pills.append(leftEl);
    hero.append(top, fig, pills);
    const tiles = el("div", "tiles wide");
    const specs = [
      ["pink", "Balance", d.balanceUsd == null ? "\u2014" : "$" + shortUsd(d.balanceUsd), '<svg style="width:25px;height:25px" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>'],
      ["ink", "1D Volume", "$" + floored(acc.today.volume), '<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="6" y="20" width="6" height="10" rx="2" fill="#fff"/><rect x="15" y="14" width="6" height="16" rx="2" fill="#fff"/><rect x="24" y="7" width="6" height="23" rx="2" fill="#fff"/></svg>'],
      ["blue", "Total Trades", floored(acc.lifetime.trades), '<svg style="width:25px;height:25px" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 3 4 7l4 4"/><path d="M4 7h16"/><path d="m16 21 4-4-4-4"/><path d="M20 17H4"/></svg>'],
      ["green", "Total Fees", "$" + floored(acc.lifetime.fees), '<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="9" y="6" width="18" height="24" rx="4" fill="rgba(255,255,255,.18)" stroke="#fff" stroke-width="1.6"/><path d="M13 14h10M13 19h10M13 24h6" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>']
    ];
    for (const spec of specs) {
      const t = el("section", "tile " + spec[0]);
      const head = el("div", "tile-top");
      const ico = el("div", "tile-ico");
      ico.innerHTML = spec[3];
      head.append(el("div", "label", spec[1]), ico);
      const foot = el("div", "tile-bot");
      const chev = el("span", "chev");
      chev.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
      foot.append(el("div", "value", spec[2]), chev);
      t.append(head, foot);
      tiles.append(t);
    }
    pane(tiles, "volume"); document.getElementById("content").append(tiles);
  }

  const j = d.bot && d.bot.job;
  const bot = pane(el("section", "agent wide"), "bot");
  document.getElementById("content").append(bot);
  if (!d.bot) missing(bot);
  else {
    const top = el("div", "agent-top");
    const ico = el("img", "agent-ico");
    ico.src = "${AGENT_AVATAR}"; ico.alt = "";
    const copy = el("div", "agent-copy");
    copy.append(el("h2", "", "Poly Agent"));
    if (j) copy.append(el("p", "", Math.floor(pctOf(j.done, j.target)) + "% \u2022 Complete"));
    const pill = el("div", j ? "agent-pill on" : "agent-pill");
    pill.append(el("i"), el("span", "", j ? "Running" : "Idle"));
    top.append(ico, copy, pill);
    bot.append(top);
    const head = (label, value, cls) => { const h = el("div", "run-head"); h.append(el("span", "", label), el("em", cls || "", value)); return h; };
    const ago = at => { if (!at) return ""; const m = Math.max(0, Math.floor((Date.now() - new Date(at)) / 60000)); return m < 1 ? "Just now" : m < 60 ? m + "m Ago" : m < 1440 ? Math.floor(m / 60) + "h Ago" : Math.floor(m / 1440) + "d Ago"; };
    const boxes = items => {
      const grid = el("div", "run-boxes");
      for (const [label, value] of items) { const box = el("div"); box.append(el("span", "", label), el("b", "", value)); grid.append(box); }
      return grid;
    };
    const mins = n => n == null ? "\u2014" : whole(n) + "m";
    const last = d.bot.last;
    const cost = n => n == null ? "\u2014" : "$" + Math.floor(n).toLocaleString("en-US");
    if (j) {
      const pct = Math.floor(pctOf(j.done, j.target));
      const track = el("div", "run-track"), fill = el("div"), ends = el("div", "run-ends");
      fill.style.width = pctOf(j.done, j.target) + "%"; track.append(fill);
      ends.append(el("span", "", j.done === null ? "\u2014" : money(j.done)), el("span", "", money(j.target)));
      const items = j.type === "Limit" ? [["Filled", whole(j.fills)], ["Canceled", whole(j.canceled)]] : [["Swaps", whole(j.fills)]];
      items.unshift(["Fees", cost(j.fees)]);
      items.push(["Time", mins(Math.max(1, (Date.now() - new Date(j.startedAt)) / 60000))]);
      bot.append(el("div", "agent-line"), head(j.type + " Order", pct + "%"), track, ends, boxes(items));
    } else if (last) {
      bot.append(el("div", "agent-line"), head("Last Run \u00b7 " + (last.completed ? "Completed" : "Stopped"), ago(last.ended), "ago"),
        boxes([["Volume", "$" + (last.volume >= 1e6 ? floored(last.volume) : compact(Math.floor(last.volume >= 1e3 ? last.volume / 1e3 : last.volume) * (last.volume >= 1e3 ? 1e3 : 1)))], ["Fees", cost(last.fees)], [last.type === "Limit" ? "Orders" : "Swaps", whole(last.orders)], ["Time", mins(last.minutes)]]));
    }
  }

  if (d.daily) {
    const week = d.daily.reduce((sum, x) => sum + x.volume, 0);
    const chart = pane(card("Last 7D Volume", "wide week", "$" + floored(week) + " Total"), "activity");
    chart.querySelector("h2").insertAdjacentHTML("afterbegin", '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="3" y="12" width="4.5" height="9" rx="1.2"/><rect x="9.75" y="7" width="4.5" height="14" rx="1.2"/><rect x="16.5" y="3" width="4.5" height="18" rx="1.2"/></svg>');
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
  try {
    const r = await fetch("/api/dashboard?data=1", { cache: "no-store", headers: { "X-Telegram-Init-Data": initData } });
    if (r.status === 401) {
      try { localStorage.removeItem(CACHE); } catch (e) {}
      document.getElementById("content").replaceChildren(el("section", "wide", "Open this dashboard from your Telegram bot. If it is already open there, close it and open it again."));
      busy = false;
      return;
    }
    if (!r.ok) throw new Error("HTTP " + r.status);
    const d = await r.json();
    render(d);
    try { localStorage.setItem(CACHE, JSON.stringify(d)); } catch (e) {}
  } catch (e) {}
  busy = false;
}
if (initData) {
  // Show the last figures at once, then replace them with fresh ones.
  try {
    const last = JSON.parse(localStorage.getItem(CACHE));
    if (last) render(last);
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
