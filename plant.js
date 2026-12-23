// Animated cast film line (resin, extruder, die, chill roll, gauge, turret winder) for index.html.
// No libraries. Rolls turn at web speed / radius and the wound roll grows by the film wound on it.
(function () {
  "use strict";
  const svg = document.getElementById("plant");
  if (!svg) return;
  const NS = "http://www.w3.org/2000/svg", TAU = Math.PI * 2;
  const el = (name, attrs, parent, text) => {
    const e = document.createElementNS(NS, name);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (text !== undefined) e.textContent = text;
    (parent || svg).appendChild(e);
    return e;
  };
  const group = (parent, cls) => el("g", cls ? { class: cls } : {}, parent);

  const FLOOR = 400, SPEED = 95;             // px/s of film
  const CORE = 15, FULL = 60;                // wound roll radius, empty and full
  const CYCLE = 19, TURN = 2.6;              // s per roll; the turret turns in the last TURN s
  const PIVOT = { x: 1060, y: 290 }, ARM = 72;
  const LIP = { x: 368, y: 234, r: 0, s: 1 };
  // s: +1 turns clockwise, -1 anticlockwise
  const chill = { x: 420, y: 296, r: 52, s: -1 }, second = { x: 528, y: 276, r: 34, s: 1 };
  const guideA = { x: 612, y: 250, r: 14, s: 1 }, guideB = { x: 812, y: 250, r: 14, s: 1 };
  const dancer = { x: 858, y: 320, r: 14, s: -1 }, guideC = { x: 905, y: 240, r: 14, s: 1 };
  const rollers = [chill, second, guideA, guideB, dancer, guideC];

  // ---- film path: straight tangents between rolls, arcs around them
  function filmPath(list) {
    const lines = [];
    for (let i = 0; i + 1 < list.length; i++) {
      const a = list[i], b = list[i + 1], dx = b.x - a.x, dy = b.y - a.y;
      const t = Math.atan2(dy, dx) + Math.asin((a.r * a.s - b.r * b.s) / Math.hypot(dx, dy));
      const m = { x: Math.sin(t), y: -Math.cos(t) };
      lines.push([a, b].map(c => ({ x: c.x + c.r * c.s * m.x, y: c.y + c.r * c.s * m.y })));
    }
    const p = q => q.x.toFixed(1) + " " + q.y.toFixed(1);
    let d = "M" + p(lines[0][0]) + "L" + p(lines[0][1]);
    for (let i = 1; i < lines.length; i++) {
      const c = list[i], from = lines[i - 1][1], to = lines[i][0];
      const turn = c.s * (Math.atan2(to.y - c.y, to.x - c.x) - Math.atan2(from.y - c.y, from.x - c.x));
      const large = ((turn % TAU) + TAU) % TAU > Math.PI ? 1 : 0;
      d += `A${c.r} ${c.r} 0 ${large} ${c.s > 0 ? 1 : 0} ${p(to)}L${p(lines[i][1])}`;
    }
    return d;
  }

  // ---- fixed equipment
  const defs = el("defs");
  const grad = (id, x1, x2, stops) => {
    const g = el("linearGradient", { id, gradientUnits: "userSpaceOnUse", x1, x2, y1: 0, y2: 0 }, defs);
    stops.forEach(([offset, cls]) => el("stop", { offset, class: cls }, g));
  };
  grad("pl-film", 372, 470, [[0, "pl-s-melt"], [1, "pl-s-film"]]);
  grad("pl-barrel", 84, 336, [[0, "pl-s-cold"], [1, "pl-s-melt"]]);
  const clip = (id, attrs) => el("rect", attrs, el("clipPath", { id }, defs));
  clip("pl-clip-barrel", { x: 84, y: 196, width: 252, height: 28 });
  clip("pl-clip-pc", { x: 1070, y: 20, width: 146, height: 122 });

  el("line", { x1: 0, x2: 1240, y1: FLOOR, y2: FLOOR, class: "pl-floor" });
  const back = group(svg);
  for (const x of [110, 300]) el("path", { d: `M${x - 12} ${FLOOR}V236H${x + 12}V${FLOOR}`, class: "pl-frame" }, back);
  el("rect", { x: 20, y: 180, width: 50, height: 60, rx: 4, class: "pl-machine" }, back);
  el("path", { d: `M26 ${FLOOR}V240H64V${FLOOR}`, class: "pl-frame" }, back);
  for (const r of rollers) el("path", { d: `M${r.x} ${r.y}V${FLOOR}`, class: "pl-post" }, back);
  el("path", { d: `M${PIVOT.x - 26} ${FLOOR}L${PIVOT.x - 9} ${PIVOT.y}H${PIVOT.x + 9}L${PIVOT.x + 26} ${FLOOR}Z`, class: "pl-machine" }, back);
  el("rect", { x: 690, y: 178, width: 44, height: FLOOR - 178, rx: 4, class: "pl-machine" }, back);

  // hopper, pellets, barrel with its screw, heaters, die
  const pellets = Array.from({ length: 16 }, (_, i) => ({
    e: el("circle", { r: 2.6, class: "pl-pellet" }), x: 101 + (i * 7) % 19, at: i / 16 }));
  el("path", { d: "M94 20H126V48H94Z", class: "pl-machine" });   // resin feed pipe
  el("path", { d: "M72 92H148V136L122 172V188H98V172L72 136Z", class: "pl-hopper" });
  el("path", { d: "M76 128H144V135L119 170V188H101V170L76 135Z", class: "pl-resin" });
  el("rect", { x: 70, y: 188, width: 272, height: 44, rx: 5, class: "pl-machine" });
  el("rect", { x: 84, y: 196, width: 252, height: 28, fill: "url(#pl-barrel)" });
  const screw = group(group(svg)); screw.parentNode.setAttribute("clip-path", "url(#pl-clip-barrel)");
  el("rect", { x: 40, y: 206, width: 340, height: 8, class: "pl-screw-shaft" }, screw);
  for (let x = 48; x < 360; x += 18) el("path", { d: `M${x} 224L${x + 9} 196`, class: "pl-screw" }, screw);
  const heaters = [150, 206, 262].map(x => el("rect", { x, y: 184, width: 34, height: 6, rx: 2, class: "pl-heat" }));
  el("path", { d: "M342 194H392V218L374 234H362L342 218Z", class: "pl-die" });

  // rolls: body, spokes that show the turning, hub
  function makeRoll(parent, r, cls, spokes) {
    const g = group(parent), spin = group(g);
    el("circle", { r, class: cls }, spin);
    for (let i = 0; i < spokes; i++) {
      const a = i / spokes * TAU;
      el("line", { x1: r * .3 * Math.cos(a), y1: r * .3 * Math.sin(a), x2: r * .8 * Math.cos(a), y2: r * .8 * Math.sin(a), class: "pl-spoke" }, spin);
    }
    el("circle", { r: Math.max(2.5, r * .16), class: "pl-hub" }, g);
    return { g, spin };
  }
  const place = (g, x, y) => g.setAttribute("transform", `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  const rotate = (g, a) => g.setAttribute("transform", `rotate(${(a * 360 / TAU % 360).toFixed(1)})`);
  rollers.forEach(r => {
    r.view = makeRoll(svg, r.r, r === chill || r === second ? "pl-chill" : "pl-roller", r.r > 20 ? 6 : 3);
    place(r.view.g, r.x, r.y);
  });

  // turret with two spindles; each carries a core and the film wound on it
  const arm = el("line", { class: "pl-arm" });
  const spindles = [0, 1].map(() => {
    const g = group(svg), spin = group(g);
    const film = el("circle", { r: CORE, class: "pl-wound" }, spin);
    const rings = [.45, .65, .85].map(k => ({ k, e: el("circle", { class: "pl-ring" }, spin) }));
    const mark = el("line", { y1: 0, y2: 0, x1: CORE, class: "pl-ring" }, spin);
    el("circle", { r: CORE, class: "pl-core" }, spin);
    el("line", { x1: -CORE, x2: CORE, y1: 0, y2: 0, class: "pl-spoke" }, spin);
    el("circle", { r: 4, class: "pl-hub" }, g);
    return { g, spin, film, rings, mark, angle: 0 };
  });
  el("circle", { cx: PIVOT.x, cy: PIVOT.y, r: 9, class: "pl-hub" });
  function drawSpindle(s, x, y, r, opacity) {
    place(s.g, x, y); rotate(s.spin, s.angle);
    s.g.setAttribute("opacity", opacity);
    s.film.setAttribute("r", r.toFixed(1));
    s.rings.forEach(q => q.e.setAttribute("r", (CORE + (r - CORE) * q.k).toFixed(1)));
    s.mark.setAttribute("x2", (r - 1).toFixed(1));
  }

  const film = el("path", { class: "pl-film", stroke: "url(#pl-film)" });
  const shine = el("path", { class: "pl-shine" });
  el("path", { d: "M368 234V292", class: "pl-melt" });

  // gauge in the line (side view), and the same gauge seen along the line
  el("rect", { x: 698, y: 206, width: 28, height: 22, rx: 3, class: "pl-head" });
  el("rect", { x: 698, y: 244, width: 28, height: 22, rx: 3, class: "pl-head" });
  el("path", { d: "M712 178V158", class: "pl-link" });
  el("rect", { x: 610, y: 16, width: 204, height: 142, rx: 8, class: "pl-panel" });
  el("text", { x: 712, y: 37, class: "pl-text", "text-anchor": "middle" }, svg, "Gauge scanning the film");
  el("path", { d: "M632 50H792V144H632ZM644 62V132H780V62Z", "fill-rule": "evenodd", class: "pl-machine" });
  el("line", { x1: 650, x2: 774, y1: 97, y2: 97, class: "pl-web" });
  const beam = el("line", { y1: 86, y2: 108, class: "pl-beam" });
  const heads = [66, 108].map(y => el("rect", { y, width: 22, height: 20, rx: 3, class: "pl-head" }));

  // the PC: live profile on the left, finished reports on the right
  el("path", { d: "M814 84H904", class: "pl-link" });
  el("text", { x: 859, y: 72, class: "pl-text", "text-anchor": "middle" }, svg, "OPC UA");
  const packets = [0, 1, 2].map(() => el("circle", { r: 4, cy: 84, class: "pl-packet" }));
  el("rect", { x: 904, y: 12, width: 320, height: 138, rx: 8, class: "pl-panel" });
  const rollText = el("text", { x: 918, y: 36, class: "pl-text pl-strong" });
  el("path", { d: "M918 48V136H1056", class: "pl-axis" });
  el("path", { d: "M918 92H1056", class: "pl-target" });
  const live = el("polyline", { class: "pl-line" });
  const cursor = el("line", { y1: 48, y2: 136, class: "pl-beam" });
  const sheetBox = el("g", { "clip-path": "url(#pl-clip-pc)" });

  [[110, "Resin"], [230, "Extruder"], [368, "Die"], [474, "Chill rolls"], [712, "Thickness gauge"],
   [858, "Dancer"], [1060, "Turret winder"]].forEach(([x, t]) =>
    el("text", { x, y: 426, class: "pl-text", "text-anchor": "middle" }, svg, t));

  // ---- profile and reports
  const N = 40;
  let roll = 1421, seed = 1;
  const sample = (u, t) => 7 * Math.sin(u * 9 + seed * 2.1) + 5 * Math.sin(u * 23 + seed * 4.7 + t * .5)
    + 3 * Math.sin(u * 47 + t * 1.7) - 14 * Math.pow(Math.abs(u * 2 - 1), 9);
  const profile = Array.from({ length: N }, (_, i) => sample(i / (N - 1), 0));
  const points = (x, y, w, k) => profile.map((v, i) => `${(x + i / (N - 1) * w).toFixed(1)},${(y - v * k).toFixed(1)}`).join(" ");
  const sheets = [];   // newest first
  function addSheet(age) {
    const g = group(sheetBox);
    el("rect", { width: 66, height: 94, rx: 3, class: "pl-sheet" }, g);
    el("text", { x: 33, y: 18, class: "pl-sheet-text", "text-anchor": "middle" }, g, "Roll " + roll);
    el("polyline", { points: points(8, 44, 50, .8), class: "pl-line" }, g);
    [66, 74, 82].forEach((y, i) => el("line", { x1: 8, x2: i === 2 ? 40 : 58, y1: y, y2: y, class: "pl-sheet-line" }, g));
    sheets.unshift({ g, age });
    if (sheets.length > 3) sheets.pop().g.remove();
  }

  // ---- state and drawing
  const ease = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  let time = 0, wound = 7, winding = 0, lastSample = -1;
  addSheet(9); roll++;

  function step(dt) {
    time += dt; wound += dt;
    if (wound >= CYCLE) {                   // roll full: cut, report, the film goes to the new core
      wound -= CYCLE; winding = 1 - winding;
      addSheet(0); roll++; seed++;
    }
    rollers.forEach(r => { r.angle = (r.angle || 0) + r.s * SPEED / r.r * dt; });
    sheets.forEach(s => { s.age += dt; });
    spindles[winding].angle += SPEED / radius() * dt;
    spindles[1 - winding].angle += SPEED / FULL * Math.max(0, 1 - wound / 1.2) * dt;   // cut roll slows down
  }
  const radius = () => Math.sqrt(CORE * CORE + (FULL * FULL - CORE * CORE) * wound / CYCLE);

  function draw() {
    dancer.y = 320 + 5 * Math.sin(time * 1.3);
    rollers.forEach(r => rotate(r.view.spin, r.angle || 0));
    place(dancer.view.g, dancer.x, dancer.y);

    const turn = Math.PI * ease((wound - (CYCLE - TURN)) / (TURN - .2));
    const at = a => ({ x: PIVOT.x + ARM * Math.cos(a), y: PIVOT.y + ARM * Math.sin(a) });
    const w = at(Math.PI + turn), other = at(turn), r = radius();
    arm.setAttribute("x1", w.x); arm.setAttribute("y1", w.y); arm.setAttribute("x2", other.x); arm.setAttribute("y2", other.y);
    drawSpindle(spindles[winding], w.x, w.y, r, 1);
    // the finished roll is taken off to the right, then an empty core is put on
    const off = ease((wound - 1.4) / 2.4);
    if (off < 1) drawSpindle(spindles[1 - winding], other.x + off * 190, other.y, FULL, 1);
    else drawSpindle(spindles[1 - winding], other.x, other.y, CORE, ease((wound - 4.4) / .8));

    const d = filmPath([LIP, ...rollers, { x: w.x, y: w.y, r, s: 1 }]);
    film.setAttribute("d", d); shine.setAttribute("d", d);
    shine.setAttribute("stroke-dashoffset", (-(time * SPEED) % 80).toFixed(1));

    screw.setAttribute("transform", `translate(${(time * 26 % 18).toFixed(1)} 0)`);
    heaters.forEach((h, i) => h.setAttribute("opacity", (.7 + .3 * Math.sin(time * 1.5 + i)).toFixed(2)));
    pellets.forEach(p => {
      const f = (time * .7 + p.at) % 1;
      p.e.setAttribute("cx", p.x); p.e.setAttribute("cy", (48 + 80 * f * f + 6 * f).toFixed(1));
    });

    const sweep = time / 3.2 % 2, u = sweep < 1 ? sweep : 2 - sweep;
    const i = Math.round(u * (N - 1));
    if (i !== lastSample) { profile[i] = sample(i / (N - 1), time); lastSample = i; }
    const hx = 662 + u * 100;
    heads.forEach(h => h.setAttribute("x", (hx - 11).toFixed(1)));
    beam.setAttribute("x1", hx); beam.setAttribute("x2", hx);
    live.setAttribute("points", points(918, 92, 138, 1.5));
    cursor.setAttribute("x1", 918 + u * 138); cursor.setAttribute("x2", 918 + u * 138);
    packets.forEach((c, k) => c.setAttribute("cx", (818 + 82 * ((time * .8 + k / 3) % 1)).toFixed(1)));
    rollText.textContent = "Roll " + roll;
    sheets.forEach((s, k) => {              // a new sheet drops in; the others move right
      const push = sheets[0].age, x = 1072 + 74 * (k - 1 + ease(push / .6));
      place(s.g, k ? x : 1072, k ? 36 : 36 - 130 * (1 - ease((s.age - .3) / .7)));
    });
  }

  // ---- running: only while visible; stopped at first if the visitor asked for less motion
  const button = document.getElementById("plant-toggle");
  let playing = !matchMedia("(prefers-reduced-motion: reduce)").matches, visible = true, last = null, frame = 0;
  function loop(now) {
    if (last !== null) step(Math.min(.05, (now - last) / 1000));
    last = now; draw();
    frame = requestAnimationFrame(loop);
  }
  function update() {
    cancelAnimationFrame(frame); last = null;
    if (playing && visible) frame = requestAnimationFrame(loop);
    button.textContent = playing ? "Pause animation" : "Play animation";
  }
  button.hidden = false;
  button.addEventListener("click", () => { playing = !playing; update(); });
  if ("IntersectionObserver" in window)
    new IntersectionObserver(e => { visible = e[e.length - 1].isIntersecting; update(); }).observe(svg);
  draw(); update();
})();
