import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dashboardData } from "../src/dashboard-data.js";
import { PAGE } from "../src/dashboard-page.js";

const hash = (value: string) => createHash("sha256").update(value).digest();
const COOKIE = "poly_dash";
const WEEK = 60 * 60 * 24 * 7;

const LOGO = `<svg viewBox="0 0 1080 1080" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><path d="M695.411 668.917C688.302 672.37 681.057 668.578 679.838 661.13L679.771 661.062C662.099 553 625.198 447.036 572.521 348.927C568.932 342.156 570.422 333.896 576.041 331.323C629.057 306.135 712.745 348.047 755.672 440.469C798.937 532.891 766.708 636.146 695.411 668.917Z" fill="#FF216F"/><path d="M215 540C215 360.505 360.505 215 540 215C719.495 215 865 360.505 865 540C865 719.495 719.495 865 540 865C360.505 865 215 719.495 215 540ZM430.245 581.505C482.651 704.938 606.286 770.479 706.427 727.958C806.568 685.438 845.297 550.901 792.891 427.536C740.484 304.104 616.849 238.562 516.708 281.083C416.568 323.604 377.839 458.141 430.245 581.505Z" fill-rule="evenodd" clip-rule="evenodd" fill="#FF216F"/></svg>`;

function loginPage(failed: boolean): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex">
<meta name="theme-color" content="#F7F7F7">
<title>Sign in · Polyester</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@500;600;700&display=swap" rel="stylesheet">
<style>
:root{color-scheme:light;--bg:#F7F7F7;--line:rgba(10,10,10,.08);--text:#0A0A0A;--muted:#5C5C5C;--pink:#FF216F}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;overflow:hidden;overscroll-behavior:none}
body{position:fixed;inset:0;height:100dvh;display:grid;place-items:center;padding:16px;background:var(--bg);color:var(--text);font:500 14px/1.5 Inter,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
.card{width:min(100%,400px);max-height:100%;background:#fff;border:1px solid var(--line);border-top:3px solid var(--pink);border-radius:18px;box-shadow:0 1px 2px rgba(10,10,10,.04),0 16px 40px rgba(10,10,10,.06);padding:28px 24px 24px}
.brand{display:flex;align-items:center;gap:12px;margin-bottom:18px}
.logo{width:44px;height:44px;flex:none}
.logo svg{width:44px;height:44px;display:block}
h1{font-size:20px;font-weight:700;letter-spacing:-.4px}
.sub{color:var(--muted);font-size:12.5px;font-weight:500;margin-top:1px}
label{display:block;font-size:12px;font-weight:600;color:var(--muted);margin:12px 0 6px}
input{width:100%;height:46px;border:1px solid var(--line);border-radius:12px;padding:0 14px;font:inherit;color:var(--text);background:#fff;outline:none}
input:focus{border-color:var(--pink);box-shadow:0 0 0 4px rgba(255,33,111,.12)}
.error{margin-top:12px;background:#fff1f2;color:#be123c;border-radius:12px;padding:10px 12px;font-size:13px;font-weight:600}
button{width:100%;height:46px;margin-top:16px;border:0;border-radius:12px;background:var(--pink);color:#fff;font:inherit;font-weight:700;cursor:pointer}
button:hover{filter:brightness(.96)}
button:active{transform:translateY(1px)}
</style>
</head>
<body>
<form class="card" method="post" action="/dashboard">
<div class="brand"><div class="logo">${LOGO}</div><div><h1>Polyester</h1><div class="sub">Sign in to the dashboard</div></div></div>
${failed ? `<div class="error">That username or password is not correct.</div>` : ""}
<label for="username">Username</label>
<input id="username" name="username" autocomplete="username" autocapitalize="none" autocorrect="off" spellcheck="false" required>
<label for="password">Password</label>
<input id="password" name="password" type="password" autocomplete="current-password" required>
<button type="submit">Sign in</button>
</form>
</body>
</html>`;
}

function same(a: string, b: string): boolean {
  const left = hash(a);
  const right = hash(b);
  return left.length === right.length && timingSafeEqual(left, right);
}

function token(password: string, exp: number): string {
  const payload = String(exp);
  const mac = createHmac("sha256", password).update(payload).digest("base64url");
  return `${payload}.${mac}`;
}

function cookieValue(header: string | undefined): string {
  const part = header?.split(";").map((item) => item.trim()).find((item) => item.startsWith(`${COOKIE}=`));
  return part ? decodeURIComponent(part.slice(COOKIE.length + 1)) : "";
}

function sessionOk(header: string | undefined, password: string): boolean {
  const value = cookieValue(header);
  const dot = value.indexOf(".");
  if (dot < 1) return false;
  const exp = Number(value.slice(0, dot));
  if (!Number.isFinite(exp) || exp < Date.now()) return false;
  const given = Buffer.from(value.slice(dot + 1));
  const expected = Buffer.from(token(password, exp).slice(dot + 1));
  return given.length === expected.length && timingSafeEqual(given, expected);
}

function readForm(req: IncomingMessage & { body?: unknown }): Promise<URLSearchParams> {
  const body = req.body;
  if (body && typeof body === "object" && !Buffer.isBuffer(body)) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(body as Record<string, unknown>)) params.set(key, String(value ?? ""));
    return Promise.resolve(params);
  }
  if (typeof body === "string") return Promise.resolve(new URLSearchParams(body));
  if (Buffer.isBuffer(body)) return Promise.resolve(new URLSearchParams(body.toString("utf8")));
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on("end", () => resolve(new URLSearchParams(Buffer.concat(chunks).toString("utf8"))));
    req.on("error", reject);
  });
}

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  const reply = (status: number, type: string, body: string) => {
    res.statusCode = status;
    res.setHeader("Content-Type", `${type}; charset=utf-8`);
    res.end(body);
  };
  const password = process.env.DASHBOARD_PASSWORD;
  const user = process.env.DASHBOARD_USERNAME?.trim().toLowerCase();
  if (!user || !password || password.length < 8) {
    return reply(503, "text/plain", "Dashboard is off. Add DASHBOARD_USERNAME and DASHBOARD_PASSWORD (8+ characters) in Vercel and redeploy.");
  }
  // Signs the session cookie, so changing either value signs everyone out.
  const secret = `${user}\n${password}`;

  if (req.method === "POST") {
    const form = await readForm(req);
    const username = form.get("username")?.trim() ?? "";
    const given = form.get("password") ?? "";
    // Both are always compared, so the reply does not reveal which one was wrong.
    const userOk = same(username.toLowerCase(), user);
    const passwordOk = same(given, password);
    if (!userOk || !passwordOk) {
      await new Promise((resolve) => setTimeout(resolve, 1500));
      res.statusCode = 303;
      res.setHeader("Location", "/dashboard?error=1");
      return void res.end();
    }
    const exp = Date.now() + WEEK * 1000;
    res.setHeader("Set-Cookie", `${COOKIE}=${token(secret, exp)}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=${WEEK}`);
    res.statusCode = 303;
    res.setHeader("Location", "/dashboard");
    return void res.end();
  }

  if (req.method !== "GET") return reply(405, "text/plain", "Method not allowed");
  const ok = sessionOk(req.headers.cookie, secret);
  if (!ok) {
    if (new URL(req.url ?? "/", "http://x").searchParams.get("data")) return reply(401, "application/json", "{}");
    const failed = new URL(req.url ?? "/", "http://x").searchParams.get("error") === "1";
    return reply(200, "text/html", loginPage(failed));
  }
  if (new URL(req.url ?? "/", "http://x").searchParams.get("data")) {
    return reply(200, "application/json", JSON.stringify(await dashboardData()));
  }
  return reply(200, "text/html", PAGE);
}
