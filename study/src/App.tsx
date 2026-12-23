import { Component, lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { ThemeId } from "./data/library";
import { themes } from "./data/library";
import { isQuickReadPageId, type QuickReadPageId } from "./data/quickRead";
import { getJournalArticle } from "./data/journal";
import {
  focus,
  reportMusicUnavailable,
  setSpeakerPlaying,
  useStudy,
} from "./interaction/studyStore";
import { tactileFeedback } from "./interaction/tactile";
import { macDepth } from "./interaction/macHistory";
import { backWithinSite } from "./interaction/siteHistory";
import { Archive } from "./ui/Archive";
import { ProjectPreviewHost } from "./ui/ProjectLink";
import { captureIndexReturn, currentIndexReturn } from "./ui/useIndexReturn";
import { LanguageSwitch } from "./ui/LanguageSwitch";
import { RoomExitButton } from "./ui/RoomExitButton";
import { RoomNavigator } from "./ui/RoomNavigator";
import { RoomRevealSurface, type RoomFailure } from "./ui/RoomRevealTransition";
import { Surface } from "./ui/Surface";
import { ARCHIVE_ROOM_REVEAL_DURATION, useRoomReveal } from "./ui/useRoomReveal";
import type { RoomAssetProgress } from "./scene/RoomScene";
import { useLanguage } from "./i18n";
import "./PageTurn.css";

type View = "index" | "room";

interface IndexRoute {
  view: "index";
  theme: ThemeId;
  archive?: boolean;
  projectId?: string;
  focused?: boolean;
  quickReadId?: QuickReadPageId;
  journalId?: string;
}

type Route = IndexRoute | { view: "room" };

const isTheme = (value: string | undefined): value is ThemeId =>
  Boolean(value && themes.includes(value as ThemeId));

const routeFromHash = (): Route => {
  const hash = window.location.hash.replace(/^#/, "");
  if (hash === "room") return { view: "room" };

  const [, themeCandidate, projectId] = hash.split("/");
  if (themeCandidate === "journal" && getJournalArticle(projectId)) {
    return { view: "index", theme: "keep", journalId: projectId };
  }
  if (themeCandidate === "quick" && isQuickReadPageId(projectId)) {
    return { view: "index", theme: "build", quickReadId: projectId };
  }
  const hasTheme = isTheme(themeCandidate);
  return {
    view: "index",
    theme: hasTheme ? themeCandidate : "build",
    focused: hasTheme,
    ...(hasTheme && projectId ? { projectId } : {}),
  };
};

const hashForIndex = ({ theme, archive, projectId, focused, quickReadId, journalId }: IndexRoute) =>
  journalId
    ? `#index/journal/${journalId}`
    : quickReadId
    ? `#index/quick/${quickReadId}`
    : archive || focused || projectId ? `#index/${theme}${projectId ? `/${projectId}` : ""}` : "#index";

const isNightNow = () => {
  const hour = new Date().getHours();
  return hour < 7 || hour >= 18;
};

const preloadRoomScene = () => { void import("./scene/RoomScene").catch(() => undefined); };

type VisitProps = {
  isNight: boolean;
  onReady: () => void;
  onAssetProgress: (progress: RoomAssetProgress) => void;
  onFailure: (reason: RoomFailure) => void;
};

// React.lazy remembers rejected promises. Give every visit and retry
// its own lazy scene, keeping the paper and its navigation mounted.
class RoomVisit extends Component<VisitProps, { failed: boolean }> {
  state = { failed: false };
  private stage: RoomFailure = "graphics";
  private clearModel?: () => void;
  private Scene = lazy(async () => {
    // R3F creates its renderer asynchronously outside the error boundary.
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("WebGL 2 is unavailable");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    this.stage = "module";
    const scene = await import("./scene/RoomScene");
    this.clearModel = scene.default.clearModel;
    this.stage = "scene";
    return scene;
  });

  private graphicsFailed = (event: Event) => {
    if (event.target instanceof HTMLCanvasElement && event.target.closest(".room-reveal-surface")) {
      this.props.onFailure("graphics");
    }
  };

  componentDidMount() {
    document.addEventListener("webglcontextcreationerror", this.graphicsFailed, true);
  }

  componentWillUnmount() {
    document.removeEventListener("webglcontextcreationerror", this.graphicsFailed, true);
  }

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(error: Error) {
    this.clearModel?.();
    this.props.onFailure(this.stage);
    if (import.meta.env.DEV) console.warn("Room visit failed", this.stage, error.message);
  }

  render() {
    if (this.state.failed) return null;
    const Scene = this.Scene;
    return <Suspense fallback={null}><Scene {...this.props} /></Suspense>;
  }
}

export default function App() {
  const { language, copy } = useLanguage();
  const {
    focused,
    isNight,
    lampPower,
    lampBrightness,
    setLampBrightness,
    setNightMode,
    toggleLampPower,
    tactileMuted,
    musicPlaying,
    setMusicPlaying,
    volume,
  } = useStudy();
  const initialRoute = routeFromHash();
  const [route, setRoute] = useState<Route>(initialRoute);
  const [indexRoute, setIndexRoute] = useState<IndexRoute>(
    initialRoute.view === "index" ? initialRoute : { view: "index", theme: "build" },
  );
  const viewRef = useRef<View>(initialRoute.view);
  const indexRouteRef = useRef(indexRoute);
  const audioRef = useRef<HTMLAudioElement>(null);
  const indexTrigger = useRef<HTMLButtonElement>(null);
  const roomExitRef = useRef<HTMLButtonElement>(null);
  const pendingTransitionFocus = useRef<View | null>(null);
  const roomSource = useRef<HTMLElement | null>(null);
  const [lightOrigin, setLightOrigin] = useState("88% 6%");
  const showWorkOnReturn = useRef(false);
  const [roomError, setRoomError] = useState<RoomFailure | null>(null);
  const [roomProgress, setRoomProgress] = useState<number | null>(null);
  const viewTransitionRef = useRef<"idle" | "opening" | "closing">("idle");
  const roomReadyRef = useRef(false);
  const revealCompletedRef = useRef(initialRoute.view === "room");
  const [roomReady, setRoomReady] = useState(false);
  const [viewTransition, setViewTransition] = useState<"idle" | "opening" | "closing">("idle");
  const [roomMounted, setRoomMounted] = useState(initialRoute.view === "room");
  const { progress: revealProgress, animateTo: animateReveal } = useRoomReveal(
    initialRoute.view === "room" ? 1 : 0,
  );

  useEffect(() => {
    if (route.view === "room") {
      document.title = language === "zh" ? "王心蕊 — Room" : "Olivia Wong — Room";
    }
  }, [language, route.view]);

  // A single, non-blocking waiting surface owns both cold #room and in-page entry.
  const reportRoomProgress = useCallback(({ active, progress }: RoomAssetProgress) => {
    setRoomProgress(active && Number.isFinite(progress) ? progress / 100 : null);
  }, []);

  useEffect(() => {
    const syncTime = () => setNightMode(isNightNow());
    syncTime();
    const timer = window.setInterval(syncTime, 60_000);
    return () => window.clearInterval(timer);
  }, [setNightMode]);

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume;
  }, [volume]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!musicPlaying || route.view !== "room") {
      el.pause();
      if (musicPlaying) setMusicPlaying(false);
      return;
    }
    // A pause or a second tap may cancel a pending play request.
    let cancelled = false;
    el.play().catch(() => { if (!cancelled) reportMusicUnavailable(); });
    return () => { cancelled = true; };
  }, [musicPlaying, route.view, setMusicPlaying]);

  const setTransitionPhase = useCallback((phase: "idle" | "opening" | "closing") => {
    viewTransitionRef.current = phase;
    setViewTransition(phase);
  }, []);

  const finishOpening = useCallback(() => {
    pendingTransitionFocus.current = "room";
    setTransitionPhase("idle");
  }, [setTransitionPhase]);

  const finishClosing = useCallback(() => {
    pendingTransitionFocus.current = "index";
    setRoomMounted(false);
    roomReadyRef.current = false;
    revealCompletedRef.current = false;
    setRoomReady(false);
    setTransitionPhase("idle");
    setRoomError(null);
    setRoomProgress(null);
  }, [setTransitionPhase]);

  const turnPage = useCallback((view: View, pushHistory = true) => {
    const currentPhase = viewTransitionRef.current;
    if (view === "room") {
      if (viewRef.current === "room" && currentPhase !== "closing") return;
      viewRef.current = "room";
      setRoute({ view: "room" });
      if (pushHistory && window.location.hash !== "#room") window.history.pushState({ fromFourHearts: true }, "", "#room");
      if (!roomMounted) setRoomMounted(true);
      // The light and asset loading run together; the waiting surface stays
      // available until the scene has painted, with a way back throughout.
      revealCompletedRef.current = false;
      setTransitionPhase("opening");
      animateReveal(1, {
        duration: ARCHIVE_ROOM_REVEAL_DURATION,
        onComplete: () => {
          revealCompletedRef.current = true;
          if (roomReadyRef.current) finishOpening();
        },
      });
      return;
    }

    if (viewRef.current === "index" && currentPhase !== "opening") return;
    focus(null);
    viewRef.current = "index";
    setRoute(indexRouteRef.current);
    const indexHash = hashForIndex(indexRouteRef.current);
    if (pushHistory && window.location.hash !== indexHash) window.history.pushState(null, "", indexHash);
    setTransitionPhase("closing");
    animateReveal(0, { duration: roomReadyRef.current ? 340 : 0, onComplete: finishClosing });
  }, [animateReveal, finishClosing, finishOpening, roomMounted, setTransitionPhase]);

  const applyIndexRoute = useCallback((next: IndexRoute, push = true) => {
    const previous = indexRouteRef.current;
    indexRouteRef.current = next;
    setIndexRoute(next);
    if (viewRef.current === "index") setRoute(next);
    const hash = hashForIndex(next);
    if (window.location.hash !== hash) {
      if (push) {
        const section = next.journalId ? "journal" : next.quickReadId === "work" ? "works" : next.quickReadId;
        const indexReturn = next.projectId || section
          ? captureIndexReturn(section ?? "works", previous.quickReadId)
          : undefined;
        window.history.pushState(indexReturn ? { indexReturn } : null, "", hash);
      } else {
        // A Quick Read tab replaces its sibling but retains the original opener.
        window.history.replaceState(next.quickReadId ? window.history.state : null, "", hash);
      }
    }
  }, []);

  useEffect(() => {
    if (!window.location.hash) {
      const next = indexRouteRef.current;
      window.history.replaceState(null, "", hashForIndex(next));
    }

    const syncRoute = () => {
      const next = routeFromHash();
      if (next.view === "index") {
        indexRouteRef.current = next;
        setIndexRoute(next);
      }
      if (next.view !== viewRef.current) turnPage(next.view, false);
      else setRoute(next);
    };

    window.addEventListener("popstate", syncRoute);
    window.addEventListener("hashchange", syncRoute);
    return () => {
      window.removeEventListener("popstate", syncRoute);
      window.removeEventListener("hashchange", syncRoute);
    };
  }, [turnPage]);

  const enterRoom = useCallback(() => {
    const trigger = document.activeElement;
    roomSource.current = trigger instanceof HTMLButtonElement ? trigger : indexTrigger.current;
    const source = roomSource.current;
    const bounds = (source?.querySelector(".desk-print__glass, .nav-door-art") ?? source)?.getBoundingClientRect();
    if (bounds) {
      const x = 100 * (bounds.left + bounds.width / 2) / window.innerWidth;
      const y = 100 * (bounds.top + bounds.height / 2) / window.innerHeight;
      setLightOrigin(x + "% " + y + "%");
    }
    turnPage("room");
  }, [turnPage]);

  const openIndex = useCallback(() => {
    if (window.history.state?.fromFourHearts && location.hash === "#room") backWithinSite(1 + macDepth());
    else turnPage("index");
  }, [turnPage]);

  const goToWorks = useCallback(() => {
    showWorkOnReturn.current = true;
    openIndex();
  }, [openIndex]);

  const failRoom = useCallback((reason: RoomFailure) => {
    if (viewRef.current !== "room") return;
    focus(null);
    roomReadyRef.current = false;
    setRoomReady(false);
    setRoomError(reason);
    setRoomProgress(null);
  }, []);

  const retryRoom = useCallback(() => {
    // Unmounting a failed visit discards its failed import and canvas,
    // so a retry can run in place without reloading Index or its history.
    pendingTransitionFocus.current = "room";
    setRoomError(null);
  }, []);

  const handleThemeChange = useCallback((theme: ThemeId, showAll = false, focused = false) => {
    applyIndexRoute({ view: "index", theme, archive: showAll, focused });
  }, [applyIndexRoute]);

  const handleQuickReadOpen = useCallback((quickReadId: QuickReadPageId) => {
    const current = indexRouteRef.current;
    // Switching between the three subpages replaces the current quick-read
    // entry, so its Back button returns to the index instead of stepping back
    // through every tab the visitor opened.
    applyIndexRoute({ view: "index", theme: current.theme, quickReadId }, !current.quickReadId);
  }, [applyIndexRoute]);

  const handleQuickReadClose = useCallback(() => {
    if (currentIndexReturn()) {
      window.history.back();
      return;
    }
    applyIndexRoute({ view: "index", theme: "build" }, false);
  }, [applyIndexRoute]);

  const handleJournalOpen = useCallback((journalId: string) => {
    const current = indexRouteRef.current;
    applyIndexRoute({ ...current, journalId }, !current.journalId);
  }, [applyIndexRoute]);

  const handleJournalClose = useCallback(() => {
    if (currentIndexReturn()) {
      window.history.back();
      return;
    }
    const next = { ...indexRouteRef.current };
    delete next.journalId;
    applyIndexRoute(next, false);
  }, [applyIndexRoute]);

  const handleProjectOpen = useCallback((entry: { id: string; primaryTheme: ThemeId }) => {
    applyIndexRoute({ view: "index", theme: entry.primaryTheme, focused: true, projectId: entry.id });
  }, [applyIndexRoute]);

  const handleProjectClose = useCallback(() => {
    if (currentIndexReturn()) {
      window.history.back();
      return;
    }
    applyIndexRoute({ view: "index", theme: "build" }, false);
  }, [applyIndexRoute]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (viewRef.current === "index") {
        const current = indexRouteRef.current;
        if (current.projectId) {
          handleProjectClose();
          return;
        }
        if (current.quickReadId) {
          handleQuickReadClose();
          return;
        }
        if (current.journalId) {
          handleJournalClose();
          return;
        }
        if (current.focused) {
          focus(null);
          applyIndexRoute({ view: "index", theme: current.theme, focused: false }, false);
          return;
        }
      }
      if (focused) {
        if (focused === "laptop" && macDepth() > 1) {
          backWithinSite();
          return;
        }
        focus(null);
        return;
      }
      if (viewRef.current === "room") openIndex();
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [applyIndexRoute, focused, handleJournalClose, handleProjectClose, handleQuickReadClose, openIndex]);

  const brightnessPercent = Math.round(lampBrightness * 100);
  const markRoomReady = useCallback(() => {
    if (roomReadyRef.current || viewRef.current !== "room") return;
    roomReadyRef.current = true;
    setRoomReady(true);
    setRoomError(null);
    if (viewTransitionRef.current === "opening" && revealCompletedRef.current) finishOpening();
  }, [finishOpening]);
  const indexCovered = route.view === "room" && revealProgress >= 0.999;
  const roomInteractive = route.view === "room" && roomReady && viewTransition === "idle" && revealProgress >= 0.999;
  // Keep the expensive Canvas element stable while the page mask advances.
  const roomScene = useMemo(() => (
    <RoomVisit isNight={isNight} onReady={markRoomReady} onAssetProgress={reportRoomProgress} onFailure={failRoom} />
  ), [isNight, markRoomReady, reportRoomProgress, failRoom]);

  useEffect(() => {
    const target = pendingTransitionFocus.current;
    if (!target) return;

    const ready = target === "room"
      ? roomInteractive
      : route.view === "index" && viewTransition === "idle" && !roomMounted;
    if (!ready) return;

    const frame = window.requestAnimationFrame(() => {
      if (pendingTransitionFocus.current !== target) return;
      if (target === "index" && showWorkOnReturn.current) {
        showWorkOnReturn.current = false;
        const root = document.querySelector<HTMLElement>("main.archive");
        const works = root?.querySelector<HTMLElement>("#works");
        if (root && works) {
          // “View work” is a new destination after returning from the Room.
          // Keep Back pointing to the section that originally opened it.
          if (window.location.hash !== "#works") window.history.pushState(null, "", "#works");
          const offset = root.querySelector<HTMLElement>(".nav")?.offsetHeight ?? 0;
          // The cover must already be under the visitor's finger when it receives focus.
          root.scrollBy({
            top: works.getBoundingClientRect().top - root.getBoundingClientRect().top - offset,
            behavior: "instant",
          });
          works.querySelector<HTMLElement>(".photo")?.focus({ preventScroll: true });
          pendingTransitionFocus.current = null;
          return;
        }
      }
      const control = target === "room" ? roomExitRef.current
        : roomSource.current?.isConnected ? roomSource.current : indexTrigger.current;
      if (!control) return;
      control.focus({ preventScroll: true });
      pendingTransitionFocus.current = null;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [roomInteractive, roomMounted, route.view, viewTransition]);

  return (
    <div className={["app", isNight && "app--evening"].filter(Boolean).join(" ")}>
      {roomMounted && (
        <RoomRevealSurface
          progress={revealProgress}
          interactive={roomInteractive}
          sceneReady={roomReady}
          waiting={route.view === "room" && !roomInteractive}
          failure={roomError}
          onRetry={retryRoom}
          lightOrigin={lightOrigin}
          loadProgress={roomProgress}
          onCancel={openIndex}
          onWorks={goToWorks}
        >
          {!roomError && roomScene}
          {roomInteractive && focused !== "portfolio" && (
            <header className="hud">
              <div className="hud__identity">
                <span className="hud__name">{language === "zh" ? "王心蕊" : "Olivia Wong"}</span>
                <LanguageSwitch />
              </div>
              <div className="hud__actions">
                <div className="hud__light">
                  <button
                    className="hud__btn hud__btn--icon"
                    type="button"
                    onClick={() => {
                      tactileFeedback("press", tactileMuted);
                      toggleLampPower();
                    }}
                    aria-label={lampPower ? copy.turnLampOff : copy.turnLampOn}
                    aria-pressed={lampPower}
                    title={lampPower ? copy.turnLampOff : copy.turnLampOn}
                  >
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
                      <path d="M9 16c0-2-2.5-2.7-2.5-6a5.5 5.5 0 1 1 11 0c0 3.3-2.5 4-2.5 6M9 17h6m-5 2.8h4m-3 2h2" />
                      <path className="room-light-rays" d="M12 1v1M3.8 3.5 5 4.7M1.6 10h1.8M20.2 3.5 19 4.7M20.6 10h1.8" />
                    </svg>
                  </button>
                  <input
                    className="hud__brightness"
                    type="range"
                    min="0"
                    max="100"
                    step="1"
                    value={brightnessPercent}
                    style={{ "--value": brightnessPercent + "%" } as CSSProperties}
                    onChange={(event) => setLampBrightness(Number(event.currentTarget.value) / 100)}
                    aria-label={copy.lampBrightness}
                    aria-valuetext={brightnessPercent + "%" + (language === "zh"
                      ? lampPower ? "，已开启" : "，已关闭"
                      : lampPower ? " · on" : " · off")}
                  />
                </div>
              </div>
            </header>
          )}

          {!roomError && <Surface />}
          {roomInteractive && <RoomNavigator />}
          {roomInteractive && focused !== "portfolio" && <RoomExitButton ref={roomExitRef} onClick={() => openIndex()} />}
        </RoomRevealSurface>
      )}

      <ProjectPreviewHost ready={route.view === "index" || !!roomError ||
        (roomInteractive && (!history.state?.mac || focused === "laptop"))} />

      <audio ref={audioRef} src="/audio/now-playing.mp3" loop preload="none"
        onPlaying={() => setSpeakerPlaying("loop", true)}
        onPause={() => setSpeakerPlaying("loop", false)}
        onWaiting={() => setSpeakerPlaying("loop", false)}
        onError={() => setSpeakerPlaying("loop", false)}
      />

      <div
        className={["page-sheet", "page-sheet--index", indexCovered && "page-sheet--index-covered"].filter(Boolean).join(" ")}
        aria-hidden={route.view === "room"}
        inert={route.view === "room"}
        style={{
          pointerEvents: route.view === "room" ? "none" : "auto",
          visibility: indexCovered ? "hidden" : "visible",
        }}
      >
          <Archive
            active={route.view === "index"}
            initialTheme={indexRoute.theme}
            initialFocused={indexRoute.projectId ? Boolean(currentIndexReturn()?.world) : Boolean(indexRoute.focused)}
            showThemeArchive={Boolean(indexRoute.archive)}
            projectId={indexRoute.projectId}
            quickReadId={indexRoute.quickReadId}
            journalId={indexRoute.journalId}
            onClose={enterRoom}
            onThemeChange={handleThemeChange}
            onProjectOpen={handleProjectOpen}
            onProjectClose={handleProjectClose}
            onQuickReadOpen={handleQuickReadOpen}
            onQuickReadClose={handleQuickReadClose}
            onJournalOpen={handleJournalOpen}
            onJournalClose={handleJournalClose}
            onRoomPreload={preloadRoomScene}
            roomEntryRef={indexTrigger}
          />
      </div>
    </div>
  );
}
