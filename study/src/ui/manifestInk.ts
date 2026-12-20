import { cloverType, inkBrush, inkFont, inks, type TypeMark } from "./inkType";

const clamp = (t: number) => Math.max(0, Math.min(1, t));
const smooth = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

type Target = { x: number; y: number; opacity: number; stroke?: number };

// Pair close neighbours across the seven drawings. Reading each one in narrow
// vertical strips keeps the letters in a fold together as they travel.
function inColumns<T extends Pick<Target, "x" | "y">>(items: T[]) {
  const step = Math.ceil(Math.sqrt(items.length));
  items.sort((a, b) => a.x - b.x);
  const order: T[] = [];
  for (let i = 0; i < items.length; i += step) {
    order.push(...items.slice(i, i + step).sort((a, b) => a.y - b.y));
  }
  return order;
}

// Print each glyph once per ink and pixel density. Fractional positions are
// cheap to animate without asking the browser to typeset hundreds per frame.
function printType(marks: TypeMark[], font: string, ratio: number) {
  const page = document.createElement("canvas");
  const glyphs = [...new Set(marks.map(m => m.glyph))];
  const pen = page.getContext("2d")!;
  pen.font = font;
  const cell = Math.ceil(pen.measureText("M").width * ratio * 1.25) * 2;
  page.width = glyphs.length * cell;
  page.height = inks.length * cell;
  pen.scale(ratio, ratio);
  pen.font = font;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  const edge = cell / ratio;
  inks.forEach((ink, row) => {
    pen.fillStyle = ink;
    glyphs.forEach((glyph, col) => pen.fillText(glyph, (col + .5) * edge, (row + .5) * edge));
  });
  return { page, cell, edge, columns: marks.map(mark => glyphs.indexOf(mark.glyph)), count: glyphs.length };
}

// One glyph per ink cell, independent of installed fonts and canvas readback.
const question = [
  "#####    #####    #####",
  "#####   #######   #####",
  "##     ##     ##     ##",
  "##     ##     ##     ##",
  "##            ##     ##",
  "##           ###     ##",
  "##          ###      ##",
  "##         ###       ##",
  "##        ###        ##",
  "##        ##         ##",
  "##                   ##",
  "##        ##         ##",
  "##        ##         ##",
  "#####             #####",
  "#####             #####",
].flatMap((line, y) => Array.from(line).flatMap((cell, x) => cell === "#" ? [{ x: x - 11, y: y - 7 }] : []));

type Quiet = { x: number; y: number; w: number; h: number };
const turn = 2 * Math.PI;
const clearOf = (x: number, y: number, box: Quiet) =>
  smooth((Math.max(Math.abs(x - box.x) - box.w, Math.abs(y - box.y) - box.h) - 6) / 24);

// Small, cached pigment washes. Moving these behind the type avoids filtering
// the full viewport or putting a hard-edged bright disk under the pointer.
function paperLight() {
  return ["#f1ad80", "#90b3db", "#da8eaa", "#ecd182", "#a5bf9d"].map(color => {
    const c = document.createElement("canvas");
    c.width = c.height = 240;
    const g = c.getContext("2d")!;
    const tint = g.createRadialGradient(120, 120, 0, 120, 120, 120);
    for (let i = 0; i <= 14; i++) {
      const r = i / 14;
      tint.addColorStop(r, color + Math.round(255 * (1 - smooth(r)) ** 1.55).toString(16).padStart(2, "0"));
    }
    g.fillStyle = tint;
    g.fillRect(0, 0, 240, 240);
    return c;
  });
}

// Peach, blue, rose, amber and green travel across the paper with the text.
const washes = [
  [.25,.24, .70,.70, .88,.52, .57,.28, .15,.62],
  [.38,.33, .14,.49, .29,.66, .17,.34, .82,.73],
  [.65,.30, .31,.64, .73,.66, .31,.28, .50,.80],
  [.78,.58, .68,.34, .81,.26, .47,.73, .23,.31],
  [.22,.27, .24,.68, .43,.46, .16,.54, .86,.72],
  [.69,.64, .34,.27, .29,.65, .68,.28, .54,.78],
  [.34,.36, .22,.62, .42,.66, .14,.29, .84,.56],
];

// The ink spans the entire paper. Measure the typeset blocks, including the
// longest paragraph of each chapter, before placing and masking the marks.
export function mountManifestInk(canvas: HTMLCanvasElement, stage: HTMLElement, reduced: boolean) {
  const pages = Array.from(stage.querySelectorAll<HTMLElement>(".note-copy"));
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const pigment = paperLight();
  let width = 0, height = 0, size = 0;
  let frame = 0, last = 0, position = 0, scroll = 0;
  let quiet: Quiet[] = [], stacked = false, compact = false;
  let dirty = true, small = false, type: ReturnType<typeof cloverType>;
  let print: ReturnType<typeof printType>;
  const poses: Target[][] = [];
  const schedule = () => { if (!frame) frame = requestAnimationFrame(draw); };
  const brush = reduced ? null : inkBrush(stage, schedule);

  const resize = () => {
    dirty = false;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const layout = getComputedStyle(stage);
    stacked = layout.getPropertyValue("--portrait").trim() === "1";
    compact = layout.getPropertyValue("--compact").trim() === "1";
    small = stacked || compact;
    size = Math.min(width * (stacked ? .58 : .37), height * (stacked ? .315 : .65));
    const heights = pages.map(el => el.offsetHeight);
    pages.forEach((el, i) => el.style.setProperty("--half", heights[i] / 2 + "px"));
    quiet = pages.map((el, i) => ({
      x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth / 2, h: heights[i] / 2,
    }));
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    type = cloverType(Math.max(small ? 190 : 260, size));
    type.marks = inColumns(type.marks);
    const letterSize = Math.round(Math.min(18, Math.max(small ? 10 : 12, width / 68)));
    print = printType(type.marks, inkFont(letterSize), ratio);
    poses.length = 0;
  };

  const target = (scene: number, mark: TypeMark, i: number): Target => {
    const n = type.marks.length, t = i / n;
    const { x: ox, y: oy, w, h } = quiet[scene];
    // The fingerprint, question mark and clover share a clear patch of paper.
    // On short landscape phones that patch is beside the text, like on desktop.
    const focusX = stacked ? width * .5 : compact ? (ox - w) * .5 : width * .267;
    const focusY = stacked ? (oy - h + 52) * .5 : height * .50;
    const room = stacked ? oy - h - 68 : compact ? Math.min(ox - w - 40, height - 110) : size;
    const figure = Math.min(size, Math.max(70, room));
    const scatter = mark.tone - .5;
    const lane = i % 4;
    const theta = turn * (Math.floor(i / 4) + lane * .21) / Math.ceil(n / 4);
    switch (scene) {
      case 0: {
        // Two loose, asymmetric ribbons reunite beyond the line of type.
        const u = Math.floor(i / 8) / Math.ceil(n / 8);
        const sign = i % 8 < 4 ? -1 : 1;
        const arch = Math.sin(Math.PI * u);
        const ripple = Math.sin(turn * (1.23 * u + lane * .024) - .7);
        const lift = (h + 33) * arch + (lane - .6) * Math.min(22, height * .038);
        return { x: width * (.01 + u * .98), y: oy + sign * lift + ripple * height * .090 + 10 * scatter,
          opacity: (.48 + .5 * mark.tone) * (lane === 3 ? .58 : 1) };
      }
      case 1: {
        // A thumbprint made of irregular, open loops.
        // Weight the seven rings by circumference (2, 3, …, 8) to space the glyphs evenly.
        const band = Math.min(6, Math.floor((Math.sqrt(9 + 280 * t) - 3) / 2));
        const along = (35 * t - band * (band + 3) / 2) / (band + 2);
        const a = turn * along * .89 + 1.3 + band * .15;
        const r = (.105 + band * .066) * figure * (1 + .047 * Math.sin(3 * a + .4 * band));
        return { x: focusX + r * (.88 * Math.cos(a) - .18 * Math.sin(a)),
          y: focusY + r * (.91 * Math.sin(a) + .15 * Math.cos(a)), opacity: .97 - .06 * band };
      }
      case 2: {
        // Alternating short and long marks around the reading space.
        const rays = Math.min(stacked ? 46 : 76, Math.floor(n / 3));
        const ray = i % rays, rank = Math.floor(i / rays);
        const angle = (ray + Math.sin(ray * 47) * .15) * turn / rays;
        const dx = Math.cos(angle), dy = Math.sin(angle);
        const edge = Math.min((ox - 8) / Math.abs(dx), (height * .5 - 38) / Math.abs(dy));
        const start = Math.min((w + 19) / Math.abs(dx), (h + 19) / Math.abs(dy));
        const reach = Math.max(0, edge - start);
        const span = Math.min(105, reach * (.22 + .2 * Math.cos(ray * 5.5) ** 2));
        const base = start + reach * (.21 + .29 * (.5 + .5 * Math.sin(ray * 13.37)));
        const r = rank === 0 ? base : rank === 1 ? base - 15 : base + span + 15;
        return { x: ox + r * dx, y: oy + r * dy, stroke: rank === 0 ? span : 0,
          opacity: rank < 3 && r > start && r < edge ? smooth(reach / 56) * (rank ? .97 : .74) : 0 };
      }
      case 3: {
        // Two intersecting orbits. Only the type follows their paths.
        const dx = Math.cos(theta), dy = Math.sin(theta);
        const r = .76 + lane * .073;
        return { x: width * (.5 + .50 * r * dx),
          y: height * (.5 + r * (.29 * dy + dx * (lane < 2 ? .165 : -.165))) + scatter * 6,
          opacity: lane % 2 === 0 ? .9 : .5 };
      }
      case 4: {
        const pt = question[i % question.length];
        const space = Math.min(width * (stacked ? .033 : .016), figure / 16);
        if (i < question.length) return { x: focusX + pt.x * space, y: focusY + pt.y * space,
          opacity: Math.abs(pt.x) < 7 ? 1.19 : .81 };
        const radius = 1 - .18 * mark.tone;
        const x = ox + Math.cos(turn * t) * width * .36 * radius;
        const y = oy + Math.sin(turn * t) * height * .39 * radius;
        const clearance = Math.max(Math.abs(x - focusX) - space * 11, Math.abs(y - focusY) - space * 7);
        return { x, y, opacity: (.22 + .15 * scatter) * smooth(clearance / 42) };
      }
      case 5: {
        // A four-lobed outline, laid around the title like a margin note.
        const a = theta + .22;
        const r = .82 + lane * .053 - .142 * Math.cos(4 * a) + scatter * .034;
        return { x: ox + width * .485 * r * Math.cos(a),
          y: oy + height * .418 * r * Math.sin(a), opacity: lane === 3 ? .39 : .85 };
      }
      default:
        return { x: focusX + mark.x * figure, y: focusY + mark.y * figure,
          opacity: 1 - .36 * smooth((Math.hypot(mark.x, mark.y) - .26) / .24) };
    }
  };

  const drawing = (index: number) => {
    if (poses[index]) return poses[index];
    const points = type.marks.map((mark, i) => target(index, mark, i));
    // The bookmark already has the glyphs in their original leaf positions.
    poses[index] = index === 6 ? points : inColumns(points);
    return poses[index];
  };

  const draw = (now: number) => {
    frame = 0;
    if (dirty) resize();
    if (!width || !height) return;
    const dt = Math.min(.05, (now - last) / 1000);
    last = now;
    const final = washes.length - 1;
    const pose = Math.min(final, Math.max(0, position));
    const a = Math.floor(pose), b = Math.min(a + 1, final);
    const phase = pose - a, mix = smooth(phase);
    const from = drawing(a), to = phase ? drawing(b) : from;
    const { x: ox, y: oy } = quiet[2];
    const { page, columns, count, cell, edge } = print;
    const radius = Math.min(142, Math.max(28, size * .37));
    const ease = 1 - Math.exp(-16 * dt);
    const flutter = Math.sin(Math.PI * scroll);
    let moving = false;
    ctx.clearRect(0, 0, width, height);
    // The pigment follows the same path in both scroll directions.
    const rw = Math.max(width * .50, height * .53), rh = height * .68;
    for (let k = 0; k < pigment.length; k++) {
      const x = width * lerp(washes[a][2 * k], washes[b][2 * k], mix);
      const y = height * lerp(washes[a][2 * k + 1], washes[b][2 * k + 1], mix);
      ctx.globalAlpha = k < 3 ? .24 : .21;
      ctx.drawImage(pigment[k], x - rw, y - rh, rw * 2, rh * 2);
    }
    for (let i = 0; i < type.marks.length; i++) {
      const mark = type.marks[i];
      const p = from[i], q = to[i];
      // A few rows lift first. The same shallow arcs run backwards on rewind.
      const lag = .12 * mark.x + .055 * mark.y + .046 * (mark.tone - .5);
      const t = mix === 0 || mix === 1 ? mix : smooth(phase - lag * 4 * phase * (1 - phase));
      const lift = 4 * t * (1 - t);
      const bend = lift * (.055 + mark.tone * .095);
      let x = lerp(p.x, q.x, t) - (q.y - p.y) * bend;
      let y = lerp(p.y, q.y, t) + (q.x - p.x) * bend;
      // Let the letters lift and settle once per paragraph. A stationary
      // reader gets a still page and reversing the scroll retraces the path.
      x += flutter * Math.sin(scroll * 1.4 + mark.y * 9) * (small ? 4 : 9);
      y += flutter * Math.cos(mark.x * 7 + scroll + mark.tone) * (small ? 5 : 12);
      if (brush?.disturb(mark, x, y, radius, ease)) moving = true;
      x += mark.dx;
      y += mark.dy;
      const density = (small ? .64 : .52) + .345 * mark.tone;
      let opacity = lerp(p.opacity, q.opacity, t) * density * (1 - .18 * lift);
      opacity *= lerp(clearOf(x, y, quiet[a]), 1, smooth((mix - .52) / .36));
      opacity *= lerp(1, clearOf(x, y, quiet[b]), smooth((mix - .12) / .36));
      opacity = clamp(opacity) * smooth((Math.min(y, height - y) - (small ? 18 : 28)) / (small ? 37 : 48));
      if (opacity < .01) continue;
      if (mark.dx || mark.dy) brush?.catchLight(mark, x, y, opacity);
      const stroke = lerp(p.stroke || 0, q.stroke || 0, t);
      const line = smooth((stroke - 2) / 18);
      if (line > 0) {
        // A tapered impression from the nib, with no hard swap to a solid bar.
        const d = Math.max(1, Math.hypot(x - ox, y - oy));
        const dx = (x - ox) / d, dy = (y - oy) / d;
        const safe = Math.min(height * .22, 86);
        const room = (Math.min(y, height - y) - safe) / Math.max(.001, Math.abs(dy));
        const length = Math.min(stroke, Math.max(0, room));
        const half = 1.1 + 1.26 * mark.tone;
        ctx.globalAlpha = opacity * line;
        ctx.fillStyle = inks[mark.leaf];
        ctx.beginPath();
        ctx.moveTo(x - dy * half, y + dx * half);
        ctx.lineTo(x + length * dx, y + length * dy);
        ctx.lineTo(x + dy * half, y - dx * half);
        ctx.quadraticCurveTo(x - dx * half * 2, y - dy * half * 2, x - dy * half, y + dx * half);
        ctx.fill();
      }
      if (line < 1) {
        // Resetting the alphabet on every frame would flicker. Each mark
        // changes character once, at its own point along the curved path.
        const turnAt = .18 + mark.tone * .64;
        const alphabet = Math.floor(scroll + turnAt);
        const col = (columns[i] + alphabet * (1 + i % 3)) % count;
        ctx.globalAlpha = opacity * (1 - line);
        ctx.drawImage(page, col * cell, mark.leaf * cell, cell, cell, x - edge / 2, y - edge / 2, edge, edge);
      }
    }
    ctx.globalAlpha = 1;
    brush?.expose(ctx, radius * 1.58);
    if (moving) schedule();
  };
  const observer = new ResizeObserver(() => { dirty = true; schedule(); });
  observer.observe(canvas);
  pages.forEach(el => observer.observe(el));
  return {
    seek(next: number, distance: number, now: number) {
      if (next === position && scroll === distance && !dirty) return;
      position = next;
      scroll = distance;
      // The reader already batched this update in requestAnimationFrame.
      if (frame) cancelAnimationFrame(frame);
      draw(now);
    },
    destroy() {
      observer.disconnect();
      brush?.destroy();
      cancelAnimationFrame(frame);
      ctx.clearRect(0, 0, width, height);
    },
  };
}
