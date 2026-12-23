import { ProjectLink } from "../ui/ProjectLink";
import { openProjectPreview } from "../interaction/projectPreview";
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { ArchiveEntry } from "../data/library";
import { projects, siteCount, repositoryCount, type FileView } from "../data/macSites";
import { GITHUB_USER } from "../data/links";
import { openMacFile } from "../interaction/macFile";
import { backWithinSite } from "../interaction/siteHistory";
import { useCompactRoom } from "../interaction/useCompactRoom";
import { projectText, type Language } from "../i18n";
import { DESK_FACE } from "../brand/deskFace";
import "./LaptopDesktop.css";

export const SCREEN_WIDTH = 548;
export const SCREEN_HEIGHT = 352;
const DESKTOP_VIEWPORT = 1024;
const NOTE_KEY = "four-hearts-desktop-note";
const SKIN_KEY = "four-hearts-desktop-skin";
const ICON_POSITION_KEY = "four-hearts-desktop-icon-positions";

type WebsiteProject = { entry: ArchiveEntry; website: string };

function WebMark() {
  return (
    <svg viewBox="0 0 15 15" className="laptop-os__web-mark" aria-hidden="true" shapeRendering="crispEdges">
      <path fill="currentColor" d="M5 1h5v1h2v1h1v2h1v5h-1v2h-1v1h-2v1H5v-1H3v-1H2v-2H1V5h1V3h1V2h2Z" />
      <path fill="var(--os-paper)" d="M4 3h2v1H5v1H3V4h1Zm5 0h2v1h1v1h-2V4H9ZM7 2h1v1h1v2H6V3h1ZM2 6h2v3H2Zm3 0h5v3H5Zm6 0h2v3h-2ZM3 10h2v1h1v1H4v-1H3Zm3 0h3v2H8v1H7v-1H6Zm4 0h2v1h-1v1H9v-1h1Z" />
    </svg>
  );
}

// Preserve the first twelve positions. The two newer columns fill from the top.
const defaultIconPosition = (index: number): IconPosition => ({
  x: index < 16 ? 12 + (index < 12 ? index % 3 : 3) * 94 : 376,
  y: 4 + (index < 12 ? Math.floor(index / 3) : index % 4) * 68,
});

type Skin = "win98" | "system7" | "aqua";
type AppKind = "browser" | "finder" | "notes" | "settings" | "about";
type WindowTab = "web" | "info";
type WindowState = {
  id: string;
  app: AppKind;
  projectId?: string;
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  minimized: boolean;
  maximized: boolean;
  tab: WindowTab;
  revision: number;
};
type Gesture = {
  pointerId: number;
  id: string;
  mode: "move" | "resize";
  x: number;
  y: number;
  left: number;
  top: number;
  width: number;
  height: number;
};
type IconPosition = { x: number; y: number };
type IconGesture = { id: string; pointerId: number; x: number; y: number; left: number; top: number; moved: boolean };

const appGlyphs: Record<AppKind, string> = {
  browser: "▣",
  finder: "▤",
  notes: "✎",
  settings: "⚙",
  about: "✿",
};

function HappyMacMark() {
  return (
    <svg className="laptop-os__happy-mac" viewBox="0 0 16 14" aria-hidden="true" shapeRendering="crispEdges">
      {DESK_FACE.flatMap((row, y) => Array.from(row).flatMap((mark, x) => (
        mark === "#" ? [<rect key={x + "-" + y} x={x} y={y} width="1" height="1" />] : []
      )))}
    </svg>
  );
}

function readStored(key: string, fallback: string) {
  try { return window.localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

function readIconPositions(): Record<string, IconPosition> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(ICON_POSITION_KEY) ?? "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const saved: Record<string, IconPosition> = Object.fromEntries(Object.entries(parsed).flatMap(([id, value]) => {
      if (!value || typeof value !== "object") return [];
      const { x, y } = value as Partial<IconPosition>;
      return Number.isFinite(x) && Number.isFinite(y) ? [[id, { x: x!, y: y! }]] : [];
    }));
    if (Object.keys(saved).length === 0) return saved;
    const slots = projects.map((_, index) => defaultIconPosition(index));
    const occupied = Object.values(saved);
    const vacant = (p: IconPosition) => !occupied.some(q => Math.abs(q.x - p.x) < 65 && Math.abs(q.y - p.y) < 45);
    projects.forEach(({ entry }, index) => {
      if (saved[entry.id]) return;
      const position = vacant(slots[index]) ? slots[index] : slots.find(vacant) ?? slots[index];
      occupied.push(position);
      if (position !== slots[index]) saved[entry.id] = position;
    });
    return saved;
  } catch { return {}; }
}

/**
 * Keep a real desktop-sized viewport inside the little physical laptop.
 * The visitor can switch to the native responsive viewport at any time.
 */
function WebsiteFrame({ project, mode, revision, language }: {
  project: WebsiteProject;
  mode: "desktop" | "fluid";
  revision: number;
  language: Language;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 480, height: 190 });
  const [loading, setLoading] = useState(true);

  useLayoutEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const update = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => { setLoading(true); }, [project.website, revision, mode]);

  const scale = Math.max(size.width / DESKTOP_VIEWPORT, .1);
  const virtualHeight = Math.max(size.height / scale, 720);
  const frameStyle: CSSProperties = mode === "desktop"
    ? {
      width: DESKTOP_VIEWPORT,
      // A short laptop pane must not make source sites lay out as a
      // 1024 × 350 desktop; many full-page compositions use viewport height.
      // Keep a normal desktop height and let the physical screen crop/scroll.
      height: virtualHeight,
      transform: `scale(${scale})`,
      transformOrigin: "top left",
    }
    : { width: "100%", height: "100%" };

  return (
    <div className="laptop-os__web-viewport" ref={containerRef}>
      {loading && <div className="laptop-os__loading" role="status">{language === "zh" ? "正在连接作品…" : "Connecting to project…"}</div>}
      <div
        className="laptop-os__iframe-canvas"
        style={mode === "desktop" ? { width: size.width, height: virtualHeight * scale } : undefined}
      >
        <iframe
          key={`${project.entry.id}-${revision}-${mode}`}
          title={projectText(project.entry, language).title}
          src={project.website}
          loading="eager"
          referrerPolicy="no-referrer"
          sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
          style={frameStyle}
          onLoad={() => setLoading(false)}
        />
      </div>
    </div>
  );
}

export function LaptopDesktop({ language }: { language: Language }) {
  const zh = language === "zh";
  const compact = useCompactRoom();
  const [skin, setSkin] = useState<Skin>(() => {
    const stored = readStored(SKIN_KEY, "win98");
    return stored === "system7" || stored === "aqua" ? stored : "win98";
  });
  const [note, setNote] = useState(() => readStored(NOTE_KEY, ""));
  const [windows, setWindows] = useState<WindowState[]>(() => history.state?.macWindows ?? []);
  const [startOpen, setStartOpen] = useState(false);
  const [view, setView] = useState<FileView>("all");
  const [finderQuery, setFinderQuery] = useState("");
  const [webMode, setWebMode] = useState<"desktop" | "fluid">("desktop");
  const [clock, setClock] = useState(() => new Date());
  const [iconPositions, setIconPositions] = useState<Record<string, IconPosition>>(readIconPositions);
  const [draggingIcon, setDraggingIcon] = useState<string | null>(null);
  const [windowGesture, setWindowGesture] = useState<{ id: string; mode: Gesture["mode"] } | null>(null);
  const [easterEgg, setEasterEgg] = useState("");
  const highestZ = useRef(Math.max(5, ...windows.map(item => item.z)));
  const openers = useRef(new Map<string, HTMLElement>());
  const projectBack = useRef<HTMLButtonElement>(null);
  const closing = useRef<string | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const iconGesture = useRef<IconGesture | null>(null);
  const suppressIconClick = useRef(false);
  const logoClicks = useRef<number[]>([]);
  const easterTimer = useRef<number | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  useEffect(() => { try { window.localStorage.setItem(SKIN_KEY, skin); } catch { /* optional preference */ } }, [skin]);
  useEffect(() => { try { window.localStorage.setItem(NOTE_KEY, note); } catch { /* ephemeral note */ } }, [note]);
  useEffect(() => { try { window.localStorage.setItem(ICON_POSITION_KEY, JSON.stringify(iconPositions)); } catch { /* optional preference */ } }, [iconPositions]);

  const active = useMemo(() => [...windows].filter((item) => !item.minimized).sort((a, b) => b.z - a.z)[0], [windows]);
  const sorted = useMemo(() => [...windows].sort((a, b) => a.z - b.z), [windows]);
  const selectedProject = (id?: string) => projects.find((item) => item.entry.id === id);

  useLayoutEffect(() => {
    if (active?.app === "browser") projectBack.current?.focus({ preventScroll: true });
  }, [active?.id, active?.app]);

  // New windows add one step. Dragging, changing tabs and raising a window
  // stay in that step. A nested reader returning to this depth leaves the
  // running desktop (and any search or scroll position) completely alone.
  const restoreWindows = useEffectEvent(() => {
    if (!history.state?.mac) return;
    const saved: WindowState[] = history.state.macWindows ?? [];
    if (saved.length === windows.length) return;
    setStartOpen(false);
    const id = closing.current ?? active?.id ?? windows.at(-1)?.id;
    closing.current = null;
    if (id && saved.length === windows.length - 1) {
      // The visitor may have brought an older window to the front.
      const remaining = windows.filter(item => item.id !== id);
      history.replaceState({ ...history.state, macWindows: remaining }, "");
      setWindows(remaining);
      openers.current.get(id)?.focus({ preventScroll: true });
    } else {
      highestZ.current = Math.max(highestZ.current, ...saved.map(item => item.z));
      setWindows(saved);
    }
  });
  useLayoutEffect(() => {
    const restore = () => restoreWindows();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  const updateWindow = (id: string, patch: Partial<WindowState>) => {
    setWindows((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  };

  const raiseWindow = (id: string) => {
    const z = ++highestZ.current;
    updateWindow(id, { z, minimized: false });
    setStartOpen(false);
  };

  function windowTitle(item: WindowState) {
    switch (item.app) {
      case "finder": return zh ? "作品" : "Projects";
      case "notes": return zh ? "工作室便签" : "Studio Notes";
      case "settings": return zh ? "控制面板" : "Control Panel";
      case "about": return zh ? "关于 FOUR HEARTS" : "About FOUR HEARTS";
      case "browser": {
        const project = selectedProject(item.projectId);
        return project ? projectText(project.entry, language).title : "Web";
      }
    }
  }

  const hasReader = (entry: ArchiveEntry) => !!entry.screening || ["qiaopi", "psychologist-cafe", "street-stall", "yugo", "motion-studies", "zhenru-temple", "bioaz-agent-workbench", "knock-knock"].includes(entry.id);
  const openApp = (app: AppKind, projectId?: string, fileView: FileView = "all") => {
    if (app === "finder") { setFinderQuery(""); setView(fileView); }
    const project = selectedProject(projectId);
    const id = app === "browser" && project ? `browser-${projectId}` : app;
    if (app === "browser" && !project) return;
    if (app === "browser" && project && (hasReader(project.entry) || compact)) {
      setStartOpen(false);
      if (compact && project.website && !hasReader(project.entry) && openProjectPreview(project.website)) return;
      openMacFile(project.entry);
      return;
    }
    if (windows.some(item => item.id === id)) return raiseWindow(id);
    const opener = document.activeElement;
    if (opener instanceof HTMLElement) openers.current.set(id, opener);
    const offset = windows.length % 3;
    const next: WindowState[] = [...windows, {
      id, app, projectId,
      x: 35 + offset * 16,
      y: 42 + offset * 10,
      width: app === "browser" ? 476 : app === "settings" ? 400 : 450,
      height: app === "browser" ? 251 : 230,
      z: ++highestZ.current, minimized: false,
      maximized: app === "browser",
      tab: project?.website ? "web" : "info", revision: 0,
    }];
    history.pushState({ ...history.state, macWindows: next }, "");
    setWindows(next);
    setStartOpen(false);
  };

  const showEasterEgg = (message: string) => {
    setEasterEgg(message);
    if (easterTimer.current !== null) window.clearTimeout(easterTimer.current);
    easterTimer.current = window.setTimeout(() => setEasterEgg(""), 2800);
  };
  const handleBrandClick = () => {
    setStartOpen((open) => !open);
    const now = Date.now();
    logoClicks.current = [...logoClicks.current.filter((time) => now - time < 1400), now];
    if (logoClicks.current.length >= 4) {
      logoClicks.current = [];
      showEasterEgg(zh ? "Hello，从这台小小的 Macintosh 发来问候。" : "Hello from this little Macintosh.");
    }
  };
  const beginIconDrag = (event: PointerEvent<HTMLButtonElement>, id: string, index: number) => {
    if (event.button !== 0) return;
    const position = iconPositions[id] ?? defaultIconPosition(index);
    iconGesture.current = { id, pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: position.x, top: position.y, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
    event.stopPropagation();
  };
  const moveIconDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const current = iconGesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (Math.hypot(dx, dy) > 4) {
      current.moved = true;
      setDraggingIcon(current.id);
      setIconPositions((items) => ({
        ...items,
        [current.id]: {
          x: Math.max(3, Math.min(SCREEN_WIDTH - 95, current.left + dx)),
          y: Math.max(2, Math.min(SCREEN_HEIGHT - 131, current.top + dy)),
        },
      }));
    }
    event.stopPropagation();
  };
  const endIconDrag = (event: PointerEvent<HTMLButtonElement>) => {
    const current = iconGesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    if (current.moved) {
      suppressIconClick.current = true;
      window.setTimeout(() => { suppressIconClick.current = false; }, 300);
    }
    iconGesture.current = null;
    setDraggingIcon(null);
    try { event.currentTarget.releasePointerCapture(event.pointerId); } catch { /* capture already released */ }
    event.stopPropagation();
  };

  const closeWindow = (id: string) => {
    closing.current = id;
    backWithinSite();
  };
  const beginGesture = (event: PointerEvent<HTMLDivElement>, item: WindowState, mode: Gesture["mode"]) => {
    if (event.button !== 0 || (event.target as HTMLElement).closest("button") || item.maximized) return;
    raiseWindow(item.id);
    gesture.current = {
      id: item.id, mode, pointerId: event.pointerId,
      x: event.clientX, y: event.clientY,
      left: item.x, top: item.y, width: item.width, height: item.height,
    };
    setWindowGesture({ id: item.id, mode });
    event.currentTarget.setPointerCapture(event.pointerId);
    event.stopPropagation();
  };
  const moveGesture = (event: PointerEvent<HTMLDivElement>) => {
    const current = gesture.current;
    if (!current || current.pointerId !== event.pointerId) return;
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    if (current.mode === "move") {
      updateWindow(current.id, {
        x: Math.max(0, Math.min(SCREEN_WIDTH - 110, current.left + dx)),
        y: Math.max(25, Math.min(SCREEN_HEIGHT - 65, current.top + dy)),
      });
    } else {
      updateWindow(current.id, {
        width: Math.max(275, Math.min(SCREEN_WIDTH - current.left - 4, current.width + dx)),
        height: Math.max(152, Math.min(SCREEN_HEIGHT - current.top - 28, current.height + dy)),
      });
    }
    event.stopPropagation();
  };
  const endGesture = (event: PointerEvent<HTMLDivElement>) => {
    if (gesture.current?.pointerId !== event.pointerId) return;
    gesture.current = null;
    setWindowGesture(null);
    try { event.currentTarget.releasePointerCapture(event.pointerId); } catch { /* capture already lost */ }
    event.stopPropagation();
  };

  const fileAction = (entry: ArchiveEntry, website?: string) => {
    if (hasReader(entry)) return zh ? "打开作品" : "Open project";
    return website ? (zh ? "在线预览" : "Live preview") : (zh ? "项目档案" : "Project file");
  };
  const finderRows = projects.flatMap(({ entry, sites, code, website }) => {
    const text = projectText(entry, language);
    const rows = view !== "all"
      ? (view === "code" ? code : sites).map(({ url, index }, order) => ({
        title: order ? text.title + " · " + text.links[index] : text.title, url, caption: view === "code" ? new URL(url).pathname.split("/").at(-1)! : new URL(url, location.href).hostname,
      }))
      : [{ title: text.title, url: null, caption: fileAction(entry, website) }];
    return rows.filter(({ title, caption }) => [title, caption, text.summary, ...text.tags]
      .join(" ").toLowerCase().includes(finderQuery.trim().toLowerCase()))
      .map(row => ({ ...row, entry }));
  });


  return (
    <div
      className="laptop-os"
      style={{ width: SCREEN_WIDTH, height: SCREEN_HEIGHT }}
      data-skin={skin}
      role="application"
      aria-label={zh ? "3D Macintosh 中的 FOUR HEARTS 桌面" : "FOUR HEARTS desktop inside the 3D Macintosh"}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        if (startOpen) { setStartOpen(false); event.stopPropagation(); }
        else if (active) { closeWindow(active.id); event.stopPropagation(); }
      }}
    >
      <div className="laptop-os__wallpaper" aria-hidden="true">
        <HappyMacMark />
      </div>
      <button
        type="button"
        className="laptop-os__live-link"
        onClick={() => openApp("finder", undefined, "sites")}
        title={zh ? "带地球标记的作品可以在线体验" : "Projects with a globe have live previews"}
      >
        <span><WebMark />{siteCount}</span>
        {zh ? "在线预览" : "Live sites"}
      </button>
      <header className="laptop-os__menubar">
        <button type="button" className="laptop-os__brand" onClick={handleBrandClick} aria-expanded={startOpen} title={zh ? "快速点四下，听听机器的问候" : "Tap four times for a little hello"}>✿ <strong>FOUR HEARTS</strong></button>
        <button type="button" onClick={() => openApp("finder")}>{zh ? "文件" : "File"}</button>
        <button type="button" onClick={() => openApp("finder", undefined, "code")}>{zh ? "源码" : "Code"}</button>
        <button type="button" onClick={() => openApp("settings")}>{zh ? "视图" : "View"}</button>
        <button type="button" onClick={() => openApp("about")}>{zh ? "帮助" : "Help"}</button>
        <time dateTime={clock.toISOString()}>{clock.toLocaleTimeString(language === "zh" ? "zh-CN" : "en-US", { hour: "2-digit", minute: "2-digit", hour12: false })}</time>
      </header>

      <div className="laptop-os__shortcuts">
        {projects.map(({ entry, website }, index) => {
          const title = projectText(entry, language).title;
          const action = fileAction(entry, website);
          const position = iconPositions[entry.id] ?? defaultIconPosition(index);
          return <button
            key={entry.id}
            type="button"
            className="laptop-os__shortcut"
            data-dragging={draggingIcon === entry.id || undefined}
            style={{ left: position.x, top: position.y }}
            onPointerDown={(event) => beginIconDrag(event, entry.id, index)}
            onPointerMove={moveIconDrag}
            onPointerUp={endIconDrag}
            onPointerCancel={endIconDrag}
            onClick={(event) => {
              if (suppressIconClick.current) { suppressIconClick.current = false; event.preventDefault(); return; }
              event.currentTarget.focus({ preventScroll: true });
              openApp("browser", entry.id);
            }}
            aria-label={title + " · " + action}
            title={title + " · " + action + (zh ? " · 拖动图标可换位置" : " · Drag to move")}
          >
            {website && <WebMark />}
            <img className="laptop-os__project-icon" src={entry.desktopIcon} alt="" aria-hidden="true" draggable={false} />
            <span>{title}</span>
          </button>;
        })}
      </div>
      <div className="laptop-os__utilities">
        {(["finder", "notes", "settings"] as const).map((app) => (
          <button key={app} type="button" className="laptop-os__utility" onClick={() => openApp(app)}>
            <span aria-hidden="true">{appGlyphs[app]}</span>
            <small>{app === "finder" ? (zh ? "项目" : "Projects") : app === "notes" ? (zh ? "便签" : "Notes") : (zh ? "设置" : "Settings")}</small>
          </button>
        ))}
      </div>
      {sorted.map((item) => {
        const project = selectedProject(item.projectId);
        return (
          <section
            key={item.id}
            className={["laptop-os__window", item.maximized && "laptop-os__window--max", item.minimized && "laptop-os__window--minimized", active?.id === item.id && "laptop-os__window--active", windowGesture?.id === item.id && `laptop-os__window--${windowGesture.mode}`].filter(Boolean).join(" ")}
            style={item.maximized ? { zIndex: item.z } : { zIndex: item.z, left: item.x, top: item.y, width: item.width, height: item.height }}
            aria-label={windowTitle(item)}
            aria-hidden={item.minimized}
            inert={item.minimized}
            onPointerDown={() => { if (active?.id !== item.id) raiseWindow(item.id); }}
          >
            <div className="laptop-os__titlebar" onPointerDown={(event) => beginGesture(event, item, "move")} onPointerMove={moveGesture} onPointerUp={endGesture} onPointerCancel={endGesture} onDoubleClick={(event) => { if (!(event.target as HTMLElement).closest("button")) updateWindow(item.id, { maximized: !item.maximized }); }}>
              {item.app === "browser" ? (
                <button type="button" ref={active?.id === item.id ? projectBack : undefined}
                  className="laptop-os__back" onClick={() => closeWindow(item.id)}>
                  ← {zh ? "返回" : "Back"}
                </button>
              ) : <span className="laptop-os__title-icon" aria-hidden="true">{appGlyphs[item.app]}</span>}
              <strong>{windowTitle(item)}</strong>
              <div className="laptop-os__window-actions">
                <button type="button" onClick={() => updateWindow(item.id, { minimized: true })} aria-label={zh ? "最小化" : "Minimize"} title={zh ? "最小化" : "Minimize"}>
                  <svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 8.5h8" /></svg>
                </button>
                <button type="button" onClick={() => updateWindow(item.id, { maximized: !item.maximized })} aria-label={zh ? "放大或还原窗口" : "Maximize or restore"} title={zh ? "放大或还原" : "Maximize or restore"}>
                  <svg viewBox="0 0 12 12" aria-hidden="true">
                    {item.maximized ? <><path d="M4.5 2.5h5v5" /><path d="M7.5 4.5v5h-5v-5z" /></> : <rect x="2.5" y="2.5" width="7" height="7" />}
                  </svg>
                </button>
                <button type="button" onClick={() => closeWindow(item.id)} aria-label={zh ? "关闭窗口" : "Close window"} title={zh ? "关闭" : "Close"}>
                  <svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 3 6 6m0-6-6 6" /></svg>
                </button>
              </div>
            </div>

            {item.app === "browser" && project && <>
              {project.website && (
                <nav className="laptop-os__browser-bar" aria-label={zh ? "浏览器工具栏" : "Browser toolbar"}>
                  <button type="button" className="laptop-os__browser-tab" aria-pressed={item.tab === "web"} onClick={() => updateWindow(item.id, { tab: "web" })}>{zh ? "预览" : "Live"}</button>
                  <button type="button" className="laptop-os__browser-tab" aria-pressed={item.tab === "info"} onClick={() => updateWindow(item.id, { tab: "info" })}>{zh ? "档案" : "Info"}</button>
                  <span className="laptop-os__address" title={project.website}>{new URL(project.website, location.href).hostname}</span>
                  <button type="button" title={zh ? "刷新" : "Reload"} aria-label={zh ? "刷新网页" : "Reload website"} onClick={() => updateWindow(item.id, { revision: item.revision + 1, tab: "web" })}>↻</button>
                  <button type="button" className="laptop-os__viewport-toggle" onClick={() => setWebMode((mode) => mode === "desktop" ? "fluid" : "desktop")} aria-label={zh ? "切换网页视口" : "Switch website viewport"} title={zh ? "切换桌面/自适应视口" : "Desktop / responsive viewport"}>{webMode === "desktop" ? "1024" : "AUTO"}</button>
                  <ProjectLink className="laptop-os__full-site" href={project.website} target="_blank" rel="noopener noreferrer">
                    {zh ? "放大" : "Expand"} ⤢
                  </ProjectLink>
                </nav>
              )}
              <div className="laptop-os__window-body">
                {item.tab === "web" && project.website
                  ? <WebsiteFrame project={{ entry: project.entry, website: project.website }} mode={webMode} revision={item.revision} language={language} />
                  : <div className="laptop-os__project-info">
                    {project.entry.cover && <img src={project.entry.cover} alt="" />}
                    <span className="laptop-os__eyebrow">{project.entry.year} / {project.entry.collection.toUpperCase()}</span>
                    <h3>{projectText(project.entry, language).title}</h3>
                    <p>{projectText(project.entry, language).summary}</p>
                    <div className="laptop-os__project-links">{project.entry.links.map((link, index) => <ProjectLink key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{projectText(project.entry, language).links[index]} ↗</ProjectLink>)}</div>
                  </div>}
              </div>
              <footer className="laptop-os__statusbar"><span>{project.website ? (webMode === "desktop" ? "DESKTOP 1024 PX" : "RESPONSIVE VIEW") : (zh ? "项目档案" : "PROJECT FILE")}</span><span>{zh ? "你仍在 Room 中" : "Still inside the Room"}</span></footer>
            </>}

            {item.app === "finder" && <div className="laptop-os__app-content laptop-os__finder">
              <div className="laptop-os__finder-sidebar">
                <strong>Olivia</strong>
                <button type="button" aria-pressed={view === "all"} onClick={() => setView("all")}>
                  {zh ? "全部作品" : "All files"} · {projects.length}
                </button>
                <button type="button" aria-pressed={view === "sites"} onClick={() => setView("sites")}>
                  <WebMark />{zh ? "网页" : "Sites"} · {siteCount}
                </button>
                <button type="button" aria-pressed={view === "code"} onClick={() => setView("code")}>
                  <span aria-hidden="true">&lt;/&gt;</span>{zh ? "源码" : "Code"} · {repositoryCount}
                </button>
                <small>{view === "code" ? (zh ? "在 GitHub 打开" : "Opens on GitHub") : view === "sites" ? (zh ? "站内全屏预览" : "Full-size preview") : (zh ? "在电脑里打开" : "Opens on this Mac")}</small>
              </div>
              <div className="laptop-os__finder-main">
                <label>
                  <span aria-hidden="true">⌕</span>
                  <input type="search" value={finderQuery} onChange={event => setFinderQuery(event.target.value)}
                    aria-label={zh ? "搜索项目" : "Find a project"}
                    placeholder={zh ? "搜索项目" : "Find a project"} />
                </label>
                <div className="laptop-os__finder-list" key={view}>
                  {finderRows.map(({ entry, title, url, caption }) => {
                    const row = <>
                      <img width="24" height="23" src={entry.desktopIcon} alt="" />
                      <span><strong>{title}</strong><small>{caption}</small></span>
                      <span aria-hidden="true">{url ? "↗" : "→"}</span>
                    </>;
                    return url
                      ? <ProjectLink key={url} href={url} target="_blank" rel="noopener noreferrer">{row}</ProjectLink>
                      : <button type="button" key={entry.id} onClick={event => {
                        event.currentTarget.focus({ preventScroll: true });
                        openApp("browser", entry.id);
                      }}>{row}</button>;
                  })}
                  {!finderRows.length && <p role="status">{zh ? "没有匹配的作品" : "No matches"}</p>}
                </div>
              </div>
            </div>}

            {item.app === "notes" && <div className="laptop-os__app-content laptop-os__notes"><div className="laptop-os__notes-heading">{zh ? "桌面便签" : "Desktop note"}<span>● {zh ? "保存在本机" : "Saved locally"}</span></div><textarea aria-label={zh ? "编辑桌面便签" : "Edit desktop note"} spellCheck={false} placeholder={zh ? "想起什么，就写在这儿。便签只保存在这个浏览器里。" : "Jot down a thought. This note stays in this browser."} value={note} onChange={(event) => setNote(event.target.value)} /><img className="laptop-os__notes-art" src="/visuals/quick-read/studio/studio-notes-collage.png" alt="" aria-hidden="true" decoding="async" /><span className="laptop-os__notes-foot">OLIVIA WONG · FOUR HEARTS</span></div>}

            {item.app === "settings" && <div className="laptop-os__app-content laptop-os__settings"><p>{zh ? "桌面外观" : "Desktop appearance"}</p><div className="laptop-os__skin-options">{(["win98", "system7", "aqua"] as const).map((option) => <button key={option} type="button" onClick={() => setSkin(option)} aria-pressed={skin === option}><span className={`laptop-os__skin-swatch laptop-os__skin-swatch--${option}`} /><strong>{option === "win98" ? "Windows 98" : option === "system7" ? "System 7" : "Aqua"}</strong></button>)}</div><p>{zh ? "网页显示" : "Web preview"}</p><div className="laptop-os__view-options"><button type="button" aria-pressed={webMode === "desktop"} onClick={() => setWebMode("desktop")}>{zh ? "桌面布局 · 1024" : "Desktop · 1024"}</button><button type="button" aria-pressed={webMode === "fluid"} onClick={() => setWebMode("fluid")}>{zh ? "自适应布局" : "Responsive"}</button></div></div>}

            {item.app === "about" && <div className="laptop-os__app-content laptop-os__about"><button type="button" className="laptop-os__about-mark" aria-label={zh ? "发现一个 Macintosh 小彩蛋" : "Find a Macintosh Easter egg"} onClick={() => showEasterEgg(zh ? "你也注意到这朵小花啦。" : "You spotted the little flower, too.")}>✿</button><div><span className="laptop-os__eyebrow">MACINTOSH DESK EDITION · 2026</span><h3>FOUR HEARTS OS</h3><p>{zh ? "我是王心蕊。桌上放着我的作品，旁边的便签留给你写。" : "I’m Olivia Wong. The projects on this desktop are mine. The notepad is yours."}</p><a href={`https://github.com/${GITHUB_USER}`} target="_blank" rel="noopener noreferrer">GitHub ↗</a></div></div>}

            {!item.maximized && <div className="laptop-os__resize-handle" role="separator" aria-label={zh ? "拖动调整窗口大小" : "Drag to resize window"} onPointerDown={(event) => beginGesture(event, item, "resize")} onPointerMove={moveGesture} onPointerUp={endGesture} onPointerCancel={endGesture} />}
          </section>
        );
      })}

      {startOpen && <div className="laptop-os__start-menu" role="menu" aria-label={zh ? "开始菜单" : "Start menu"}>
        <div className="laptop-os__start-heading">✿ FOUR HEARTS <span>OS</span></div>
        {(["finder", "notes", "settings", "about"] as const).map((app) => <button key={app} type="button" role="menuitem" onClick={() => openApp(app)}><span>{appGlyphs[app]}</span>{app === "finder" ? (zh ? "项目文件夹" : "Projects") : app === "notes" ? (zh ? "工作室便签" : "Studio Notes") : app === "settings" ? (zh ? "控制面板" : "Control Panel") : (zh ? "关于这台电脑" : "About this computer")}</button>)}
        <div className="laptop-os__menu-caption">{zh ? "桌上摊开的是我的作品。" : "My projects are here on the desktop."}</div>
      </div>}

      {easterEgg && <div className="laptop-os__easter-egg" role="status" aria-live="polite"><span aria-hidden="true">✿</span>{easterEgg}</div>}

      <footer className="laptop-os__taskbar">
        <button type="button" className="laptop-os__start" onClick={() => setStartOpen((open) => !open)} aria-expanded={startOpen}>✿ <span>{zh ? "开始" : "START"}</span></button>
        <div className="laptop-os__tasks">{windows.map((item) => <button key={item.id} type="button" className={active?.id === item.id ? "laptop-os__task laptop-os__task--active" : "laptop-os__task"} onClick={() => active?.id === item.id ? updateWindow(item.id, { minimized: true }) : raiseWindow(item.id)} title={windowTitle(item)}>{appGlyphs[item.app]} {windowTitle(item)}</button>)}</div>
        <span className="laptop-os__clock">✿ {clock.toLocaleTimeString(language === "zh" ? "zh-CN" : "en-US", { hour: "2-digit", minute: "2-digit", hour12: false })}</span>
      </footer>
    </div>
  );
}
