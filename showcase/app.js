const D = JSON.parse(document.getElementById("data").textContent);
const $ = q => document.querySelector(q), $$ = q => [...document.querySelectorAll(q)];
const fmt = n => Math.round(n).toLocaleString("en-US"), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const WEEKS = D.weeks.map(([date, open, closed]) => {
  const [y, m, d] = date.split("-").map(Number);
  return {y, m: m - 1, d, open, closed, total: open + closed, month: y * 12 + m - 1};
});
const FIRST = WEEKS[0].month, LAST = WEEKS.at(-1).month - FIRST;
const monthName = i => `${MON[(FIRST + i) % 12]} ${Math.floor((FIRST + i) / 12)}`;
const weekName = w => `${MON[w.m]} ${w.d}, ${w.y}`;

function el(name, attrs, parent, text) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  for (const k in attrs) node.setAttribute(k, attrs[k]);
  if (text !== undefined) node.textContent = text;
  parent.append(node);
  return node;
}
function playButton(button, what, playing) {
  button.innerHTML = playing ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM14 5h4v14h-4z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z"/></svg>';
  button.setAttribute("aria-label", (playing ? "Pause " : "Play ") + what);
}
function onSeen(node, enter, leave = () => {}, margin = "0px") {
  new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? enter() : leave()), {rootMargin: margin}).observe(node);
}

/* ---------- Page: reveals, progress, menu, copy ---------- */
const reveal = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); reveal.unobserve(e.target); } }), {rootMargin: "0px 0px -12% 0px"});
$$(".rv,.go").forEach(n => reveal.observe(n));
const links = $$(".nav a[href^='#']:not(.brand)"), parts = [...new Set(links.map(a => a.hash))].map(h => $(h));
function onScroll() {
  $("#prog").style.transform = `scaleX(${scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)})`;
  const here = parts.filter(s => s.getBoundingClientRect().top < innerHeight * .4).at(-1);
  links.forEach(a => here && a.hash === "#" + here.id ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current"));
}
addEventListener("scroll", onScroll, {passive: true}); onScroll();
$$(".menu a").forEach(a => a.addEventListener("click", () => $(".menu").open = false));
$$(".copy").forEach(b => b.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(b.closest(".code").querySelector("pre").textContent); b.textContent = "Copied"; }
  catch { b.textContent = "Copy failed"; }
  setTimeout(() => b.textContent = "Copy", 1600);
}));

/* ---------- Hero: letters build the weekly skyline ---------- */
(() => {
  const cv = $("#sky"), c = cv.getContext("2d"), N = WEEKS.length, PEAK = Math.max(...WEEKS.map(w => w.total)), END = N + 22, FALL = 13;
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const letters = WEEKS.flatMap((w, i) => Array.from({length: Math.max(1, Math.round(w.total / 45))}, () =>
    ({w: i, at: i + rnd(), dx: (rnd() - .5) * 26, spin: (rnd() - .5) * 7, sway: rnd() * 6, open: rnd() < w.open / w.total})));
  const stars = Array.from({length: 46}, () => [rnd(), rnd() * .6, rnd() * 1.1 + .4, rnd() * 6]);
  const run = WEEKS.reduce((a, w) => (a.push([a.at(-1)[0] + w.total, a.at(-1)[1] + w.closed, a.at(-1)[2] + w.open]), a), [[0, 0, 0]]);
  let W, H, T = still ? END : 0, playing = !still, seen = false, last = 0, clock = 0, frame = 0;

  function size() {
    const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = W * k; cv.height = H * k; c.setTransform(k, 0, 0, k, 0, 0); draw();
  }
  const X = i => 8 + (W - 16) * (i + .5) / N;
  function letter(x, y, s, turn, gold) {
    c.save(); c.translate(x, y); c.rotate(turn); c.scale(s, s);
    c.fillStyle = gold ? "#f3dca6" : "#a9d8d1"; c.fillRect(-5, -3.5, 10, 7);
    c.strokeStyle = "#10191d"; c.lineWidth = 1; c.beginPath(); c.moveTo(-5, -3.5); c.lineTo(0, .8); c.lineTo(5, -3.5); c.stroke(); c.restore();
  }
  function draw() {
    if (!W) return;
    const base = H - 62, k = H * .56 / PEAK, cw = Math.max(1, (W - 16) / N * .8);
    c.clearRect(0, 0, W, H);
    for (const [x, y, r, p] of stars) { c.globalAlpha = .25 + .3 * Math.sin(clock * 1.3 + p) ** 2; c.fillStyle = "#e9f0ee"; c.beginPath(); c.arc(x * W, y * H, r, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    $("#heat").style.opacity = clamp((T - N + 14) / 20) * (.8 + .2 * Math.sin(clock * 1.6));  // gold glow behind the open weeks

    const teal = c.createLinearGradient(0, base - PEAK * k, 0, base), gold = c.createLinearGradient(0, base - 310 * k, 0, base);
    teal.addColorStop(0, "#d6f3ee"); teal.addColorStop(.45, "#8fc4bd"); teal.addColorStop(1, "#35595d"); gold.addColorStop(0, "#fff3d3"); gold.addColorStop(1, "#c9a862");
    const sweep = T >= END ? (clock * .16 % 1.5) * N - 30 : -99;
    const skyline = shine => WEEKS.forEach((w, i) => {
      const g = 1 - (1 - clamp((T - i - 9) / 9)) ** 3;
      if (!g) return;
      const x = X(i) - cw / 2, o = w.open * k * g, h = w.closed * k * g;
      c.fillStyle = teal; c.fillRect(x, base - o - h, cw, h);
      if (o) { c.fillStyle = gold; c.fillRect(x, base - o, cw, o); }
      const near = shine && 1 - Math.abs(i - sweep) / 26;
      if (near > 0) { c.fillStyle = `rgba(255,255,255,${near * .4})`; c.fillRect(x, base - o - h, cw, o + h); }
    });
    skyline(true);
    c.save(); c.globalAlpha = .17; c.translate(0, base * 1.22 + 4); c.scale(1, -.22); skyline(false); c.restore();
    c.fillStyle = "rgba(143,196,189,.55)"; c.fillRect(0, base, W, 1);
    c.font = "400 13px Manrope,system-ui,sans-serif"; c.textAlign = "center"; c.fillStyle = "#a6bab8";
    WEEKS.forEach((w, i) => { if (i && w.y !== WEEKS[i - 1].y) c.fillText(w.y, X(i), H - 12); });

    const ex = i => clamp(X(i), 30, W - 30), ey = i => 44 + Math.sin(i * .1) * 9;
    for (const l of letters) {
      const p = (T - l.at) / FALL;
      if (p <= 0 || p >= 1) continue;
      const w = WEEKS[l.w], y0 = ey(l.at), y1 = base - w.total * k, e = p * p * .75 + p * .25;
      c.globalAlpha = p > .88 ? (1 - p) / .12 : 1;
      letter(ex(l.w) + (X(l.w) - ex(l.w)) * e + l.dx * Math.sin(p * Math.PI) + Math.sin(p * 5 + l.sway) * 4, y0 + (y1 - y0) * e, .95, l.spin * p, l.open);
    }
    c.globalAlpha = 1;

    // The envelope the letters fall from
    const at = Math.min(T, N - 1), x = ex(at), y = ey(at) - 6 + Math.sin(clock * 2) * 3;
    c.save(); c.translate(x, y); c.rotate(Math.sin(clock * 1.7) * .07); c.shadowColor = "rgba(246,235,205,.65)"; c.shadowBlur = 26;
    const paper = c.createLinearGradient(-22, -15, 22, 15); paper.addColorStop(0, "#fff6dd"); paper.addColorStop(.55, "#dcc48d"); paper.addColorStop(1, "#8fc4bd");
    c.fillStyle = paper; c.beginPath(); c.roundRect(-22, -14, 44, 29, 5); c.fill(); c.shadowBlur = 0;
    c.strokeStyle = "#10191d"; c.lineWidth = 2; c.lineJoin = "round"; c.beginPath(); c.moveTo(-20, -11); c.lineTo(0, 4); c.lineTo(20, -11); c.stroke(); c.restore();

    // Notes that appear once the skyline is built
    const a = clamp((T - N - 8) / 12);
    if (a) {
      const top = WEEKS.findIndex(w => w.total === PEAK), px = X(top), py = base - PEAK * k, nx = X(N * .74), ny = base - H * .42;
      c.globalAlpha = a; c.textAlign = "right"; c.fillStyle = "#fff"; c.font = "700 17px 'Bricolage Grotesque',system-ui,sans-serif"; c.fillText("714 in one week", px - 8, py + 14);
      c.fillStyle = c.strokeStyle = "#dcc48d"; c.textAlign = "center"; c.font = "600 25px Caveat,cursive"; c.fillText("1,494 still open", nx, ny);
      const tx = X(top) - 5, ty = base - 215 * k; c.lineWidth = 2; c.lineCap = "round";
      c.beginPath(); c.moveTo(nx + 10, ny + 10); c.quadraticCurveTo(nx + 16, ty, tx, ty); c.moveTo(tx - 9, ty - 6); c.lineTo(tx, ty); c.lineTo(tx - 9, ty + 6); c.stroke(); c.globalAlpha = 1;
    }
    const i = clamp(Math.floor(T), 0, N - 1);
    $("#when").textContent = weekName(WEEKS[i]); $("#week").value = i; $("#week").setAttribute("aria-valuetext", "Week of " + weekName(WEEKS[i]));
    run[i + 1].forEach((v, n) => $("#t" + n).textContent = fmt(v));
  }
  function tick(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now; clock += dt;
    if (T < END) T = Math.min(END, T + dt * (T < N - 20 ? 24 : 8));
    draw(); loop();
  }
  function loop() { cancelAnimationFrame(frame); if (playing && seen) frame = requestAnimationFrame(tick); }
  const set = on => { playing = on; last = performance.now(); playButton($("#pp"), "animation", on); loop(); };
  $("#pp").onclick = () => { if (!playing && T >= END) T = 0; set(!playing); };
  $("#week").addEventListener("input", e => { T = +e.target.value === N - 1 ? END : +e.target.value; set(false); draw(); });
  set(playing);
  onSeen(cv, () => { seen = true; last = performance.now(); loop(); }, () => { seen = false; });
  new ResizeObserver(size).observe(cv); document.fonts?.ready.then(draw);
})();

/* ---------- Objective 1: snap to Monday ---------- */
(() => {
  const box = $("#cal"), start = Date.UTC(2023, 5, 26), most = Math.max(...D.days.map(d => d[0] + d[1]));
  const date = i => new Date(start + i * 864e5), long = d => `${DAYS[(d.getUTCDay() + 6) % 7]}, ${MON[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
  let picked = 0, auto = !still, timer = 0;
  DAYS.forEach(d => { const s = document.createElement("span"); s.textContent = d; box.append(s); });
  const cells = D.days.map(([open, closed], i) => {
    const b = document.createElement("button"), n = document.createElement("small"), d = date(i);
    b.type = "button"; b.style.setProperty("--d", (open + closed) / most);
    b.textContent = d.getUTCDate() === 1 ? MON[d.getUTCMonth()] + " 1" : d.getUTCDate(); n.textContent = open + closed; b.append(n);
    b.classList.toggle("out-m", d.getUTCMonth() !== 6);
    b.setAttribute("aria-label", `${long(d)}, ${open + closed} complaints`);
    b.onclick = () => { stop(); pick(i); };
    box.append(b); return b;
  });
  function pick(i) {
    picked = i;
    const row = Math.floor(i / 7) * 7, d = date(i), m = date(row), [open, closed] = D.days[i];
    cells.forEach((b, k) => {
      b.classList.toggle("sel", k === i); b.classList.toggle("path", k > row && k < i); b.classList.toggle("mon", k === row);
      b.style.setProperty("--n", k >= row && k <= i ? i - k : 0); b.tabIndex = k === i ? 0 : -1; b.setAttribute("aria-pressed", k === i);
    });
    $("#r-date").textContent = long(d); $("#r-week").textContent = long(m);
    $("#r-y").textContent = m.getUTCFullYear(); $("#r-m").textContent = MON[m.getUTCMonth()]; $("#r-d").textContent = m.getUTCDate();
    $("#r-s").textContent = `${open} open, ${closed} closed`;
  }
  const demo = [16, 12, 25, 5, 37, 20, 32, 9]; let step = 0;
  const play = () => { clearInterval(timer); if (auto) timer = setInterval(() => pick(demo[++step % demo.length]), 2600); };
  const stop = () => { auto = false; clearInterval(timer); playButton($("#calpp"), "calendar demo", false); };
  $("#calpp").onclick = () => { if (auto) return stop(); auto = true; playButton($("#calpp"), "calendar demo", true); play(); };
  box.addEventListener("keydown", e => {
    const go = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7}[e.key], to = picked + go;
    if (!go) return;
    e.preventDefault(); stop(); if (cells[to]) { pick(to); cells[to].focus(); }
  });
  pick(demo[0]); playButton($("#calpp"), "calendar demo", auto);
  onSeen(box, play, () => clearInterval(timer));
})();

/* ---------- Objective 2: responses become statuses ---------- */
(() => {
  const svg = $("#ribbon"), at = (y, m) => y * 12 + m - FIRST;
  const periods = [["All dates", 0, LAST], ["Last 12 months", LAST - 11, LAST], ["2023", at(2023, 0), LAST], ["July 2023", at(2023, 6), at(2023, 6)]];
  const totals = (a, b) => D.responses.map(r => r.counts.slice(a, b + 1).reduce((x, y) => x + y, 0));
  let now = totals(0, LAST), frame = 0;
  const chips = periods.map(([name, a, b]) => {
    const c = document.createElement("button"); c.type = "button"; c.className = "chip"; c.textContent = name;
    c.onclick = () => go(c, totals(a, b)); $("#periods").append(c); return c;
  });
  function go(chip, to) {
    chips.forEach(c => c.setAttribute("aria-pressed", c === chip));
    const all = to.reduce((a, b) => a + b, 0);
    $("#share").textContent = `${(to[4] / all * 100).toFixed(1)}% of these complaints are open`;
    svg.setAttribute("aria-label", "Company responses by status. " + D.responses.map((r, i) => `${r.name}: ${fmt(to[i])}`).join(", ") + ". In progress is Open and the rest are Closed.");
    const from = now, t0 = performance.now(); cancelAnimationFrame(frame);
    const step = t => { const p = still ? 1 : clamp((t - t0) / 800), e = 1 - (1 - p) ** 3; now = from.map((v, i) => v + (to[i] - v) * e); draw(); if (p < 1) frame = requestAnimationFrame(step); };
    still ? step(t0) : frame = requestAnimationFrame(step);
  }
  function draw() {
    const w = svg.clientWidth, H = 360, small = w < 620, L = small ? 128 : 250, R = small ? 70 : 128, bar = 12;
    if (!w) return;
    svg.setAttribute("viewBox", `0 0 ${w} ${H}`); svg.replaceChildren();
    const all = now.reduce((a, b) => a + b, 0), slot = 46, gap = 8;
    // Largest scale at which every row still has room for its label
    let k = (H - 4 * gap) / all;
    while (now.reduce((s, v) => s + Math.max(slot, v * k), 0) > H - 4 * gap) k *= .985;
    const defs = el("defs", {}, svg);
    [["rc", "#8fc4bd", "#4d8f8b"], ["ro", "#f6ebcd", "#dcc48d"]].forEach(([id, a, b]) => { const g = el("linearGradient", {id}, defs); el("stop", {"stop-color": a, "stop-opacity": .3}, g); el("stop", {offset: 1, "stop-color": b, "stop-opacity": .85}, g); });
    const closed = all - now[4], sizeC = Math.max(slot, closed * k), sizeO = Math.max(slot, now[4] * k), free = H - sizeC - sizeO;
    const ends = [free * .3 + (sizeC - closed * k) / 2, H - free * .3 - sizeO + (sizeO - now[4] * k) / 2];
    let y = 0, fillC = ends[0];
    now.forEach((v, i) => {
      const open = i === 4, h = v * k, box = Math.max(slot, h), y0 = y + (box - h) / 2, y1 = open ? ends[1] : fillC, a = L + bar, b = w - R - bar, m = (a + b) / 2;
      if (!open) fillC += h;
      const t = Math.max(h, v > .5 ? 1.5 : 0), color = open ? "#dcc48d" : "#4d8f8b";
      if (t) {
        el("path", {d: `M${a} ${y0}C${m} ${y0} ${m} ${y1} ${b} ${y1}V${y1 + t}C${m} ${y1 + t} ${m} ${y0 + t} ${a} ${y0 + t}Z`, fill: `url(#${open ? "ro" : "rc"})`}, svg);
        const lanes = v > 100 ? Math.max(1, Math.min(6, Math.round(h / 20))) : 0;
        for (let n = 0; n < lanes; n++) { const o = t * (n + .5) / lanes; el("path", {class: "go-dash", style: `animation-delay:${-n * .37}s`, d: `M${a} ${y0 + o}C${m} ${y0 + o} ${m} ${y1 + o} ${b} ${y1 + o}`, fill: "none", stroke: open ? "#fff6dd" : "#d6f3ee", "stroke-width": 3}, svg); }
        el("rect", {x: L, y: y0, width: bar, height: t, rx: Math.min(3, t / 2), fill: color}, svg);
      }
      const cy = y + box / 2, words = small ? D.responses[i].short : D.responses[i].name;
      el("text", {x: L - 12, y: cy - 4, "text-anchor": "end"}, svg, words); el("text", {class: "n", x: L - 12, y: cy + 14, "text-anchor": "end"}, svg, fmt(v));
      y += box + gap;
    });
    [["Closed", closed, ends[0], "#4d8f8b"], ["Open", now[4], ends[1], "#dcc48d"]].forEach(([name, v, top, color]) => {
      const h = Math.max(v * k, v > .5 ? 1.5 : 0), cy = top + h / 2;
      if (h) el("rect", {x: w - R - bar, y: top, width: bar, height: h, rx: Math.min(3, h / 2), fill: color}, svg);
      el("text", {x: w - R + 12, y: cy - 4}, svg, name); el("text", {class: "n", x: w - R + 12, y: cy + 14}, svg, fmt(v));
    });
    [all, now[4], closed].forEach((v, i) => $("#k" + i).textContent = fmt(v));
  }
  go(chips[0], now);
  new ResizeObserver(draw).observe(svg);
})();

/* ---------- Objective 3: weekly trend with a timeline ---------- */
(() => {
  const svg = $("#trend"), from = $("#from"), to = $("#to");
  let shown = [], active = -1, geo = null, width = 0;
  for (const n of [from, to]) {
    n.max = LAST;
    n.addEventListener("input", () => { let a = +from.value, b = +to.value; if (a > b) n === from ? a = b : b = a; set(a, b); });
  }
  for (let i = 0; i <= LAST; i++) if ((FIRST + i) % 12 === 0) { const s = document.createElement("span"); s.textContent = (FIRST + i) / 12; s.style.left = i / LAST * 100 + "%"; $("#years").append(s); }
  function set(a, b) {
    from.value = a; to.value = b; from.setAttribute("aria-valuetext", monthName(a)); to.setAttribute("aria-valuetext", monthName(b));
    from.style.zIndex = a > LAST / 2 ? 1 : 0;  // keep both handles reachable when they meet
    $("#fill").style.left = `calc(12px + (100% - 24px) * ${a / LAST})`; $("#fill").style.width = `calc((100% - 24px) * ${(b - a) / LAST})`;
    $("#span").textContent = a === b ? monthName(a) : `${monthName(a)} to ${monthName(b)}`;
    shown = WEEKS.filter(w => w.month - FIRST >= a && w.month - FIRST <= b); draw(); read(-1);
  }
  function draw() {
    const w = svg.clientWidth, H = 370, L = 40, top = 26, base = H - 30;
    if (!w) return;
    svg.setAttribute("viewBox", `0 0 ${w} ${H}`); svg.replaceChildren();
    const peak = shown.reduce((a, b) => b.total > a.total ? b : a), raw = peak.total * 1.04 / 4, pow = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 5, 10].find(m => m * pow >= raw) * pow, max = Math.ceil(peak.total * 1.04 / step) * step;
    const band = (w - L - 4) / shown.length, bw = Math.min(24, band * .8), X = i => L + band * (i + .5), Y = v => base - v / max * (base - top);
    const defs = el("defs", {}, svg);
    [["week-closed", "#a9d8d1", "#3f7a78"], ["week-open", "#fff3d3", "#d0b06c"]].forEach(([id, a, b]) => { const g = el("linearGradient", {id, gradientUnits: "userSpaceOnUse", x1: 0, x2: 0, y1: top, y2: base}, defs); el("stop", {"stop-color": a}, g); el("stop", {offset: 1, "stop-color": b}, g); });
    const cursor = el("rect", {y: top, height: base - top, width: Math.max(3, band), fill: "rgba(143,196,189,.16)", visibility: "hidden"}, svg);
    for (let v = 0; v <= max; v += step) { el("line", {x1: L, x2: w, y1: Y(v), y2: Y(v), stroke: v ? "rgba(143,196,189,.16)" : "rgba(143,196,189,.5)"}, svg); el("text", {x: L - 8, y: Y(v) + 4, "text-anchor": "end"}, svg, fmt(v)); }
    const gap = bw >= 6 ? 2 : 0, rad = bw >= 10 ? 4 : 0;
    shown.forEach((d, i) => {
      let low = 0;
      for (const key of ["open", "closed"]) {
        if (!d[key]) continue;
        const y0 = Y(low) - (low ? gap : 0), y1 = Math.min(Y(low + d[key]), y0 - .5), r = key === "closed" || !d.closed ? Math.min(rad, y0 - y1) : 0, x0 = X(i) - bw / 2, x1 = x0 + bw;
        el("path", {fill: `url(#week-${key})`, d: `M${x0} ${y0}V${y1 + r}q0 ${-r} ${r} ${-r}H${x1 - r}q${r} 0 ${r} ${r}V${y0}Z`}, svg); low += d[key];
      }
    });
    el("text", {class: "on", x: clamp(X(shown.indexOf(peak)), L + 14, w - 16), y: Y(peak.total) - 8, "text-anchor": "middle"}, svg, fmt(peak.total));
    const every = [1, 3, 6, 12].find(s => s * 4.35 * band >= 68) || 24;
    shown.forEach((d, i) => {
      const few = shown.length <= 10, label = few ? (i % Math.ceil(54 / band) ? "" : `${MON[d.m]} ${d.d}`) : i && shown[i - 1].month !== d.month && d.month % every === 0 ? (every >= 12 ? d.y : `${MON[d.m]} ${d.y}`) : "";
      if (label && (few || (X(i) < w - 26 && X(i) > L + 20))) el("text", {x: X(i), y: H - 8, "text-anchor": "middle"}, svg, label);
    });
    geo = {L, band, X, cursor}; width = w;
  }
  function read(i) {
    active = i < 0 ? -1 : clamp(i, 0, shown.length - 1);
    const d = shown[active];
    geo?.cursor.setAttribute("visibility", d ? "visible" : "hidden");
    if (d) geo.cursor.setAttribute("x", geo.X(active) - Math.max(3, geo.band) / 2);
    $("#weekread").textContent = d ? `Week of ${weekName(d)}: ${fmt(d.open)} open, ${fmt(d.closed)} closed, ${fmt(d.total)} in total` : "Point at a column to read that week.";
  }
  svg.addEventListener("pointermove", e => { const x = e.clientX - svg.getBoundingClientRect().left; read(x < geo.L ? -1 : Math.floor((x - geo.L) / geo.band)); });
  svg.addEventListener("pointerleave", () => read(-1));
  svg.addEventListener("keydown", e => { const go = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (go) { e.preventDefault(); read(active < 0 ? (go > 0 ? 0 : shown.length - 1) : clamp(active + go, 0, shown.length - 1)); } });
  new ResizeObserver(() => { if (svg.clientWidth !== width) { draw(); read(-1); } }).observe(svg);
  set(2023 * 12 - FIRST, LAST);
})();
