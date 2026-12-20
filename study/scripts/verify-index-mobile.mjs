// Run against a running Vite preview and a Chromium/Edge CDP page.
// Example: STUDY_URL=http://127.0.0.1:5176/ STUDY_CDP_PORT=9227 node scripts/verify-index-mobile.mjs
import assert from "node:assert/strict";

const base = process.env.STUDY_URL || "http://127.0.0.1:5176/";
const port = Number(process.env.STUDY_CDP_PORT || 9227);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target = targets.find((page) => page.type === "page" && page.url.startsWith(base));
assert.ok(target, `No Chromium page for ${base} on debugging port ${port}`);
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.onopen = resolve; socket.onerror = reject; });
let sequence = 0;
const pending = new Map(), exceptions = [];
socket.onmessage = (event) => {
  const message = JSON.parse(event.data);
  if (message.method === "Runtime.exceptionThrown") exceptions.push(message.params.exceptionDetails.text);
  if (!message.id || !pending.has(message.id)) return;
  const job = pending.get(message.id); pending.delete(message.id);
  if (message.error) job.reject(new Error(message.error.message));
  else job.resolve(message.result);
};
const send = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++sequence; pending.set(id, { resolve, reject }); socket.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const result = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
};
const waitFor = async (expression, limit = 12000) => {
  const until = Date.now() + limit;
  while (Date.now() < until) { if (await evaluate(expression)) return; await sleep(100); }
  throw new Error(`Timed out: ${expression}`);
};
const touch = async (x, y, dx = 0, dy = 0) => {
  await send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y, id: 1 }] });
  if (dx || dy) {
    for (let i = 1; i <= 8; i++) {
      await send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + dx * i / 8, y: y + dy * i / 8, id: 1 }] });
      await sleep(25);
    }
  } else await sleep(70);
  await send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
};
const center = (selector) => evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; const r = e.getBoundingClientRect(); return { x:r.left+r.width/2, y:r.top+r.height/2 }; })()`);
const scrollTo = async (selector) => {
  await evaluate(`(() => { const root=document.querySelector('main.archive'), item=document.querySelector(${JSON.stringify(selector)}); root.scrollTo({top:root.scrollTop+item.getBoundingClientRect().top-root.getBoundingClientRect().top-110,behavior:'instant'}); })()`);
  await sleep(250);
};
const tapSelector = async (selector) => { const point = await center(selector); assert.ok(point, `Missing ${selector}`); await touch(point.x, point.y); };
const check = (name, condition) => { assert.ok(condition, name); console.log(`PASS ${name}`); };

try {
  await send("Page.enable"); await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  const url = new URL(base); url.searchParams.set("mobile-check", Date.now().toString()); url.hash = "#index";
  await send("Page.navigate", { url: url.href });
  await waitFor("Boolean(document.querySelector('main.archive'))");
  await waitFor("!document.querySelector('.speech-loader:not(.speech-loader--hidden)')", 30000);
  await sleep(250);

  // Check the original gap between phone and tablet layouts, and both sides of the new wrap.
  for (const width of [320, 360, 600, 601, 640, 641, 741, 390]) {
    await send("Emulation.setDeviceMetricsOverride", { width, height: 844, deviceScaleFactor: 1, mobile: true });
    await evaluate("document.fonts.ready.then(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))");
    const tabsFit = await evaluate(`(() => {
      const tabs = document.querySelector(".nav-links");
      const row = tabs.getBoundingClientRect();
      return tabs.scrollWidth <= tabs.clientWidth && [...tabs.querySelectorAll("a")].every(tab => {
        const r = tab.getBoundingClientRect();
        const hit = document.elementFromPoint(r.right - 2, r.top + r.height / 2);
        return r.left >= row.left - 1 && r.right <= row.right + 1 && tab.contains(hit);
      });
    })()`);
    check(`navigation fits and all tabs are reachable at ${width}px`, tabsFit);
    check(`three education folders share a row with Zhenru in the middle at ${width}px`, await evaluate(`(() => {
      const covers = [...document.querySelectorAll('#education .paper-folder')];
      const rows = covers.map(el => el.getBoundingClientRect());
      return covers.map(el => el.dataset.tone).join(',') === 'tongji,zhenru,gamma'
        && rows.every(r => r.width >= 70 && r.left >= 0 && r.right <= innerWidth && Math.abs(r.top - rows[0].top) < 8)
        && rows[0].right <= rows[1].left && rows[1].right <= rows[2].left;
    })()`));
  }
  check("the identity is below the sticky navigation", await evaluate("document.querySelector('.desk-hello').getBoundingClientRect().top > document.querySelector('.nav').getBoundingClientRect().bottom"));
  check("the particle bleed does not widen the Index", await evaluate("document.querySelector('main.archive').scrollWidth === document.querySelector('main.archive').clientWidth"));
  await waitFor("document.querySelectorAll('.v9-paper-stickers canvas:not([hidden])').length === 14");
  check("the Steve Jobs print is included on mobile", await evaluate("!!document.querySelector('canvas[data-sticker=jobs]:not([hidden])')"));
  await tapSelector(".name-portrait");
  await waitFor("document.querySelector('.name-portrait img').naturalWidth && getComputedStyle(document.querySelector('.name-portrait img')).opacity === '1'");
  check("tapping the name reveals Olivia’s drawing", await evaluate("document.querySelector('.name-portrait').getAttribute('aria-pressed') === 'true'"));
  await tapSelector(".name-portrait");
  await waitFor("document.querySelector('.name-portrait').getAttribute('aria-pressed') === 'false'");
  await tapSelector(".desk-explore");
  await waitFor("document.querySelectorAll('.hero-clover [data-leaf]')[1].getAttribute('aria-pressed') === 'true'");
  await sleep(950);
  check("Explore brings the wheel and its next destination into view", await evaluate("document.querySelector('.clover-stage').getBoundingClientRect().top >= document.querySelector('.nav').getBoundingClientRect().bottom && document.querySelector('.preview-explore').getBoundingClientRect().bottom <= innerHeight"));
  await tapSelector(".nav-logo");
  await waitFor("document.querySelector('main.archive').scrollTop <= 1");
  await tapSelector(".desk-cv");
  await waitFor("!!document.querySelector('dialog[open] .desk-resume')");
  await sleep(300);
  await tapSelector(".resume-original");
  await waitFor("document.querySelector('.desk-resume .plate-reader[open] img')?.naturalWidth > 0");
  check("the original résumé matches the preview", await evaluate("document.querySelector('.plate-reader img').src === document.querySelector('.resume-original img').src"));
  await tapSelector(".plate-reader__bar button:last-of-type");
  await waitFor("document.querySelector('.plate-reader output').textContent === '160%'");
  await tapSelector(".plate-reader__bar button:first-child");
  await waitFor("!document.querySelector('.plate-reader') && !!document.querySelector('dialog[open] .desk-resume')");
  await sleep(200);
  await tapSelector("dialog[open] .v9-index-dialog__close");
  await waitFor("!document.querySelector('dialog[open]')");
  await tapSelector(".desk-actions a");
  await waitFor("Math.abs(document.querySelector('#works').getBoundingClientRect().top - document.querySelector('.nav').getBoundingClientRect().bottom) < 2");
  await waitFor("document.querySelector('.nav-links [aria-current]')?.hash === '#works'");
  check("the first section inks only its own leaf", await evaluate("document.querySelectorAll('.nav-mark [data-printed]').length === 1 && !!document.querySelector('.nav-mark [data-petal=works][data-printed]')"));
  const workOffset = await evaluate("document.querySelector('main.archive').scrollTop");
  const fileId = await evaluate("document.querySelector('.work').dataset.v9Work");
  await tapSelector(".work .photo");
  await waitFor("!!document.querySelector('.archive__project-detail')");
  check("the cover opens its own project route", await evaluate("location.hash.endsWith('/" + fileId + "')"));
  await sleep(300);
  await tapSelector(".archive__project-detail .archive__back");
  await waitFor("location.hash === '#index' && !document.querySelector('.archive__project-detail')");
  await sleep(300);
  check("project returns to the correct scroll position", Math.abs(await evaluate("document.querySelector('main.archive').scrollTop") - workOffset) < 4);

  await evaluate("history.forward()");
  await waitFor("!!document.querySelector('.archive__project-detail')");
  await sleep(330);
  await tapSelector(".archive__project-detail .archive__back");
  await waitFor("location.hash === '#index' && !document.querySelector('.archive__project-detail')");
  await sleep(250);
  check("reopening with Forward keeps the same Index bookmark", Math.abs(await evaluate("document.querySelector('main.archive').scrollTop") - workOffset) < 4);

  await tapSelector("#works .v9-section-action");
  await waitFor("!!document.querySelector('dialog[open] .project-index')");
  const lastEntry = "dialog[open] .project-index li:last-child button";
  const directoryTop = () => evaluate("document.querySelector('dialog[open] .v9-index-dialog__content').scrollTop");
  await evaluate("document.querySelector('" + lastEntry + "').scrollIntoView({block:'center',behavior:'instant'})");
  await sleep(240);
  const directoryOffset = await directoryTop();
  await tapSelector(lastEntry);
  await waitFor("!!document.querySelector('.archive__project-detail')");
  await sleep(330);
  await tapSelector(".archive__project-detail .archive__back");
  await waitFor("!!document.querySelector('dialog[open] .project-index')");
  await sleep(250);
  check("return restores the directory's row, scroll and focus", directoryOffset > 0 && Math.abs(await directoryTop() - directoryOffset) <= 2 && await evaluate("document.activeElement.matches('" + lastEntry + "')"));
  await tapSelector("dialog[open] .v9-index-dialog__close");
  await waitFor("!document.querySelector('dialog[open]')");

  await tapSelector(".desk-work-links button:last-child");
  await waitFor("!!document.querySelector('.quick-read-page__work-open')");
  await sleep(400);
  await evaluate("document.querySelector('.quick-read-page__work-open').scrollIntoView({block:'center',behavior:'instant'})");
  await tapSelector(".quick-read-page__work-turn:nth-of-type(2)");
  await waitFor("document.querySelector('.quick-read-page__work-open').dataset.projectEntry !== '" + fileId + "'");
  const poster = await evaluate("document.querySelector('.quick-read-page__work-open').dataset.projectEntry");
  const readerOffset = await evaluate("document.querySelector('.quick-read-page').scrollTop");
  await tapSelector(".quick-read-page__work-open");
  await waitFor("!!document.querySelector('.archive__project-detail')");
  await evaluate("history.back()");
  await waitFor("location.hash === '#index/quick/work' && !document.querySelector('.archive__project-detail') && document.activeElement.matches('.quick-read-page__work-open')");
  check("Quick Read restores the selected poster and reader position",
    await evaluate("document.activeElement.dataset.projectEntry") === poster
    && Math.abs(await evaluate("document.querySelector('.quick-read-page').scrollTop") - readerOffset) < 3);
  await tapSelector(".quick-read-page__back");
  await waitFor("location.hash === '#index' && !document.querySelector('.quick-read-page')");
  check("Quick Read does not change the underlying Index position",
    Math.abs(await evaluate("document.querySelector('main.archive').scrollTop") - workOffset) < 3);

  await scrollTo(".clover-stage");
  const leaf = await evaluate(`(() => { const r=document.querySelectorAll('.petal-text')[3].getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()`);
  await touch(leaf.x, leaf.y); await sleep(800);
  check("leaf tap pins one preview", await evaluate(`document.querySelector('.hero-visual').classList.contains('is-pinned') && document.querySelector('[data-leaf="3"]').getAttribute('aria-pressed') === 'true'`));
  check("preview has one colored contour without a dark filter", await evaluate(`document.querySelectorAll('.preview-shape path').length===1 && document.querySelector('.preview-shape').getAttribute('preserveAspectRatio')==='none' && getComputedStyle(document.querySelector('.preview-shape path')).filter==='none'`));
  check("particle canvas has a transparent boundary outside the card", await evaluate(`(() => { const lab=document.querySelector('#lab').getBoundingClientRect(), canvas=document.querySelector('#wind-light'), bounds=canvas.getBoundingClientRect(), ctx=canvas.getContext('2d'); if(!ctx || bounds.left>lab.left-31 || bounds.right<lab.right+31) return false; const left=ctx.getImageData(0,0,1,canvas.height).data, right=ctx.getImageData(canvas.width-1,0,1,canvas.height).data; for(let i=3;i<left.length;i+=4) if(left[i] || right[i]) return false; return true; })()`));
  await tapSelector(".preview-explore"); await sleep(800);
  check("preview reaches its Index section", await evaluate(`Math.abs(document.querySelector('#education').getBoundingClientRect().top - document.querySelector('.nav').getBoundingClientRect().bottom)<24`));

  await scrollTo("#works");
  const before = await evaluate(`document.querySelector('#track').scrollLeft`);
  const railPoint = await evaluate(`(() => { const r=document.querySelector('#track').getBoundingClientRect(); return {x:r.left+r.width*.7,y:r.top+r.height*.4}; })()`);
  await touch(railPoint.x, railPoint.y, -170, 0); await sleep(850);
  check("a short horizontal swipe advances without opening a dialog", await evaluate(`document.querySelector('#track').scrollLeft !== ${before} && !document.querySelector('dialog[open]')`));
  check("mobile project summaries are not clipped", await evaluate(`[...document.querySelectorAll('.work:not([inert]) .work-copy p')].every(p => p.scrollHeight<=p.clientHeight+1)`));
  const lensButton = await evaluate(`(() => { const cards=[...document.querySelectorAll('.work:not([inert])')]; const card=cards.reduce((a,b)=>Math.abs(a.getBoundingClientRect().left+a.getBoundingClientRect().width/2-innerWidth/2)<Math.abs(b.getBoundingClientRect().left+b.getBoundingClientRect().width/2-innerWidth/2)?a:b); const r=card.querySelector('.work-lens-toggle').getBoundingClientRect(); return {x:r.left+r.width/2,y:r.top+r.height/2}; })()`);
  await touch(lensButton.x, lensButton.y); await sleep(200);
  check("touch lens becomes visible with the selected artwork", await evaluate(`(() => { const p=document.querySelector('.photo[data-lens-open]'), l=p?.querySelector('.lens'); return Boolean(l && getComputedStyle(l).display!=='none' && getComputedStyle(l).backgroundImage!=='none'); })()`));
  const lensPoint = await center(".photo[data-lens-open]"); await touch(lensPoint.x, lensPoint.y, 30, 20); await sleep(150);
  check("moving the lens does not open a project", await evaluate(`!document.querySelector('dialog[open]') && location.hash==='#index'`));
  await touch(lensButton.x, lensButton.y); await sleep(200);

  await tapSelector(".print-pager button:first-child"); await sleep(700);
  await tapSelector(".print-pager button:last-child"); await sleep(850);
  check("the reel can move directly from the first print to the last", await evaluate("document.querySelector('.print-pager button:last-child').ariaCurrent === 'true' && Math.abs(document.querySelector('#track').getBoundingClientRect().left - document.querySelector('#track .work:last-child').getBoundingClientRect().left) < 2"));

  await scrollTo("#experience");
  const badge = ".fh-lanyard-index .fh-lanyard__open";
  const start = await center(badge);
  await touch(start.x, start.y, 53, 17); await sleep(550);
  check("tugging the badge does not open the reader", await evaluate("location.hash === '#index'"));
  await tapSelector(".fh-lanyard__turn"); await sleep(700);
  check("the badge turns over in place", await evaluate("document.querySelector('.fh-lanyard__pivot').dataset.back === 'true'"));
  const badgeOffset = await evaluate("document.querySelector('main.archive').scrollTop");
  await tapSelector(badge);
  await waitFor("!!document.querySelector('.fh-lanyard-reader')");
  await sleep(400);
  check("the internship badge opens the workbench", await evaluate("document.querySelector('.bioaz-projects__note')?.dataset.case === 'workbench'"));
  await tapSelector('.bioaz-projects__tabs [data-case="report"]');
  check("changing the project keeps the same BioAZ reader", await evaluate("document.querySelector('.bioaz-projects__note')?.dataset.case === 'report' && location.hash === '#index/quick/experience'"));
  await tapSelector(".quick-read-page__back");
  await waitFor("location.hash === '#index' && !document.querySelector('.quick-read-page')");
  // A native fragment scroll used to start *after* the dialog had closed.
  await sleep(900);
  check("badge return keeps the same place and focus", Math.abs(await evaluate("document.querySelector('main.archive').scrollTop") - badgeOffset) < 3 && await evaluate("document.activeElement.matches('.fh-lanyard__open')"));
  for (const [note, project] of [[".fh-bioaz-project", "dmpk"], [".fh-bioaz-review", "report"]]) {
    await tapSelector(note);
    await waitFor("!!document.querySelector('.bioaz-projects__note')");
    check("the paper opens its matching project and link: " + project, await evaluate(`document.querySelector('.bioaz-projects__note').dataset.case === '${project}' && !!document.querySelector('.bioaz-projects__links a[href]')`));
    await sleep(420);
    await tapSelector(".quick-read-page__back");
    await waitFor("location.hash === '#index' && !document.querySelector('.quick-read-page')");
    await sleep(480);
    check("return to the same paper: " + project, await evaluate(`document.activeElement.matches('${note}')`));
  }

  await scrollTo("#journal");
  const scrollBefore = await evaluate(`document.querySelector('main.archive').scrollTop`);
  const allNotes = await evaluate("document.querySelectorAll('.journal-grid .note').length");
  for (const kind of ["essay", "fiction", "film", "all"]) {
    await tapSelector(`.journal-kinds button[data-genre='${kind}']`);
    await waitFor(`document.querySelector('.journal-kinds [aria-pressed=true]').dataset.genre === '${kind}'`);
    check(`journal filter: ${kind}`, await evaluate(`(() => {
      const rail = document.querySelector('.journal-grid');
      const notes = [...rail.querySelectorAll('.note')];
      return rail.scrollLeft <= 1 && notes.length > 0 && ('${kind}' === 'all'
        ? notes.length === ${allNotes}
        : notes.every(note => note.dataset.genre === '${kind}'));
    })()`));
  }
  await tapSelector(".journal-paging button:last-child");
  await waitFor("document.querySelector('.journal-grid').scrollLeft > 100");
  await waitFor(`(() => {
    const target = document.querySelector('.note:nth-child(2)').getBoundingClientRect();
    const rail = document.querySelector('.journal-grid').getBoundingClientRect();
    return target.right <= rail.right && target.left >= rail.left;
  })()`);
  await tapSelector(".note:nth-child(2)"); await sleep(1100);
  check("first paper tap unfolds and centers the selected note", await evaluate(`(() => { const n=document.querySelector('.note.unfolded'), r=document.querySelector('.journal-grid').getBoundingClientRect(); if(!n)return false; const b=n.getBoundingClientRect(); return location.hash==='#index' && b.left>=r.left-1 && b.right<=r.right+1; })()`));
  check("a single title and excerpt share the unfolding sheet", await evaluate(`(() => {
    const print = document.querySelector('.note.unfolded .note-letter .note-print');
    return print?.querySelectorAll('strong').length === 1 && !!print.querySelector('.note-edition')
      && !!print.querySelector('.note-line')?.textContent && print.querySelector('.note-line').getBoundingClientRect().bottom
        <= print.querySelector('.note-turn').getBoundingClientRect().top + 1;
  })()`));
  await tapSelector(".note.unfolded"); await waitFor("Boolean(document.querySelector('.journal-reader__back'))");
  check("second paper tap opens the reader", await evaluate(`location.hash.startsWith('#index/journal/')`));
  await evaluate(`document.querySelector('.journal-reader__back').click()`); await sleep(500);
  check("reader return restores the Index position", await evaluate(`Math.abs(document.querySelector('main.archive').scrollTop-${scrollBefore})<=16`));

  await evaluate(`document.querySelector('main.archive').scrollTo({top:0,behavior:'instant'})`); await sleep(500);
  check("sticker pocket remains reachable at the top", await evaluate(`document.querySelector('.v9-sticker-pocket').dataset.position !== 'hidden'`));
  await tapSelector(".v9-sticker-pocket__toggle"); await sleep(300);
  check("sticker pocket opens", await evaluate(`document.querySelector('.v9-sticker-pocket__toggle').getAttribute('aria-expanded')==='true'`));
  const beforeDismiss = await evaluate(`document.querySelector('main.archive').scrollTop`);
  await tapSelector(".nav-links a:nth-child(2)"); await sleep(600);
  check("dismissing the sticker wall does not activate the control underneath", await evaluate(`document.querySelector('.v9-sticker-pocket__toggle').getAttribute('aria-expanded')==='false' && Math.abs(document.querySelector('main.archive').scrollTop-${beforeDismiss})<=1`));
  await tapSelector(".nav-links a:nth-child(2)"); await sleep(800);
  check("the background control works on a deliberate second tap", await evaluate(`Math.abs(document.querySelector('#journal').getBoundingClientRect().top - document.querySelector('.nav').getBoundingClientRect().bottom)<24`));
  await scrollTo("#manifesto");
  const readable = `(() => {
    const notes = [...document.querySelectorAll("#manifesto article")];
    const copy = [...document.querySelectorAll("#about .intro p, #manifesto article p, #closing p")];
    const guide = document.querySelector(".note-guide").getBoundingClientRect();
    const steps = document.querySelector(".reading-steps").getBoundingClientRect();
    return notes.length === 7 && notes.every(n => {
      const r = n.getBoundingClientRect();
      return n.querySelectorAll("p").length >= 2 && r.top >= guide.bottom && r.bottom <= steps.top;
    }) && document.querySelectorAll("#about .intro p").length === 5
      && copy.every(p => p.clientHeight > 0 && p.scrollHeight <= p.clientHeight + 1
        && p.getBoundingClientRect().left >= 0 && p.getBoundingClientRect().right <= innerWidth + 1);
  })()`;
  check("all seven notes fit between the guides", await evaluate(readable));
  const print = await evaluate(`(async () => {
    const root = document.querySelector("main.archive");
    const section = document.querySelector("#manifesto");
    const sheet = section.querySelector(".manifest-sticky");
    const field = sheet.querySelector(".reflection-print");
    const pin = document.querySelector(".nav").getBoundingClientRect().bottom;
    const bounds = section.getBoundingClientRect();
    const top = root.scrollTop + bounds.top - pin;
    const stride = (bounds.height - sheet.offsetHeight) / Number(getComputedStyle(section).getPropertyValue("--slots"));
    const ctx = field.getContext("2d");
    const sample = async slot => {
      root.scrollTo({ top: top + stride * slot, behavior: "instant" });
      await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(done))));
      return ctx.getImageData(0, 0, field.width, field.height).data;
    };
    const first = await sample(.15);
    const stage = field.getBoundingClientRect();
    const title = sheet.querySelector(".note-copy[data-current] h2");
    const y = title.getBoundingClientRect().top;
    const second = await sample(1.39);
    const pinned = Math.abs(stage.top - pin) < 2 && Math.abs(stage.top - field.getBoundingClientRect().top) < 2;
    const passages = () => [...sheet.querySelectorAll(".reflection-passage")].filter(el => Number(getComputedStyle(el).opacity) > 0);
    const advanced = sheet.dataset.shot === "0" && sheet.dataset.paragraph === "1" && passages().length === 1
      && Math.abs(title.getBoundingClientRect().top - y) < 2;
    const reverse = await sample(.15);
    let changed = 0, mismatch = 0;
    for (let p = 3; p < second.length; p += 4) {
      if (Math.abs(first[p] - second[p]) > 50) changed++;
      if (Math.abs(first[p] - reverse[p]) > 50) mismatch++;
    }
    return {
      full: stage.width >= innerWidth - 2 && Math.abs(stage.bottom - innerHeight) < 2,
      pinned, changed, mismatch, stride, advanced, rewound: sheet.dataset.paragraph === "0" && passages().length === 1
    };
  })()`);
  check("the phone print fills the reading area and stays pinned", print.full && print.pinned);
  check("only the paragraph changes, leaving its title in place", print.advanced && print.rewound);
  check("ASCII changes within one chapter and rewinds with the scroll", print.changed > 250 && print.mismatch < print.changed * .02);
  const inkCenter = await center(".reflection-print");
  const beforeSwipe = await evaluate("document.querySelector('main.archive').scrollTop");
  await touch(inkCenter.x, inkCenter.y - 140, 0, -112);
  await sleep(580);
  check("a swipe starting on the ink scrolls the notes", await evaluate(`document.querySelector('main.archive').scrollTop > ${beforeSwipe} + 40`));
  const advanceTwo = () => evaluate(`document.querySelector("main.archive").scrollBy({ top: ${2 * print.stride}, behavior: "instant" })`);
  await tapSelector(".cine-dot:nth-child(3)");
  await waitFor("document.querySelector('.manifest-sticky').dataset.shot === '2'");
  await sleep(750);
  await advanceTwo();
  // Learning's opening has two paragraphs in English and one in Chinese.
  const learning = `(() => {
    const sheet = document.querySelector(".manifest-sticky");
    return sheet.dataset.shot === "2" && sheet.dataset.paragraph === (document.documentElement.lang.startsWith("zh") ? "1" : "2");
  })()`;
  await waitFor(learning);
  for (let i = 0; i < 2; i++) {
    const before = await evaluate("document.documentElement.lang");
    await tapSelector(".nav .language-switch__toggle");
    await waitFor(`document.documentElement.lang !== "${before}" && !document.querySelector('.v9-language-wipe')`);
    check("changing language keeps the same passage in view", await evaluate(learning));
    check("translated notes fit between the guides", await evaluate(readable));
  }
  await tapSelector(".cine-dot:nth-child(7)");
  await waitFor("document.querySelector('.manifest-sticky').dataset.shot === '6'");
  check("the final story step is reachable beside the sticker pocket", await evaluate("document.querySelector('.cine-dot:last-child').getAttribute('aria-current') === 'step'"));
  check("the journal link waits for the final paragraph", await evaluate("document.querySelector('.cine-journal').tabIndex === -1"));
  await advanceTwo();
  await waitFor("document.querySelector('.cine-journal').tabIndex === 0");
  await sleep(400);
  await tapSelector(".cine-skip"); await sleep(1100);
  check("footer return has a 44px touch target and is unobstructed", await evaluate(`(() => {const b=document.querySelector('.footer-back-top'),r=b.getBoundingClientRect(); return r.width>=44 && r.height>=44 && document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)?.closest('button')===b;})()`));
  await waitFor("document.querySelectorAll('.v9-sticker-pocket__item').length === 14");
  check("scrolling to the footer collects the full sticker set", await evaluate("!document.querySelector('.v9-sticker-pocket__items .unprinted')"));
  await tapSelector(".footer-back-top"); await sleep(1500);
  check("footer return reaches the Index top", await evaluate(`document.querySelector('main.archive').scrollTop<=1`));
  check("returning to the top clears the chapter ink", await evaluate("!document.querySelector('.nav-mark [data-printed], .nav-links [aria-current]')"));
  check("no uncaught page exceptions", exceptions.length === 0);
} finally {
  await send("Emulation.setTouchEmulationEnabled", { enabled: false }).catch(() => {});
  await send("Emulation.clearDeviceMetricsOverride").catch(() => {});
  socket.close();
}
