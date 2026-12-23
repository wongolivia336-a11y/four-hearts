// Run against the Vite dev server and an isolated Chromium/Edge debugging target.
// STUDY_CDP_PORT=9231 STUDY_URL=http://127.0.0.1:5176/ node scripts/verify-room-mobile.mjs
import assert from "node:assert/strict";

const port = Number(process.env.STUDY_CDP_PORT || 9227);
const base = process.env.STUDY_URL || "http://127.0.0.1:5176/";
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target = targets.find((page) => page.type === "page" && page.url.startsWith(base));
assert.ok(target, `No preview page for ${base} on port ${port}`);
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let sequence = 0;
const pending = new Map();
const errors = [];
socket.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.text);
  if (!message.id || !pending.has(message.id)) return;
  const job = pending.get(message.id);
  pending.delete(message.id);
  if (message.error) job.reject(new Error(message.error.message));
  else job.resolve(message.result);
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence;
  pending.set(id, { resolve, reject });
  socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  return result.result.value;
};
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (expression, timeout = 45000) => {
  const deadline = Date.now() + timeout;
  while (Date.now() < deadline) {
    if (await evaluate(expression)) return;
    await sleep(150);
  }
  throw new Error(`Timed out waiting for ${expression}`);
};
const focus = async (id) => {
  await evaluate(`import(performance.getEntriesByType('resource').find(r => r.name.includes('/src/interaction/studyStore.ts'))?.name ?? '/src/interaction/studyStore.ts').then((store) => store.focus(${JSON.stringify(id)}))`);
  await sleep(900);
};
const tap = async (selector) => {
  const point = await evaluate(`(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    return { x, y, hit: document.elementFromPoint(x, y)?.closest(${JSON.stringify(selector)}) === element };
  })()`);
  assert.ok(point?.hit, `Control is not reachable: ${selector}`);
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: point.x, y: point.y, id: 1 }] });
  await sleep(70);
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await sleep(250);
};

const checkMacDisplay = async (view) => {
  // Project the GLB corners independently of the desktop's CSS transform.
  const drift = await evaluate(`(async () => {
    const source = performance.getEntriesByType('resource').find(r => r.name.includes('/@react-three_fiber.js'));
    const { _roots } = await import(source.name);
    const canvas = document.querySelector('.room-reveal-surface canvas[data-engine]');
    const { scene, camera } = _roots.get(canvas).store.getState();
    const display = scene.getObjectByName('MAC_display_REPLACE_with_existing_React_Html');
    const { min, max } = display.geometry.boundingBox;
    const desktop = document.querySelector('.laptop-os');
    const viewport = canvas.getBoundingClientRect();
    return Math.max(...[[0,0], [1,0], [1,1], [0,1]].map(([x,y]) => {
      const corner = min.clone().set(x ? max.x : min.x, y ? min.y : max.y, max.z);
      const projected = display.localToWorld(corner).project(camera);
      const probe = document.createElement('span');
      Object.assign(probe.style, { position: 'absolute', width:'0', height:'0',
        left: (x * desktop.offsetWidth - desktop.clientLeft) + 'px',
        top: (y * desktop.offsetHeight - desktop.clientTop) + 'px' });
      desktop.append(probe);
      const actual = probe.getBoundingClientRect();
      probe.remove();
      return Math.hypot(actual.left - viewport.left - (1 + projected.x) * viewport.width / 2,
        actual.top - viewport.top - (1 - projected.y) * viewport.height / 2);
    }));
  })()`);
  assert.ok(drift < 1, `Macintosh desktop drifted ${drift}px in ${view}`);
};

try {
  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  const url = new URL(base);
  url.searchParams.set("room-mobile-check", Date.now().toString());
  url.hash = "#room";
  await send("Page.navigate", { url: url.href });
  await until(`document.querySelector('.room-reveal-surface')?.dataset.revealInteractive === 'true'`);

  await until("document.querySelector('.mac-invitation') && !document.querySelector('.speech-loader:not(.speech-loader--hidden)')");
  await tap(".mac-invitation");
  await until("!!document.querySelector('.mac-files-open')");
  await tap(".mac-files-open");
  await until("!!document.querySelector('.mac-files[open]')");
  assert.equal(await evaluate("document.querySelectorAll('[data-mac-file]').length === document.querySelectorAll('.laptop-os__shortcut').length"), true);
  await tap(".mac-files__views button:nth-child(2)");
  await until("!!document.querySelector('.mac-files__live')");
  assert.ok(await evaluate(`Array.from(document.querySelectorAll(".mac-files__live"))
    .every(a => (a.hostname.endsWith(".vercel.app") || a.origin === location.origin &&
      (a.pathname === "/knock-demo/index.html" || a.pathname.startsWith("/portfolio/editions/"))) &&
      a.target === "_blank" && a.relList.contains("noopener"))`));
  assert.ok(await evaluate("document.querySelectorAll('.mac-files__live').length >= document.querySelectorAll('.laptop-os__shortcut .laptop-os__web-mark').length"));
  await tap(".mac-files__views button:first-child");
  console.log("PASS Mac live previews and files are independently reachable");
  await tap('[data-mac-file="knock-knock"]');
  await until("!!document.querySelector('.mac-files .kk-cta')");
  await tap(".kk-cta");
  await until("!!document.querySelector('.project-preview[open]')");
  await evaluate("history.back()");
  await until("document.activeElement.matches('.kk-cta') && !document.querySelector('.project-preview[open]')");
  await evaluate("history.back()");
  await until("document.activeElement.dataset.macFile === 'knock-knock'");
  await evaluate("history.forward()");
  await until("!!document.querySelector('.mac-files .archive__back')");
  await tap(".mac-files .archive__back");
  await until("document.activeElement.dataset.macFile === 'knock-knock'");
  const bottom = await evaluate(`(() => {
    const list = document.querySelector(".mac-files__list");
    list.scrollTop = list.scrollHeight;
    return list.scrollTop;
  })()`);
  await tap("[data-mac-file]:last-child");
  await until("!!document.querySelector('.mac-files .archive__back')");
  await evaluate("history.back()");
  await until("document.activeElement.matches('[data-mac-file]:last-child')");
  assert.equal(await evaluate("document.querySelector('.mac-files__list').scrollTop"), bottom);
  await evaluate("document.querySelector('.mac-files__list').scrollTop = 0");
  console.log("PASS Back and Forward restore the project, file list, focus and scroll position");
  await tap("[data-mac-file]");
  await until("!!document.querySelector('.mac-files .archive__back')");
  await tap(".mac-files .archive__back");
  await tap(".mac-files__list header button");
  await until("document.activeElement.matches('.mac-files-open')");
  await evaluate("history.back()");
  await until("!document.querySelector('.laptop-os') && location.hash === '#room'");
  await evaluate("history.forward()");
  await until("!!document.querySelector('.laptop-os')");
  await tap(".room-guide__pull-back");
  await until("document.activeElement === document.querySelector('.room-guide__trigger')");
  console.log("PASS discover the computer, read a file, return to Room");
  await tap(".room-guide__trigger");
  await until("document.activeElement === document.querySelector('.room-guide__close')");
  assert.equal(await evaluate("!!document.querySelector('.room-guide__sheet[aria-modal=true]') && !window.__studyCameraControls.enabled && document.querySelector('.page-sheet--index').inert"), true);
  const key = async (key, windowsVirtualKeyCode) => {
    const data = { key, code: key, windowsVirtualKeyCode };
    await send("Input.dispatchKeyEvent", { type: "rawKeyDown", ...data });
    if (key === "Enter") await send("Input.dispatchKeyEvent", { type: "char", text: "\r", ...data });
    await send("Input.dispatchKeyEvent", { type: "keyUp", ...data });
  };
  await key("Escape", 27);
  await until("document.activeElement === document.querySelector('.room-guide__trigger')");
  assert.equal(await evaluate("location.hash"), "#room");
  await key("Enter", 13);
  await until("!!document.querySelector('.room-guide__sheet')");
  await sleep(300);
  await tap("[data-room-target=shelf]");
  await until("!!document.querySelector('.panel--reading') && document.activeElement === document.querySelector('.panel__close')");
  await sleep(300);
  await tap(".panel__close");
  await until("document.activeElement === document.querySelector('.room-guide__trigger')");
  console.log("PASS Room directory, keyboard, camera lock and focus return");

  await tap(".room-guide__trigger");
  await until("!!document.querySelector('[data-room-target=window]')");
  await evaluate("document.querySelector('[data-room-target=window]').scrollIntoView({block:'nearest',behavior:'instant'})");
  await tap("[data-room-target=window]");
  await until("!!document.querySelector('.glass-controls') && !window.__studyCameraControls.enabled");
  const caption = await evaluate("document.querySelector('.glass-controls__title').textContent");
  await tap("[data-glass=next]");
  assert.notEqual(await evaluate("document.querySelector('.glass-controls__title').textContent"), caption);
  await tap("[data-glass=clear]");
  assert.equal(await evaluate("document.querySelector('[data-glass=clear]').dataset.clear"), "true");
  await key("ArrowLeft", 37);
  await until("document.querySelector('[data-glass=clear]').dataset.clear === 'false'");
  assert.equal(await evaluate("document.querySelector('.glass-controls__title').textContent"), caption);
  await tap(".room-guide__pull-back");
  await until("document.activeElement === document.querySelector('.room-guide__trigger') && window.__studyCameraControls.enabled");
  console.log("PASS glassaha scene selection, keyboard, camera lock and return");

  for (const [width, height] of [[320, 568], [360, 800], [390, 844], [430, 932]]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: true });
    await focus("whiteboard");
    await until(`!!document.querySelector('.research-project--no-cover .research-project__body')`);
    const result = await evaluate(`(() => {
      const panel = document.querySelector('.panel');
      const card = document.querySelector('.research-project--no-cover');
      const body = card.querySelector('.research-project__body');
      panel.scrollTop = panel.scrollHeight;
      const close = panel.querySelector('.panel__close').getBoundingClientRect();
      const description = panel.querySelector('.panel__body').getBoundingClientRect();
      return { card: card.clientWidth, body: body.clientWidth, modal: panel.getAttribute('aria-modal'),
        close: { top: close.top, bottom: close.bottom, width: close.width, height: close.height },
        headingClear: close.left >= description.right || close.bottom <= description.top,
        cameraEnabled: window.__studyCameraControls?.enabled };
    })()`);
    assert.ok(result.body > result.card * 0.8, `No-cover research text is squeezed at ${width}px`);
    assert.equal(result.modal, "true");
    assert.equal(result.cameraEnabled, false);
    assert.equal(result.headingClear, true, `Close control covers the heading at ${width}px`);
    assert.ok(result.close.top >= 0 && result.close.bottom <= height && result.close.width >= 44 && result.close.height >= 44);
    await tap(".panel__close");
    assert.equal(await evaluate(`!!document.querySelector('.panel')`), false);
    console.log(`PASS research sheet and close control at ${width}px`);
  }

  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await focus(null);
  await sleep(1800);
  await evaluate(`window.__studyCameraControls.rotate(-0.34, 0.1, false)`);
  await sleep(500);
  const cameraPose = `(() => { const camera = window.__studyCameraControls; return camera.getPosition(camera.camera.position.clone(), false).toArray(); })()`;
  const beforeFocus = await evaluate(cameraPose);
  await focus("shelf");
  await until(`!!document.querySelector('.panel--reading')`);
  assert.equal(await evaluate(`!!document.querySelector('.panel--reading') && !window.__studyCameraControls.enabled`), true);
  await tap(".panel__close");
  await sleep(3000);
  const afterFocus = await evaluate(cameraPose);
  assert.ok(Math.hypot(...afterFocus.map((value, i) => value - beforeFocus[i])) < 0.12, "Closing a sheet should restore the previous camera view");
  console.log("PASS camera returns to the visitor's view");

  for (const id of ["phone", "marshall", "posters"]) {
    await focus(id);
    await until(`document.querySelector('.panel')?.dataset.roomObject === ${JSON.stringify(id)}`);
    const state = await evaluate(`({ modal: document.querySelector('.panel')?.getAttribute('aria-modal'),
      backdrop: !!document.querySelector('.panel-backdrop'), camera: window.__studyCameraControls?.enabled,
      focused: document.activeElement === document.querySelector('.panel__close') })`);
    assert.deepEqual(state, { modal: "true", backdrop: true, camera: false, focused: true }, `${id} needs the same touch sheet behaviour`);
    await tap(".panel__close");
  }
  console.log("PASS phone, music and cinema share the touch sheet");

  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: true });
  await focus("shelf");
  await until(`!!document.querySelector('.panel--reading')`);
  const landscape = await evaluate(`(() => {
    const panel = document.querySelector('.panel');
    const close = panel.querySelector('.panel__close');
    const rect = close.getBoundingClientRect();
    return { coarse: matchMedia('(pointer: coarse)').matches, modal: panel.getAttribute('aria-modal'),
      backdrop: !!document.querySelector('.panel-backdrop'), camera: window.__studyCameraControls.enabled,
      hit: document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)?.closest('button') === close,
      scroll: getComputedStyle(document.querySelector('.reading-panel__books')).overflowY };
  })()`);
  assert.deepEqual(landscape, { coarse: true, modal: "true", backdrop: true, camera: false, hit: true, scroll: "visible" });
  await evaluate(`document.querySelector('.panel').scrollTop = document.querySelector('.panel').scrollHeight`);
  await sleep(200);
  assert.equal(await evaluate(`(() => { const panel = document.querySelector('.panel').getBoundingClientRect(); const last = document.querySelector('.reading-book:last-child').getBoundingClientRect(); return last.bottom <= panel.bottom && last.top >= panel.top; })()`), true, "The final book should be reachable in landscape");
  await tap(".panel__close");
  console.log("PASS landscape sheet, unobstructed close and last book");

  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await focus("portfolio");
  await until(`document.activeElement === document.querySelector('.viewer__close')`);
  assert.equal(await evaluate(`document.querySelector('.viewer')?.getAttribute('aria-modal')`), "true");
  await send("Input.dispatchKeyEvent", { type: "keyDown", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await send("Input.dispatchKeyEvent", { type: "keyUp", key: "Escape", code: "Escape", windowsVirtualKeyCode: 27 });
  await until(`!document.querySelector('.viewer')`);
  console.log("PASS reading and portfolio dialog focus, camera lock and Escape");

  await focus("laptop");
  await until(`!!document.querySelector('.laptop-os__shortcut')`);
  await sleep(1300);
  await checkMacDisplay("portrait");
  await evaluate("window.__studyCameraControls.rotate(.2, -.67, false)");
  await sleep(500);
  await checkMacDisplay("tilted portrait");
  // The first shortcut now opens a project reader. The Projects utility
  // opens a movable window that should stay on the CRT when rotating.
  await tap(".laptop-os__shortcut");
  await until("!!document.querySelector('.mac-files[open] .archive__back')");
  await tap(".mac-files .archive__back");
  await until("!document.querySelector('.mac-files[open]')");
  await tap(".laptop-os__utility");
  await until("!!document.querySelector('.laptop-os__window--active')");
  for (const [width, height] of [[844, 390], [402, 693]]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 3, mobile: true });
    await sleep(1200);
    await checkMacDisplay(`${width}x${height}`);
    assert.equal(await evaluate("!!document.querySelector('.laptop-os__window--active')"), true);
  }
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  console.log("PASS Macintosh corners and touch targets follow the camera and phone rotation");
  // A missing WebGL context must leave both the Mac files and Index reachable.
  const { identifier } = await send("Page.addScriptToEvaluateOnNewDocument", { source: `
    const nativeContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...options) {
      return /webgl/.test(kind) ? null : nativeContext.call(this, kind, ...options);
    };
  ` });
  try {
    url.searchParams.set("without-webgl", "1");
    url.hash = "#index";
    await send("Page.navigate", { url: url.href });
    await until("location.hash === '#index' && !!document.querySelector('.desk-print') && !document.querySelector('.speech-loader:not(.speech-loader--hidden)')");
    await tap(".desk-print");
    await until("document.querySelectorAll('.room-loading-error').length === 1", 5000);
    await tap(".room-wait__art .mac-files-open");
    await until("!!document.querySelector('.mac-files[open]')");
    await tap("[data-mac-file]");
    await until("!!document.querySelector('.mac-files .archive__back')");
    await tap(".mac-files .archive__back");
    await tap(".mac-files__list header button");
    assert.equal(await evaluate("location.hash"), "#room");
    console.log("PASS the paper Mac opens files without WebGL");
    await tap(".room-loading-error .room-wait__work");
    await until("location.hash === '#works' && document.activeElement.matches('.work .photo')");
    await tap(".work .photo");
    await until("!!document.querySelector('.archive__project-detail')");
    console.log("PASS work is reachable without WebGL");
  } finally {
    await send("Page.removeScriptToEvaluateOnNewDocument", { identifier });
    url.searchParams.delete("without-webgl");
    await send("Page.navigate", { url: url.href });
  }
  assert.deepEqual(errors, []);
  console.log("PASS no uncaught page exceptions");
} finally {
  socket.close();
}
