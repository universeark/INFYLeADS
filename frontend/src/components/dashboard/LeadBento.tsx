// @ts-nocheck
import * as React from 'react';

export interface LeadBentoData {
  history: { date: string; newLeads: number; enriched: number; qualified: number }[];
  followUps: { name: string; date: string; value: number }[];
  goals: { name: string; progress: number; target: number }[];
  outreachFlow: { months: string[]; sent: number[][]; replies: number[][] };
  engines: { name: string; symbol: string; share: number; change: string; trend: number[] }[];
  enginesTotal?: number;
  enginesDelta?: string;
  replyRatePct?: number;
  cacheHitPct?: number;
  weeklyDelta?: string;
  weeklyActivity: { days: string[]; values: number[] };
  cacheSavedUsd: number;
  pipelineValueUsd: number;
}

export interface LeadBentoProps {
  data: LeadBentoData;
  title?: string;
  subtitle?: string;
  mode: 'personal' | 'b2b';
  onModeChange: (m: 'personal' | 'b2b') => void;
  onNavigate?: (path: string) => void;
  className?: string;
}

const CSS = `.fpb{font-family:Geist,Inter,ui-sans-serif,system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased;color:#fff;width:100%}
.fpb *{box-sizing:border-box}
.fpb .fpb-c{border-radius:28px;position:relative;padding:20px 22px 22px;background:rgba(0,0,0,.45);backdrop-filter:blur(18px);color:#fff;border:1px solid rgba(255,255,255,.1)}
.fpb{--acc:#E8FF1F;--t1:#fff;--t2:rgba(255,255,255,.56);--t3:rgba(255,255,255,.38);--hair:rgba(255,255,255,.14);--ease:cubic-bezier(.32,.72,0,1);
    --newl:#FFFFFF;--enr:#A9B2FF;--qual:#FFB37A}
.fpb .top{display:flex;align-items:center;gap:14px;min-height:44px;margin-bottom:16px}
.fpb .top h1{margin:0;font-size:28px;font-weight:700;letter-spacing:-.03em;flex:1}
.fpb .top h1 span{font-weight:500;color:rgba(255,255,255,.68);font-size:14.5px;letter-spacing:-.01em;margin-left:12px}
.fpb .seg{display:flex;padding:3px;gap:2px;border-radius:14px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.12)}
.fpb .seg button{border:0;height:28px;min-width:44px;padding:0 12px;border-radius:11px;background:transparent;color:var(--t2);font:600 12.5px Geist,Inter,sans-serif;cursor:pointer;transition:background .25s,color .25s}
.fpb .seg button[aria-pressed="true"]{background:#fff;color:#0b0b0c}
.fpb .seg button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.fpb .ctrls{display:flex;gap:10px;flex-wrap:wrap}
.fpb .grid{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:14px}
.fpb .h1{height:376px}
.fpb .h2{height:168px}
.fpb .h3{height:330px}
.fpb #nw{grid-column:span 8}
.fpb #alloc{grid-column:span 4}
.fpb .kpi{grid-column:span 3}
.fpb #flow{grid-column:span 5}
.fpb #crypto{grid-column:span 4}
.fpb #stocks{grid-column:span 3}
@media (max-width:1199px){.fpb #nw{grid-column:span 12}
.fpb #alloc{grid-column:span 6;grid-row:span 2;height:auto}
.fpb .kpi{grid-column:span 6}
.fpb #flow{grid-column:span 12}
.fpb #crypto,.fpb #stocks{grid-column:span 6}}
@media (max-width:767px){.fpb .fpb-c{padding:16px 14px}
.fpb .top{flex-wrap:wrap;height:auto;gap:12px}
.fpb .top h1{flex:1;font-size:24px}
.fpb .top h1 span{display:block;margin:4px 0 0}
.fpb .ctrls{order:3;flex:1 0 100%;justify-content:space-between}
.fpb #nw{height:420px}
.fpb #nw .legend{flex:1 0 100%;order:3;margin-top:8px}
.fpb #nw .hrow{flex-wrap:wrap}
.fpb #nw .nrow{flex-wrap:wrap;gap:6px 16px}
.fpb #alloc{grid-column:span 12;grid-row:auto;height:376px}
.fpb .kpi{grid-column:span 6}
.fpb #crypto,.fpb #stocks{grid-column:span 12}
.fpb .grid{gap:12px}}
@media (max-width:520px){.fpb .kpi{grid-column:span 12}}
.fpb .card{position:relative;border-radius:28px;overflow:hidden;opacity:0;transform:translateY(14px) scale(.985);transition:opacity .7s ease,transform .9s var(--ease)}
.fpb .in .card{opacity:1;transform:none}
.fpb .card .rim{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),inset 0 0 0 1px rgba(255,255,255,.06);pointer-events:none;z-index:9}
.fpb .g{position:absolute;inset:0}
.fpb .core{position:absolute;left:10%;right:10%;top:16%;bottom:-6%;border-radius:90px;filter:blur(60px)}
.fpb .glass{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(20px)}
.fpb .glass .rim{display:none}
.fpb .in-c{position:absolute;inset:0;padding:22px 24px;z-index:2}
.fpb .ttl{font-size:18px;font-weight:600;letter-spacing:-.02em;display:flex;align-items:center;gap:8px}
.fpb .cap{font-size:11.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:var(--t2)}
.fpb .big{font-size:40px;font-weight:200;letter-spacing:-.04em;line-height:1;font-variant-numeric:tabular-nums}
.fpb .delta{font:600 12.5px "Geist Mono","JetBrains Mono",monospace;color:var(--acc);letter-spacing:-.02em}
.fpb .muted{font-size:12.5px;color:var(--t3);font-weight:500;letter-spacing:-.01em}
.fpb .chip{display:inline-flex;align-items:center;height:22px;padding:0 9px;border-radius:11px;background:rgba(0,0,0,.85);color:#fff;font:600 11px "Geist Mono","JetBrains Mono",monospace;letter-spacing:-.02em}
.fpb .legend{display:flex;gap:16px;font-size:12px;font-weight:500;color:var(--t2)}
.fpb .legend span{display:inline-flex;align-items:center;gap:6px}
.fpb .legend i{width:8px;height:8px;border-radius:50%}
.fpb .row{display:flex;align-items:center;gap:12px}
.fpb .mono{font-family:"Geist Mono","JetBrains Mono",monospace;font-variant-numeric:tabular-nums}
.fpb .dots circle{transition:opacity .26s,transform .26s;transform-box:fill-box;transform-origin:center}
.fpb .tip{position:fixed;z-index:50;pointer-events:none;background:rgba(14,14,16,.92);color:#fff;border:1px solid rgba(255,255,255,.12);border-radius:14px;padding:9px 11px;font-size:12px;
    backdrop-filter:blur(16px);box-shadow:0 12px 30px -10px rgba(0,0,0,.6);opacity:0;transform:translateY(4px);transition:opacity .15s,transform .15s;white-space:nowrap;min-width:150px}
.fpb .tip.on{opacity:1;transform:none}
.fpb .tip .t{color:var(--t2);margin-bottom:5px;font-weight:500}
.fpb .tip .r{display:flex;justify-content:space-between;gap:14px;align-items:center;line-height:19px}
.fpb .tip .r span{display:inline-flex;align-items:center;gap:6px;color:var(--t2)}
.fpb .tip i{width:7px;height:7px;border-radius:50%}
.fpb .tip b{font:500 12px "Geist Mono","JetBrains Mono",monospace}
@media (prefers-reduced-motion: reduce){.fpb .card{transition:none}}`;

const esc = (v) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const markup = (o) => `<div class="fpb-c canvas">
  <div class="top">
    <h1 id="bento-title">${esc(o.title)}<span id="bento-sub">${esc(o.subtitle)}</span></h1>
    <div class="ctrls">
      <div class="seg" id="period" role="group" aria-label="Period"></div>
      <div class="seg" id="unit" role="group" aria-label="Metric unit"></div>
    </div>
  </div>
  <div class="grid" id="grid">
    <section class="card h1" id="nw" aria-label="Lead pipeline value"></section>
    <section class="card h1" id="alloc" aria-label="Qualification breakdown"></section>
    <section class="card h2 kpi" id="ret" aria-label="Reply conversion"></section>
    <section class="card glass h2 kpi" id="cash" aria-label="Cache savings"></section>
    <section class="card glass h2 kpi" id="pay" aria-label="Next follow-ups"></section>
    <section class="card glass h2 kpi" id="goals" aria-label="Outreach goals"></section>
    <section class="card h3" id="flow" aria-label="Outreach vs replies"></section>
    <section class="card h3" id="crypto" aria-label="Discovery engines"></section>
    <section class="card h3" id="stocks" aria-label="Weekly lead activity"></section>
  </div>
</div>
<div class="tip" id="tip"></div>`;

function mount(root, data, currentMode, onModeChange, onNavigate) {
  let alive = true;
  const frames = new Set();
  const RAF = (cb) => {
    if (!alive) return 0;
    const id = requestAnimationFrame((t) => {
      frames.delete(id);
      if (alive) cb(t);
    });
    frames.add(id);
    return id;
  };
  const $id = (id) => root.querySelector('#' + id);

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ACC = '#E8FF1F',
    T2 = 'rgba(255,255,255,.56)',
    T3 = 'rgba(255,255,255,.38)',
    HAIR = 'rgba(255,255,255,.14)';
  const COL = { newLeads: '#FFFFFF', enriched: '#A9B2FF', qualified: '#FFB37A' };
  const ease = (t) => 1 - Math.pow(1 - t, 3);
  const NS = 'http://www.w3.org/2000/svg';
  const el = (t, a = {}, p) => {
    const e = document.createElementNS(NS, t);
    for (const k in a) e.setAttribute(k, a[k]);
    p && p.appendChild(e);
    return e;
  };

  const S = { period: '1Y', unit: 'USD', mode: currentMode };
  const RATE = { USD: 1, LEADS: 0.008 };
  const fmtVal = (v, { compact = false } = {}) => {
    const scaled = v * (S.unit === 'USD' ? 1 : RATE.LEADS);
    const sym = S.unit === 'USD' ? '$' : '';
    const suf = S.unit === 'USD' ? '' : ' leads';
    if (compact && Math.abs(scaled) >= 1000) {
      return sym + (scaled / 1000).toFixed(Math.abs(scaled) >= 10000 ? 0 : 1) + 'K' + suf;
    }
    return (
      (scaled < 0 ? '−' : '') +
      sym +
      Math.round(Math.abs(scaled)).toLocaleString('en-US') +
      suf
    );
  };

  const H = data.history.map((h) => ({
    d: new Date(h.date),
    newLeads: h.newLeads,
    enriched: h.enriched,
    qualified: h.qualified,
  }));

  function series() {
    if (S.period === 'All')
      return H.map((h) => ({
        ...h,
        l: h.d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
      }));
    if (S.period === '1Y')
      return H.slice(-12).map((h) => ({
        ...h,
        l: h.d.toLocaleDateString('en-US', { month: 'short' }),
      }));
    const n = S.period === '3M' ? 13 : 5,
      src = H.slice(S.period === '3M' ? -4 : -2),
      out = [];
    for (let k = 0; k < n; k++) {
      const f = (k / (n - 1)) * (src.length - 1),
        i = Math.min(src.length - 2, Math.floor(f)),
        t = f - i,
        a = src[i],
        b = src[i + 1],
        w = Math.sin(k * 1.7) * 0.012;
      const d = new Date(H[H.length - 1].d.getTime() - (n - 1 - k) * 7 * 864e5);
      out.push({
        d,
        l: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        newLeads: (a.newLeads + (b.newLeads - a.newLeads) * t) * (1 + w * 0.3),
        enriched: (a.enriched + (b.enriched - a.enriched) * t) * (1 + w),
        qualified: (a.qualified + (b.qualified - a.qualified) * t) * (1 + w * 2.2),
      });
    }
    return out;
  }
  const total = (p) => p.newLeads + p.enriched + p.qualified;

  function bg({ top, base, bottom, core }) {
    return `<div class="g" style="background:linear-gradient(180deg,${top} 0%,${base} 36%,${base} 74%,${bottom} 100%)"></div><div class="core" style="background:${core}"></div>`;
  }
  const GR = {
    blue: { top: '#b9a6ff', base: '#2e43ff', bottom: '#6d7dff', core: '#05082a' },
    graph: { top: '#9a9aa8', base: '#3a3a44', bottom: '#55555f', core: '#060608' },
    pink: { top: '#ffb3d6', base: '#ff2a85', bottom: '#ff6aa8', core: '#3a031c' },
    copper: { top: '#f6bf96', base: '#c2683a', bottom: '#dc8a5c', core: '#1d0b05' },
    green: { top: '#a6e8c8', base: '#36956f', bottom: '#58b58c', core: '#061d15' },
    lime: { top: '#f4ffb8', base: '#a3c400', bottom: '#c9e03a', core: '#121700' },
  };
  function smoothPath(P, move = true) {
    let d = (move ? 'M' : 'L') + `${P[0][0]},${P[0][1]}`;
    for (let i = 0; i < P.length - 1; i++) {
      const p0 = P[i - 1] || P[i],
        p1 = P[i],
        p2 = P[i + 1],
        p3 = P[i + 2] || p2,
        k = 0.17;
      d += `C${p1[0] + (p2[0] - p0[0]) * k},${p1[1] + (p2[1] - p0[1]) * k} ${
        p2[0] - (p3[0] - p1[0]) * k
      },${p2[1] - (p3[1] - p1[1]) * k} ${p2[0]},${p2[1]}`;
    }
    return d;
  }
  const P2 = (r, a) => [r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180)];
  const F = {
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
    '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
    '3': ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    '$': ['00100', '01111', '10100', '01110', '00101', '11110', '00100'],
    '#': ['01010', '11111', '01010', '01010', '11111', '01010', '00000'],
    ',': ['0', '0', '0', '0', '0', '1', '1'],
    ' ': ['00', '00', '00', '00', '00', '00', '00'],
  };
  function DotNumber(host, pitch) {
    const cols = 48,
      svg = el('svg', { class: 'dots', 'aria-hidden': 'true' }, host),
      cells = [];
    for (let c = 0; c < cols; c++)
      for (let r = 0; r < 7; r++) {
        const ci = el(
          'circle',
          { cx: c * pitch + pitch / 2, cy: r * pitch + pitch / 2, r: pitch * 0.36, fill: '#fff', opacity: 0 },
          svg
        );
        ci.style.transitionDelay = c * 7 + 'ms';
        cells.push([c, r, ci]);
      }
    const set = (t) => {
      const on = new Set();
      let x = 0;
      for (const ch of t) {
        const g = F[ch] || F[' '];
        const w = g[0].length;
        for (let r = 0; r < 7; r++) for (let k = 0; k < w; k++) if (g[r][k] === '1') on.add((x + k) * 8 + r);
        x += w + 1;
      }
      const used = Math.max(1, x - 1);
      for (const [c, r, ci] of cells) {
        const v = on.has(c * 8 + r);
        ci.setAttribute('opacity', v ? 1 : c < used ? 0.08 : 0);
        ci.style.transform = v ? 'none' : 'scale(.55)';
      }
      svg.setAttribute('width', used * pitch);
      svg.setAttribute('height', 7 * pitch);
      svg.setAttribute('viewBox', `0 0 ${used * pitch} ${7 * pitch}`);
    };
    let raf = 0,
      cur = 0;
    return {
      count(to, dur = 900) {
        cancelAnimationFrame(raf);
        const from = cur,
          t0 = performance.now();
        let last = '';
        const f = (now) => {
          const t = reduce ? 1 : Math.min(1, (now - t0) / dur);
          cur = from + (to - from) * ease(t);
          const mult = S.unit === 'USD' ? 1 : RATE.LEADS;
          const prefix = S.unit === 'USD' ? '$' : '#';
          const s = prefix + Math.round(cur * mult).toLocaleString('en-US');
          if (s !== last) {
            set(s);
            last = s;
          }
          if (t < 1) raf = RAF(f);
        };
        raf = RAF(f);
      },
    };
  }
  function tween(node, to, fmt, dur = 900) {
    const from = +node.dataset.v || 0,
      t0 = performance.now();
    node.dataset.v = to;
    (function f(now) {
      const t = reduce ? 1 : Math.min(1, (now - t0) / dur);
      node.textContent = fmt(from + (to - from) * ease(t));
      if (t < 1) RAF(f);
    })(t0);
  }
  const tip = $id('tip');
  function showTip(x, y, title, rows) {
    tip.innerHTML =
      `<div class="t">${title}</div>` +
      rows
        .map(
          ([k, v, c]) =>
            `<div class="r"><span>${c ? `<i style="background:${c}"></i>` : ''}${k}</span><b>${v}</b></div>`
        )
        .join('');
    tip.classList.add('on');
    const r = tip.getBoundingClientRect();
    let L = x + 16,
      T = y - r.height - 14;
    if (L + r.width > innerWidth - 8) L = x - r.width - 16;
    if (T < 8) T = y + 16;
    tip.style.left = L + 'px';
    tip.style.top = T + 'px';
  }
  const hideTip = () => tip.classList.remove('on');

  /* ---- 1. Pipeline / Lead Stream ---- */
  const nw = $id('nw');
  nw.innerHTML = `${bg(GR.blue)}<div class="in-c">
    <div class="row hrow" style="justify-content:space-between">
      <div class="ttl" style="cursor:pointer" id="nw-title">${
        currentMode === 'personal' ? 'Personal Pipeline' : 'Pipeline Value'
      }</div>
      <div class="legend">
        <span><i style="background:${COL.newLeads}"></i>Discovered</span>
        <span><i style="background:${COL.enriched}"></i>Enriched</span>
        <span><i style="background:${COL.qualified}"></i>AI Qualified</span>
      </div>
    </div>
    <div class="row nrow" style="margin-top:16px;align-items:flex-end;gap:16px">
      <div class="nwn"></div>
      <div style="padding-bottom:6px"><div class="delta nwd"></div><div class="muted nwc" style="margin-top:3px"></div></div>
    </div>
    <svg class="nws" style="position:absolute;left:0;right:0;bottom:0;display:block" aria-hidden="true"></svg>
  </div><div class="rim"></div>`;
  nw.querySelector('#nw-title').onclick = () => onNavigate && onNavigate('/pipeline');
  const nwNum = DotNumber(nw.querySelector('.nwn'), innerWidth < 520 ? 5.4 : 7);
  let nwGrow = 0,
    nwRaf = 0,
    nwData = null;

  function drawNW() {
    const svg = nw.querySelector('.nws'),
      W = nw.clientWidth,
      Hh = 226,
      top = 26,
      bot = 26,
      mid = top + (Hh - top - bot) / 2;
    svg.setAttribute('width', W);
    svg.setAttribute('height', Hh);
    svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
    const D = nwData,
      n = D.length,
      tots = D.map(total),
      mx = Math.max(...tots),
      mn = Math.min(...tots),
      floor = mn - (mx - mn) * 0.9,
      half = (Hh - top - bot) / 2;
    const k = (p) => {
      const tp = total(p);
      if (tp <= 0 || mx <= 0 || mx === floor) return 0;
      return (((tp - floor) / (mx - floor)) * half * 2) / tp;
    };
    const X = (i) => -20 + (i / (n - 1)) * (W + 40);
    const g = ease(nwGrow);
    const lay = D.map((p) => {
      const q = (k(p) * g) / 2,
        f = p.newLeads * q,
        s = p.enriched * q,
        c = p.qualified * q;
      return { f, fs: f + s, fsc: f + s + c };
    });
    const band = (key) => {
      const T = D.map((p, i) => [X(i), mid - lay[i][key]]),
        B = D.map((p, i) => [X(i), mid + lay[i][key]]).reverse();
      return smoothPath(T) + smoothPath(B, false) + 'Z';
    };
    const marks = [Math.round((n - 1) * 0.18), Math.round((n - 1) * 0.55), n - 1];
    svg.innerHTML = `
      <defs><linearGradient id="nwf" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".25" stop-color="#fff" stop-opacity="1"/></linearGradient>
        <mask id="nwm"><rect width="${W}" height="${Hh}" fill="url(#nwf)"/></mask></defs>
      <g mask="url(#nwm)"><path d="${band('fsc')}" fill="${COL.qualified}" opacity=".95"/><path d="${band('fs')}" fill="${COL.enriched}"/><path d="${band('f')}" fill="${COL.newLeads}" opacity=".95"/></g>
      ${marks
        .map((i, idx) => {
          const x = Math.min(W - 36, Math.max(36, X(i)));
          const t = total(D[i]);
          return `<g style="opacity:${g > 0.6 ? 1 : 0};transition:opacity .4s ${idx * 0.08}s">
            <line x1="${x}" x2="${x}" y1="${top - 4}" y2="${Hh - bot + 4}" stroke="rgba(0,0,0,.55)" stroke-width="1.5"/>
            <rect x="${x - 36}" y="${top - 14}" width="72" height="22" rx="11" fill="#000"/><text x="${x}" y="${top + 1}" text-anchor="middle" font-size="11" font-weight="600" fill="#fff" font-family="Geist Mono,monospace">${fmtVal(t, { compact: true })}</text>
            <rect x="${x - 30}" y="${Hh - bot - 8}" width="60" height="22" rx="11" fill="#000"/><text x="${x}" y="${Hh - bot + 7}" text-anchor="middle" font-size="10.5" font-weight="500" fill="rgba(255,255,255,.7)" font-family="Geist Mono,monospace">${D[i].l}</text></g>`;
        })
        .join('')}
      <line class="hl" y1="${top}" y2="${Hh - bot}" stroke="#fff" stroke-width="1.5" opacity="0"/>
      <rect width="${W}" height="${Hh}" fill="transparent" class="hit"/>`;
    const hit = svg.querySelector('.hit'),
      hl = svg.querySelector('.hl');
    hit.onpointermove = (e) => {
      const r = svg.getBoundingClientRect(),
        z = r.width / W,
        x = (e.clientX - r.left) / z;
      const i = Math.max(0, Math.min(n - 1, Math.round(((x + 20) / (W + 40)) * (n - 1))));
      const p = D[i];
      hl.setAttribute('x1', X(i));
      hl.setAttribute('x2', X(i));
      hl.setAttribute('opacity', 1);
      showTip(r.left + X(i) * z, r.top + (mid - lay[i].fsc) * z, p.l, [
        ['AI Qualified', fmtVal(p.qualified), COL.qualified],
        ['Enriched', fmtVal(p.enriched), COL.enriched],
        ['Discovered', fmtVal(p.newLeads), COL.newLeads],
        ['Total', fmtVal(total(p))],
      ]);
    };
    hit.onpointerleave = () => {
      hl.setAttribute('opacity', 0);
      hideTip();
    };
  }
  function updateNW() {
    nwData = series();
    const D = nwData,
      a = total(D[0]),
      b = total(D[D.length - 1]);
    nwNum.count(b);
    const pct = a > 0 ? Math.abs(((b - a) / a) * 100).toFixed(1) : '0.0';
    nw.querySelector('.nwd').textContent = (b >= a ? '↑ ' : '↓ ') + pct + '%';
    nw.querySelector('.nwc').textContent =
      (b >= a ? '+' : '−') +
      fmtVal(Math.abs(b - a)) +
      ' ' +
      { '1M': 'this month', '3M': 'in 3 months', '1Y': 'this year', All: 'all time' }[S.period];
    cancelAnimationFrame(nwRaf);
    const t0 = performance.now();
    nwGrow = 0;
    const f = (now) => {
      nwGrow = reduce ? 1 : Math.min(1, (now - t0) / 1100);
      drawNW();
      if (nwGrow < 1) nwRaf = RAF(f);
    };
    nwRaf = RAF(f);
  }

  /* ---- 2. Allocation / ICP Half-Gauge ---- */
  const al = $id('alloc');
  al.innerHTML = `${bg(GR.graph)}<div class="in-c">
    <div class="row" style="justify-content:space-between"><div class="ttl">ICP Fit Split</div><span class="chip" style="background:rgba(255,255,255,.12)">Target ≥ 80</span></div>
    <svg class="alg" width="300" height="168" viewBox="-150 -150 300 168" style="position:absolute;left:50%;margin-left:-150px;top:70px" aria-hidden="true"></svg>
    <div class="all" style="position:absolute;left:24px;right:24px;bottom:20px"></div></div><div class="rim"></div>`;
  function updateAlloc() {
    const p = nwData[nwData.length - 1],
      t = total(p),
      fr = t > 0
        ? { enriched: p.enriched / t, qualified: p.qualified / t, newLeads: p.newLeads / t }
        : { enriched: 0, qualified: 0, newLeads: 0 };
    const n = 56,
      svg = al.querySelector('.alg');
    let s = '';
    for (let i = 0; i <= n; i++) {
      const f = i / n,
        a = 180 + f * 180,
        cls = t === 0 ? 'newLeads' : f <= fr.enriched ? 'enriched' : f <= fr.enriched + fr.qualified ? 'qualified' : 'newLeads';
      const [x1, y1] = P2(136, a),
        [x2, y2] = P2(i % 7 === 0 ? 112 : 118, a);
      s += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${COL[cls]}" stroke-opacity="${cls === 'newLeads' ? 0.25 : 1}" stroke-width="3.2" stroke-linecap="round" style="opacity:0;animation:tk .4s ${i * 12}ms forwards"/>`;
    }
    const inv = Math.round((fr.enriched + fr.qualified) * 100);
    s += `<text y="-22" text-anchor="middle" font-family="Geist,Inter" font-weight="200" font-size="52" fill="#fff" letter-spacing="-2">${inv}<tspan font-size="17" dy="-24" fill="${T2}">%</tspan></text><text y="0" text-anchor="middle" font-size="12" font-weight="500" fill="${T3}" font-family="Geist,Inter">verified</text>`;
    svg.innerHTML = `<style>@keyframes tk{to{opacity:1}}</style>` + s;
    al.querySelector('.all').innerHTML = [
      ['Enriched', fr.enriched, p.enriched, 'enriched'],
      ['AI Qualified', fr.qualified, p.qualified, 'qualified'],
      ['Raw Discovered', fr.newLeads, p.newLeads, 'newLeads'],
    ]
      .map(
        ([k, f, v, c], i) =>
          `<div class="row" style="height:30px;${i ? 'border-top:1px solid rgba(255,255,255,.1)' : ''}"><i style="width:8px;height:8px;border-radius:50%;background:${COL[c]}"></i><span style="flex:1;font-size:13px;font-weight:600">${k}</span><span class="mono muted" style="width:44px;text-align:right">${Math.round(f * 100)}%</span><span class="mono" style="width:76px;text-align:right;font-size:13px">${fmtVal(v, { compact: true })}</span></div>`
      )
      .join('');
  }

  /* ---- 3. Solid Lime KPI: Positive Reply Rate ---- */
  const ret = $id('ret');
  ret.innerHTML = `${bg(GR.lime)}<div class="in-c"><div class="row" style="justify-content:space-between"><div class="cap" style="color:rgba(0,0,0,.6)">Reply conversion</div><span class="chip rtc">+0</span></div>
    <div style="position:absolute;left:22px;bottom:32px;display:flex;align-items:center;gap:8px"><svg width="30" height="36" viewBox="0 0 34 40" aria-hidden="true"><path d="M17 37V5M5 17L17 5l12 12" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>
      <span class="big rtv" style="font-size:52px;color:#fff">0%</span></div>
    <div class="rtp" style="position:absolute;left:24px;bottom:14px;font-size:11.5px;color:rgba(0,0,0,.6);font-weight:600"></div></div><div class="rim"></div>`;
  function updateRet(curData) {
    const D = nwData,
      inv0 = D[0].enriched + D[0].qualified,
      inv1 = D[D.length - 1].enriched + D[D.length - 1].qualified,
      r = curData.replyRatePct ?? (inv0 > 0 ? ((inv1 - inv0) / inv0) * 100 : 0);
    tween(ret.querySelector('.rtv'), r, (v) => v.toFixed(1) + '%');
    ret.querySelector('.rtc').textContent = '+' + fmtVal(Math.max(0, inv1 - inv0), { compact: true });
    ret.querySelector('.rtp').textContent =
      'Qualified + replies · ' +
      { '1M': 'last month', '3M': 'last 3 months', '1Y': 'last 12 months', All: 'all time' }[S.period];
  }

  /* ---- 4. Glass KPI: Cache Savings ---- */
  const cash = $id('cash');
  cash.innerHTML = `<div class="in-c"><div class="row" style="justify-content:space-between"><div class="cap">Cache saved</div><span class="muted">Zero waste</span></div>
    <div class="row" style="margin-top:14px;align-items:baseline;justify-content:space-between"><span class="big csv" style="font-size:38px">$0</span><span class="mono" style="font-size:20px;font-weight:500"><span class="crw">0</span><span class="muted" style="font-size:12px"> %</span></span></div>
    <svg class="cst" width="100%" height="22" style="position:absolute;left:24px;right:24px;bottom:22px;width:calc(100% - 48px)" aria-hidden="true"></svg></div>`;
  function updateCash(curData) {
    const saved = curData.cacheSavedUsd ?? 0,
      pct = curData.cacheHitPct ?? 0;
    tween(cash.querySelector('.csv'), saved, (x) => '$' + Math.round(x).toLocaleString('en-US'));
    tween(cash.querySelector('.crw'), pct, (x) => Math.round(x));
    const svg = cash.querySelector('.cst'),
      W = svg.getBoundingClientRect().width || 220,
      n = 36;
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = 1 + (i * (W - 2)) / (n - 1),
        on = pct > 0 && i / (n - 1) <= pct / 100;
      s += `<line x1="${x}" x2="${x}" y1="${i % 6 === 0 ? 2 : 8}" y2="20" stroke="${on ? ACC : 'rgba(255,255,255,.28)'}" stroke-width="1.6" stroke-linecap="round" style="transition:stroke .2s ${i * 14}ms"/>`;
    }
    svg.innerHTML = s + `<text x="${W}" y="0" dy="-4" text-anchor="end" font-size="10" fill="${T3}" font-family="Geist Mono">100% hit</text>`;
  }

  /* ---- 5. Glass KPI: Next Follow-Ups ---- */
  const pay = $id('pay');
  function updatePay(curData) {
    const PAY = curData.followUps.map((p) => [p.name, p.date, p.value, p.name.charAt(0)]);
    const body = PAY.length
      ? PAY.map(
          ([n, d, v, l], i) =>
            `<div class="row" style="height:31px;gap:8px;${i ? 'border-top:1px solid rgba(255,255,255,.08)' : ''}"><i style="width:20px;height:20px;flex:0 0 20px;border-radius:6px;background:rgba(255,255,255,.1);display:grid;place-items:center;font:600 10px Geist;font-style:normal">${l}</i><span style="flex:1;min-width:0;font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(n)}</span><span class="muted mono" style="font-size:11px;flex:0 0 auto">${esc(d)}</span><span class="mono" style="flex:0 0 auto;text-align:right;font-size:12.5px">$${v.toLocaleString('en-US')}</span></div>`
        ).join('')
      : `<div class="muted" style="margin-top:26px;font-size:12px;text-align:center">No upcoming follow-ups yet</div>`;
    pay.innerHTML = `<div class="in-c" style="padding:18px 20px 14px"><div class="row" style="justify-content:space-between"><div class="cap">Next follow-ups</div><span class="mono muted">$${PAY.reduce((a, p) => a + p[2], 0).toLocaleString('en-US')}</span></div>
      <div style="margin-top:8px">${body}</div></div>`;
  }

  /* ---- 6. Glass KPI: Goals ---- */
  const goals = $id('goals');
  function updateGoals(curData) {
    const GO = curData.goals.map((g) => [g.name, g.progress, g.target]);
    goals.innerHTML = `<div class="in-c"><div class="row" style="justify-content:space-between"><div class="cap">Targets</div><span class="muted">2 active</span></div>
      ${GO.map(
        ([n, f, v], k) =>
          `<div style="margin-top:${k ? 14 : 16}px"><div class="row" style="justify-content:space-between;font-size:13px;font-weight:600"><span>${esc(n)}</span><span class="mono" style="font-weight:500">${Math.round(f * 100)}%<span class="muted"> of ${v}</span></span></div>
            <svg width="100%" height="12" style="margin-top:8px;display:block" class="gl" data-f="${f}" aria-hidden="true"></svg></div>`
      ).join('')}</div>`;
    RAF(() =>
      goals.querySelectorAll('.gl').forEach((svg, k) => {
        const W = svg.getBoundingClientRect().width,
          n = 40,
          f = +svg.dataset.f;
        let s = '';
        for (let i = 0; i < n; i++) {
          const x = 1 + (i * (W - 2)) / (n - 1),
            on = i / (n - 1) <= f;
          s += `<line x1="${x}" x2="${x}" y1="${i % 8 === 0 ? 0 : 4}" y2="12" stroke="${on ? ACC : 'rgba(255,255,255,.28)'}" stroke-width="1.6" stroke-linecap="round" style="opacity:0;animation:tk2 .3s ${300 + k * 150 + i * 12}ms forwards"/>`;
        }
        svg.innerHTML = '<style>@keyframes tk2{to{opacity:1}}</style>' + s;
      })
    );
  }

  /* ---- 7. Mirrored Wave: Outreach Sent vs Positive Replies ---- */
  const flow = $id('flow');
  flow.innerHTML = `${bg(GR.pink)}<div class="in-c">
    <div class="row" style="justify-content:space-between"><div><div class="ttl">Outreach flow</div><div class="muted" style="margin-top:4px">Reply rate <span class="mono flr" style="color:${ACC}">0.0%</span> avg</div></div>
      <div class="legend" style="flex-direction:column;gap:4px;align-items:flex-end"><span><i style="background:#fff"></i>Sent</span><span><i style="background:#FFD0E6"></i>Replies</span></div></div>
    <svg class="fls" style="position:absolute;left:0;bottom:12px" aria-hidden="true"></svg></div><div class="rim"></div>`;
  function updateFlow(instant, curData) {
    const d = curData || activeData;
    const MLAB = d.outreachFlow.months,
      INC = d.outreachFlow.sent,
      SPN = d.outreachFlow.replies;
    const rateEl = flow.querySelector('.flr');
    if (rateEl) rateEl.textContent = `${(d.replyRatePct ?? 0).toFixed(1)}%`;
    const svg = flow.querySelector('.fls'),
      W = flow.clientWidth,
      Hh = 246,
      L = 44,
      R = W - 36,
      mid = Hh / 2,
      lab = 16,
      amp = mid - lab - 8,
      max = 7;
    svg.setAttribute('width', W);
    svg.setAttribute('height', Hh);
    svg.setAttribute('viewBox', `0 0 ${W} ${Hh}`);
    const X = (i) => L + (i / (MLAB.length - 1)) * (R - L);
    cancelAnimationFrame(flowRaf);
    const t0 = instant ? -1e6 : performance.now();
    const frame = (now) => {
      const g = ease(reduce ? 1 : Math.min(1, (now - t0) / 1200));
      const path = (arr, dir) => smoothPath(arr.map((v, i) => [X(i), mid + dir * (lab + (v / max) * amp * g)]));
      let s = '';
      [0, 2, 4, 6].forEach((v) => {
        const yT = mid - lab - (v / max) * amp,
          yB = mid + lab + (v / max) * amp;
        s += `<line x1="${L}" x2="${R}" y1="${yT}" y2="${yT}" stroke="${HAIR}"/><line x1="${L}" x2="${R}" y1="${yB}" y2="${yB}" stroke="${HAIR}"/>
          <text x="${L - 12}" y="${yT + 3.5}" text-anchor="end" font-size="10" fill="${T3}" font-family="Geist Mono">${v ? v + '00' : '0'}</text><text x="${L - 12}" y="${yB + 3.5}" text-anchor="end" font-size="10" fill="${T3}" font-family="Geist Mono">${v ? v + '0' : '0'}</text>
          <line x1="${R + 8}" x2="${R + 14}" y1="${yT}" y2="${yT}" stroke="${T3}"/><line x1="${R + 8}" x2="${R + 14}" y1="${yB}" y2="${yB}" stroke="${T3}"/>`;
      });
      MLAB.forEach(
        (m, i) =>
          (s += `<text x="${X(i)}" y="${mid + 4}" text-anchor="middle" font-size="10.5" font-weight="500" fill="rgba(255,255,255,.75)" font-family="Geist Mono">${m}</text>`)
      );
      INC.slice()
        .reverse()
        .forEach((a, k) => {
          const j = 2 - k;
          s += `<path d="${path(a, -1)}" fill="none" stroke="#fff" stroke-opacity="${[1, 0.55, 0.3][j]}" stroke-width="${j ? 1.6 : 2.4}" stroke-linecap="round"/>`;
        });
      SPN.slice()
        .reverse()
        .forEach((a, k) => {
          const j = 2 - k;
          s += `<path d="${path(a, 1)}" fill="none" stroke="#FFD0E6" stroke-opacity="${[1, 0.55, 0.3][j]}" stroke-width="${j ? 1.6 : 2.4}" stroke-linecap="round"/>`;
        });
      s += `<line class="hl" y1="10" y2="${Hh - 10}" stroke="#fff" stroke-opacity=".5" opacity="0"/><rect class="hit" x="${L - 10}" width="${R - L + 20}" height="${Hh}" fill="transparent"/>`;
      svg.innerHTML = s;
      const hit = svg.querySelector('.hit'),
        hl = svg.querySelector('.hl');
      hit.onpointermove = (e) => {
        const r = svg.getBoundingClientRect(),
          z = r.width / W,
          x = (e.clientX - r.left) / z,
          i = Math.max(0, Math.min(5, Math.round(((x - L) / (R - L)) * 5)));
        hl.setAttribute('x1', X(i));
        hl.setAttribute('x2', X(i));
        hl.setAttribute('opacity', 1);
        showTip(r.left + X(i) * z, r.top + (mid - lab - (INC[0][i] / max) * amp) * z, MLAB[i] + ' 2026', [
          ['Sent', Math.round(INC[0][i] * 100) + ' emails', '#fff'],
          ['Replies', Math.round(SPN[0][i] * 15) + ' replies', '#FFD0E6'],
        ]);
      };
      hit.onpointerleave = () => {
        hl.setAttribute('opacity', 0);
        hideTip();
      };
      if (g < 1) flowRaf = RAF(frame);
    };
    flowRaf = RAF(frame);
  }

  /* ---- 8. Copper Card: Scraping & Enrichment Engines Sparklines ---- */
  const cr = $id('crypto');
  cr.innerHTML = `${bg(GR.copper)}<div class="in-c" style="display:flex;flex-direction:column;justify-content:space-between;padding:20px 22px 16px">
    <div>
      <div class="row" style="justify-content:space-between"><div class="ttl">Engines</div><span class="muted">7 days</span></div>
      <div class="row" style="margin-top:10px;align-items:flex-end;justify-content:space-between"><span class="big crv" style="font-size:34px">0</span><span style="padding-bottom:2px"><span class="delta crd"></span><span class="muted"> qualified</span></span></div>
      <div class="crb" style="margin-top:12px"></div>
    </div>
    <div class="crl" style="margin-top:8px"></div>
  </div><div class="rim"></div>`;

  function spark(d, t) {
    const W = 82,
      H = 26,
      lo = Math.min(...d),
      hi = Math.max(...d),
      pad = (hi - lo) * 0.15 || 1,
      Y = (v) => H - 3 - ((v - lo + pad) / (hi - lo + 2 * pad)) * (H - 6);
    const P = d.map((v, i) => [2 + (i / (d.length - 1)) * (W - 6), Y(v)]),
      e = P[P.length - 1],
      up = d[d.length - 1] >= d[0],
      gid = 'sg' + t;
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" aria-hidden="true"><defs><linearGradient id="${gid}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
      <path d="${smoothPath(P)}L${e[0]},${H}L${P[0][0]},${H}Z" fill="url(#${gid})"/><path d="${smoothPath(P)}" fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="${e[0]}" cy="${e[1]}" r="2.8" fill="${up ? ACC : '#fff'}" stroke="rgba(0,0,0,.35)" stroke-width="1"/></svg>`;
  }

  function updateCrypto(curData) {
    const CA = curData.engines;
    const totalExtracted = curData.enginesTotal ?? 0;
    tween(cr.querySelector('.crv'), totalExtracted, (x) => Math.round(x).toLocaleString('en-US') + ' leads');
    cr.querySelector('.crd').textContent = curData.enginesDelta ?? '0.0%';
    cr.querySelector('.crb').innerHTML = `<div style="display:flex;gap:3px;height:6px">${CA.map(
      (a, i) =>
        `<div style="flex:0 0 calc(${a.share * 100}% - 2px);border-radius:3px;background:rgba(255,255,255,${[0.95, 0.6, 0.32][i]});transform-origin:left;transform:scaleX(0);transition:transform .8s var(--ease) ${0.1 + i * 0.1}s" class="crs"></div>`
    ).join('')}</div>
      <div style="display:flex;gap:3px;margin-top:6px">${CA.map(
        (a) =>
          `<span class="mono muted" style="flex:0 0 calc(${a.share * 100}% - 2px);font-size:10.5px;white-space:nowrap;overflow:hidden">${a.symbol} ${Math.round(a.share * 100)}%</span>`
      ).join('')}</div>`;
    RAF(() => RAF(() => cr.querySelectorAll('.crs').forEach((b) => (b.style.transform = 'scaleX(1)'))));
    cr.querySelector('.crl').innerHTML = CA.map(
      (a, i) =>
        `<div class="row" style="height:44px;gap:8px;${i ? 'border-top:1px solid rgba(255,255,255,.1)' : ''}">
      <div style="flex:1;min-width:0"><div style="font-size:12.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(a.name)}</div><div class="mono muted" style="font-size:10.5px">${esc(a.symbol)} · 7d</div></div>${spark(a.trend, a.symbol)}
      <div style="width:52px;text-align:right;flex:0 0 auto"><div class="mono" style="font-size:12.5px">${Math.round(totalExtracted * a.share)}</div><div class="mono" style="font-size:10.5px;color:${a.change.startsWith('+') ? ACC : T3}">${esc(a.change)}</div></div></div>`
    ).join('');
  }

  /* ---- 9. Green Card: Weekly Discovery Capsule Bars ---- */
  const st = $id('stocks');
  st.innerHTML = `${bg(GR.green)}<div class="in-c"><div class="ttl">Weekly runs</div>
    <div style="margin-top:14px"><span class="big stv" style="font-size:34px">0</span></div><div class="row" style="margin-top:6px;gap:8px"><span class="delta std">0.0%</span><span class="muted">this week</span></div>
    <svg class="sts" style="position:absolute;left:18px;bottom:14px" aria-hidden="true"></svg></div><div class="rim"></div>`;
  function updateStocks(instant, curData) {
    const d = curData || activeData;
    const WK = d.weeklyActivity.days,
      WV = d.weeklyActivity.values;
    const v = Math.round(WV.reduce((a, b) => a + b, 0) * 10);
    if (!instant) tween(st.querySelector('.stv'), v, (x) => Math.round(x) + ' leads');
    const stdEl = st.querySelector('.std');
    if (stdEl) stdEl.textContent = d.weeklyDelta ?? '0.0%';
    const svg = st.querySelector('.sts'),
      W = st.clientWidth - 36,
      Hh = 160,
      pb = 18,
      bw = 22,
      max = 5,
      gap = (W - 24 - bw * 5) / 4;
    svg.setAttribute('width', W);
    svg.setAttribute('height', Hh);
    const Y = (x) => (Hh - pb) * (1 - x / max);
    let s = '';
    [0, 2, 4].forEach(
      (t) =>
        (s += `<text x="0" y="${Y(t) + 3.5}" font-size="9.5" fill="${T3}" font-family="Geist Mono">${t * 10}</text>`)
    );
    WV.forEach((x, i) => {
      const X = 24 + i * (bw + gap);
      const today = i === WV.length - 1;
      s += `<rect x="${X}" y="${Y(max)}" width="${bw}" height="${Hh - pb - Y(max)}" rx="${bw / 2}" fill="rgba(0,0,0,.28)"/>
        <rect class="sb" x="${X}" y="${Hh - pb}" width="${bw}" height="0" rx="${bw / 2}" fill="${today ? ACC : '#fff'}" data-y="${Y(x)}" data-h="${Hh - pb - Y(x)}" style="transition:y .8s var(--ease) ${i * 70}ms,height .8s var(--ease) ${i * 70}ms"/>
        <text x="${X + bw / 2}" y="${Hh - 3}" text-anchor="middle" font-size="10" fill="${today ? '#fff' : T3}" font-family="Geist Mono">${WK[i]}</text>
        <rect class="hit" x="${X - 4}" y="0" width="${bw + 8}" height="${Hh}" fill="transparent" data-i="${i}"/>`;
    });
    svg.innerHTML = s;
    RAF(() =>
      RAF(() =>
        svg.querySelectorAll('.sb').forEach((b) => {
          b.setAttribute('y', b.dataset.y);
          b.setAttribute('height', b.dataset.h);
        })
      )
    );
    svg.querySelectorAll('.hit').forEach((h) => {
      h.onpointermove = (e) => {
        const i = +h.dataset.i;
        showTip(e.clientX, e.clientY, WK[i] + ' · discovery', [
          ['Extracted', Math.round(WV[i] * 10) + ' leads', '#fff'],
          ['Qualified', Math.round(WV[i] * 6.5) + ' leads', ACC],
        ]);
      };
      h.onpointerleave = hideTip;
    });
  }

  /* ---- Segmented Controls ---- */
  function seg(host, items, key, onPick) {
    host.innerHTML = items
      .map((k) => `<button type="button" aria-pressed="${S[key] === k}">${k}</button>`)
      .join('');
    host.querySelectorAll('button').forEach(
      (b) =>
        (b.onclick = () => {
          const val = b.textContent;
          S[key] = val;
          host.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
          if (onPick) onPick(val);
          else updateAll();
        })
    );
  }
  seg($id('period'), ['1M', '3M', '1Y', 'All'], 'period');
  seg($id('unit'), ['USD', 'LEADS'], 'unit');

  let activeData = data;
  let flowRaf = 0;
  function updateAll(nextData) {
    if (nextData) activeData = nextData;
    updateNW();
    updateAlloc();
    updateRet(activeData);
    updateCash(activeData);
    updatePay(activeData);
    updateGoals(activeData);
    updateFlow(false, activeData);
    updateCrypto(activeData);
    updateStocks(false, activeData);
  }

  let rz;
  const ro = new ResizeObserver(() => {
    clearTimeout(rz);
    rz = setTimeout(() => {
      if (!nwData) return;
      cancelAnimationFrame(nwRaf);
      nwGrow = 1;
      drawNW();
      updateFlow(true, activeData);
      updateStocks(true, activeData);
      updateCash(activeData);
      updateGoals(activeData);
    }, 120);
  });
  ['nw', 'flow', 'stocks', 'cash'].forEach((id) => ro.observe($id(id)));

  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => {
    if (!alive) return;
    $id('grid').classList.add('in');
    root.querySelectorAll('.card').forEach((c, i) => (c.style.transitionDelay = i * 45 + 'ms'));
    updateAll(data);
  });

  const setMeta = (nextData, nextTitle, nextSubtitle, nextMode) => {
    const ttlEl = root.querySelector('#bento-title');
    if (ttlEl) {
      ttlEl.innerHTML = `${esc(nextTitle)}<span id="bento-sub">${esc(nextSubtitle)}</span>`;
    }
    const nwTitle = root.querySelector('#nw-title');
    if (nwTitle) {
      nwTitle.textContent = nextMode === 'personal' ? 'Personal Pipeline' : 'Pipeline Value';
    }
    updateAll(nextData);
  };

  return {
    setMeta,
    stop: () => {
      alive = false;
      frames.forEach((f) => cancelAnimationFrame(f));
      ro.disconnect();
      clearTimeout(rz);
    },
  };
}

export const LeadBento: React.FC<LeadBentoProps> = ({
  data,
  title = 'Overview',
  subtitle = '',
  mode,
  onNavigate,
  className = '',
}) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const ctrlRef = React.useRef<any>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.innerHTML = markup({ title, subtitle });
    ctrlRef.current = mount(el, data, mode, () => {}, onNavigate);
    return () => {
      ctrlRef.current?.stop();
      ctrlRef.current = null;
      el.innerHTML = '';
    };
  }, []);

  React.useEffect(() => {
    ctrlRef.current?.setMeta(data, title, subtitle, mode);
  }, [data, title, subtitle, mode]);

  return (
    <>
      <style>{CSS}</style>
      <div ref={ref} className={`fpb ${className}`} />
    </>
  );
};

export default LeadBento;
