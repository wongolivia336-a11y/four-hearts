import { CaseMenu } from "./CaseMenu";
import { ProjectDirectory } from "./ProjectDirectory";
import { ProjectLink } from "./ProjectLink";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import {
  visibleEntries,
  featuredEntries,
  allProjectEntries,
  type ArchiveEntry,
  type ThemeId,
} from "../data/library";
import { getJournalArticle, journalArticles } from "../data/journal";
import type { ThemeZoomOrigin } from "../brand/Heartwheel";
import type { QuickReadPageId } from "../data/quickRead";
import type { EducationFolderId } from "../data/education";
import { projectText, themeText, useLanguage } from "../i18n";
import { ContactLinks } from "./ContactLinks";
import { LeafWorld as LeafCanvas, type ThemeSelectionSource } from "./LeafWorld";
import { Qiaopi } from "./Qiaopi";
import { ProjectStamp } from "./ProjectStamp";
import { LanguageSwitch } from "./LanguageSwitch";
import type { BioAZProjectId } from "./BioAZProjects";
import { QuickReadPage } from "./QuickReadPage";
import { JournalSection } from "./journal/JournalSection";
import { JournalReader, type JournalOrigin } from "./journal/JournalReader";
import { IndexV9Page } from "./IndexV9Page";
import { currentIndexReturn, useIndexReturn } from "./useIndexReturn";
import "./ReadingActions.css";

const ZhenruStudy = lazy(() => import("./ZhenruStudy"));
const BioAZCase = lazy(() => import("./BioAZCase").then(module => ({ default: module.BioAZCase })));
const KnockCase = lazy(() => import("./KnockCase").then(module => ({ default: module.KnockCase })));
const StudioCase = lazy(() => import("./StudioCase"));
const PeekabooCase = lazy(() => import("./PeekabooCase"));
const MotionCase = lazy(() => import("./MotionCase"));
const ScreeningCase = lazy(() => import("./DreamCase"));
const caseReaders: Partial<Record<string, React.ComponentType<{entry: ArchiveEntry}>>> = {
  "zhenru-temple": ZhenruStudy,
  qiaopi: Qiaopi,
  "bioaz-agent-workbench": BioAZCase,
  "knock-knock": KnockCase,
  "psychologist-cafe": StudioCase,
  yugo: StudioCase,
  "street-stall": StudioCase,
  "motion-studies": MotionCase,
  "a-dream": ScreeningCase,
  "butterfly-tv": ScreeningCase,
  peekaboo: PeekabooCase,
};

interface ArchiveProps {
  active: boolean;
  initialTheme: ThemeId;
  initialFocused: boolean;
  showThemeArchive: boolean;
  projectId?: string;
  quickReadId?: QuickReadPageId;
  journalId?: string;
  onClose: () => void;
  onThemeChange: (theme: ThemeId, showAll?: boolean, focused?: boolean, origin?: ThemeZoomOrigin) => void;
  onProjectOpen: (entry: ArchiveEntry, origin?: ThemeZoomOrigin) => void;
  onProjectClose: (theme: ThemeId) => void;
  onQuickReadOpen: (pageId: QuickReadPageId) => void;
  onQuickReadClose: () => void;
  onJournalOpen: (id: string) => void;
  onJournalClose: () => void;
  onRoomPreload?: () => void;
  roomEntryRef?: RefObject<HTMLButtonElement | null>;
}

function ProjectCard({
  entry,
  onOpen,
  compact = false,
  featured = false,
  context = compact ? "archive" : "selected",
}: {
  entry: ArchiveEntry;
  onOpen: (origin: ThemeZoomOrigin) => void;
  compact?: boolean;
  featured?: boolean;
  context?: "archive" | "selected";
}) {
  const { language, copy } = useLanguage();
  const definition = themeText(entry.primaryTheme, language);
  const localized = projectText(entry, language);
  const visualRef = useRef<HTMLSpanElement | null>(null);
  const [revealed, setRevealed] = useState(false);
  const style = {
    "--card-accent": definition.accent,
    "--card-ink": definition.ink,
  } as CSSProperties;

  useEffect(() => {
    const visual = visualRef.current;
    if (!visual) return;
    if (!("IntersectionObserver" in window)) {
      setRevealed(true);
      return;
    }

    const root = visual.closest<HTMLElement>(".selected-grid")
      ?? visual.closest<HTMLElement>(".archive");
    const observer = new IntersectionObserver(([intersection]) => {
      setRevealed(intersection.isIntersecting);
    }, { root, threshold: 0.18, rootMargin: "0px 0px -6% 0px" });
    observer.observe(visual);
    return () => observer.disconnect();
  }, []);

  return (
    <article
      className={["project-card", compact && "project-card--compact", featured && "project-card--featured"]
        .filter(Boolean)
        .join(" ")}
      style={style}
      data-revealed={revealed ? "true" : "false"}
    >
      <button
        className="project-card__open"
        type="button"
        data-project-entry={entry.id}
        data-project-context={context}
        onClick={(event) => {
          const bounds = event.currentTarget.getBoundingClientRect();
          onOpen({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
        }}
      >
        <span ref={visualRef} className="project-card__visual">
          {entry.cover ? (
            <img src={entry.cover} alt="" width="1800" height="630" loading="lazy" decoding="async" />
          ) : entry.desktopIcon ? (
            <ProjectStamp entry={entry} />
          ) : (
            <span className="project-card__fallback" aria-label={copy.noPublicCover}>
              <span>{definition.label}</span>
              <small>{copy.noPublicCover}</small>
            </span>
          )}
          <span className="project-card__number">{String(entry.featuredOrder ?? 0).padStart(2, "0")}</span>
          <span className="project-card__reveal" aria-hidden="true">{copy.exploreProject}</span>
        </span>
        <span className="project-card__body">
          <span className="project-card__meta">
            <span>{definition.label}</span>
            <span>{entry.year}</span>
            {entry.status !== "published" && <span>{localized.status}</span>}
          </span>
          <strong>{localized.title}</strong>
          <span>{localized.summary}</span>
        </span>
      </button>
      <div className="project-card__tags" aria-label={`${localized.title} ${copy.projectTags}`}>
        {localized.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}
      </div>
    </article>
  );
}

export function ProjectDetail({
  entry,
  detailRef,
  onBack,
  backLabel,
  transition,
  origin,
}: {
  entry: ArchiveEntry;
  detailRef: RefObject<HTMLElement | null>;
  onBack: () => void;
  backLabel?: string;
  transition: "entering" | "entered" | "exiting";
  origin: { x: number; y: number };
}) {
  const { language, copy } = useLanguage();
  const definition = themeText(entry.primaryTheme, language);
  const localized = projectText(entry, language);
  const Reader = caseReaders[entry.id];
  useEffect(() => {
    if (entry.id !== "butterfly-tv" || transition === "exiting") return;
    const closeScreening = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== "butterfly-tv-close") return;
      const player = detailRef.current?.querySelector("iframe");
      if (player && event.source === player.contentWindow) onBack();
    };
    window.addEventListener("message", closeScreening);
    return () => window.removeEventListener("message", closeScreening);
  }, [entry.id, transition, detailRef, onBack]);

  return (
    <section
      id="theme-panel"
      className="archive__project-detail"
      data-transition={transition}
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      aria-labelledby="project-detail-title"
      ref={detailRef}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onBack();
          return;
        }
        if (event.key !== "Tab") return;
        const root = event.currentTarget;
        const controls = Array.from(root.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), video[controls], iframe, input:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])',
        )).filter((element) => element.offsetParent !== null);
        if (controls.length === 0) return;
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && (document.activeElement === first || document.activeElement === root)) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === root)) {
          event.preventDefault();
          first.focus();
        }
      }}
      style={{
        "--detail-accent": definition.accent,
        "--detail-ink": definition.ink,
        "--detail-x": `${origin.x}px`,
        "--detail-y": `${origin.y}px`,
      } as CSSProperties}
    >
      <div className="archive__project-toolbar">
        <button className="archive__back" type="button" onClick={onBack}>
          <span aria-hidden="true">←</span><span>{backLabel ?? copy.backToWorld}</span>
        </button>
        <CaseMenu id={entry.id} key={entry.id} />
        <LanguageSwitch className="archive__language" />
      </div>
      {Reader ? (
        <Suspense fallback={<p id="project-detail-title" role="status">{localized.title}</p>}>
          <Reader key={entry.id} entry={entry} />
        </Suspense>
      ) : <div className="archive__project-grid">
        <div>
          <p className="archive__eyebrow">{definition.label} / {localized.type}</p>
          <h2 id="project-detail-title">{localized.title}</h2>
          <p className="archive__project-summary">{localized.summary}</p>
          <div className="archive__project-meta">
            <span>{entry.year}</span>
            <span>{definition.shortLabel}</span>
            <span>{localized.status}</span>
          </div>
          {entry.links.length > 0 && (
            <div className="archive__project-links">
              {entry.links.map((link, index) => (
                <ProjectLink key={link.url} href={link.url} target="_blank" rel="noreferrer">
                  {localized.links[index]} <span aria-hidden="true">↗</span>
                </ProjectLink>
              ))}
            </div>
          )}
        </div>
        {entry.cover ? (
          <figure className="archive__project-art">
            <img
              className="archive__project-cover"
              src={entry.detailCover ?? entry.cover}
              alt=""
              width="1600"
              height="1000"
            />
          </figure>
        ) : entry.desktopIcon ? (
          <ProjectStamp entry={entry} />
        ) : (
          <div className="archive__project-cover archive__project-cover--empty" aria-label={copy.noPublicCover}>
            <span>{definition.label}</span>
            <small>{copy.noPublicCover}</small>
          </div>
        )}
      </div>}
    </section>
  );
}

export function Archive({
  active,
  initialTheme,
  initialFocused,
  showThemeArchive,
  projectId,
  quickReadId,
  journalId,
  onClose,
  onThemeChange,
  onProjectOpen,
  onProjectClose,
  onQuickReadOpen,
  onQuickReadClose,
  onJournalOpen,
  onJournalClose,
  onRoomPreload = () => undefined,
  roomEntryRef,
}: ArchiveProps) {
  const { language, copy } = useLanguage();
  const [activeTheme, setActiveTheme] = useState<ThemeId>(initialTheme);
  const [bioAZProject, setBioAZProject] = useState<BioAZProjectId>("workbench");
  const [educationFolder, setEducationFolder] = useState<EducationFolderId>("zhenru");
  const [viewMode, setViewMode] = useState<"overview" | "focused">(initialFocused ? "focused" : "overview");
  const [selectedProjectId, setSelectedProjectId] = useState<string | undefined>(projectId);
  const [projectTransition, setProjectTransition] = useState<"entering" | "entered" | "exiting">("entered");
  const [projectSourceOrigin, setProjectSourceOrigin] = useState<ThemeZoomOrigin | null>(null);
  const [projectOrigin, setProjectOrigin] = useState({ x: 50, y: 50 });
  const [journalOrigin, setJournalOrigin] = useState<JournalOrigin | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [projectArchiveOpen, setProjectArchiveOpen] = useState(false);
  const projectArchiveToggleRef = useRef<HTMLButtonElement | null>(null);
  const archiveRef = useRef<HTMLElement | null>(null);
  const selectedRailRef = useRef<HTMLDivElement | null>(null);
  const [railPosition, setRailPosition] = useState({
    index: 0,
    canPrevious: false,
    canNext: featuredEntries.length > 1,
  });
  const detailRef = useRef<HTMLElement | null>(null);
  const closeProjectTimer = useRef<number | null>(null);
  const previousRouteProjectId = useRef(projectId);
  const projectReturnFocus = useRef<HTMLElement | null>(null);
  const projectReturnTarget = useRef<{ entryId: string; context: string } | null>(null);
  const projectReturnScrollTop = useRef<number | null>(null);
  const projectReturnFocusTop = useRef<number | null>(null);
  const indexProjectBackdrop = useRef(!initialFocused && !showThemeArchive);
  const [projectReader, setProjectReader] = useState<QuickReadPageId | undefined>(() => currentIndexReturn()?.reader);
  const previousProjectId = useRef(selectedProjectId);
  const previousJournalId = useRef(journalId);
  const journalReturnFocus = useRef<HTMLElement | null>(null);
  const journalReturnScrollTop = useRef<number | null>(null);
  const indexReturn = currentIndexReturn();
  const fromDirectory = indexReturn?.directory;
  const overlaySection = journalId ? "journal"
    : projectId || quickReadId === "work" ? "works"
    : quickReadId;
  useIndexReturn(archiveRef, overlaySection);

  useEffect(() => {
    setActiveTheme(initialTheme);
    setViewMode(initialFocused ? "focused" : "overview");
  }, [initialFocused, initialTheme]);
  const scrollToSection = useCallback((id: string, behavior?: ScrollBehavior) => {
    setMenuOpen(false);
    const container = archiveRef.current;
    const target = container?.querySelector<HTMLElement>(`#${id}`);
    if (!container || !target) return;
    // The archive is the scroll root; window.scrollTo/scrollIntoView can leave
    // this nested scroll position unchanged after fixed overlay transitions.
    const navHeight = container.querySelector<HTMLElement>(".nav")?.offsetHeight ?? 96;
    const destination = id === "top" || id === "index"
      ? 0
      : container.scrollTop + target.getBoundingClientRect().top - container.getBoundingClientRect().top - navHeight;
    container.scrollTo({
      top: Math.max(0, destination),
      behavior: behavior ?? (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth"),
    });
  }, []);

  const scrollWorks = useCallback((direction: -1 | 1) => {
    const rail = selectedRailRef.current;
    if (!rail) return;
    const firstCard = rail.querySelector<HTMLElement>(".project-card");
    const gap = Number.parseFloat(getComputedStyle(rail).columnGap) || 20;
    const distance = (firstCard?.getBoundingClientRect().width ?? rail.clientWidth * 0.78) + gap;
    rail.scrollBy({
      left: direction * distance,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }, []);

  useEffect(() => {
    const rail = selectedRailRef.current;
    if (!rail) return;

    const updatePosition = () => {
      const cards = Array.from(rail.querySelectorAll<HTMLElement>(".project-card"));
      const firstCard = cards[0];
      const gap = Number.parseFloat(getComputedStyle(rail).columnGap) || 0;
      const step = (firstCard?.getBoundingClientRect().width ?? 0) + gap;
      const lastIndex = Math.max(0, cards.length - 1);
      const index = step > 0
        ? Math.max(0, Math.min(lastIndex, Math.round(rail.scrollLeft / step)))
        : 0;
      const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth);
      const nextPosition = {
        index,
        canPrevious: rail.scrollLeft > 1,
        canNext: rail.scrollLeft < maxScroll - 1,
      };

      setRailPosition((previous) => (
        previous.index === nextPosition.index
        && previous.canPrevious === nextPosition.canPrevious
        && previous.canNext === nextPosition.canNext
          ? previous
          : nextPosition
      ));
    };

    updatePosition();
    rail.addEventListener("scroll", updatePosition, { passive: true });
    window.addEventListener("resize", updatePosition);
    const resizeObserver = typeof ResizeObserver === "undefined"
      ? null
      : new ResizeObserver(updatePosition);
    resizeObserver?.observe(rail);

    return () => {
      rail.removeEventListener("scroll", updatePosition);
      window.removeEventListener("resize", updatePosition);
      resizeObserver?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!projectArchiveOpen) return;
    const frame = requestAnimationFrame(() => scrollToSection("all-projects"));
    return () => cancelAnimationFrame(frame);
  }, [projectArchiveOpen, scrollToSection]);

  const closeProjectArchive = () => {
    setProjectArchiveOpen(false);
    requestAnimationFrame(() => {
      scrollToSection("selected-works");
      projectArchiveToggleRef.current?.focus({ preventScroll: true });
    });
  };

  useEffect(() => () => {
    if (closeProjectTimer.current !== null) window.clearTimeout(closeProjectTimer.current);
  }, []);

  useEffect(() => {
    if (projectId) {
      const origin = currentIndexReturn();
      setProjectReader(origin?.reader);
      if (origin?.reader) {
        projectReturnScrollTop.current = origin.readerTop ?? 0;
        projectReturnTarget.current = { entryId: projectId, context: "quick-read" };
      }
      previousRouteProjectId.current = projectId;
      if (closeProjectTimer.current !== null) window.clearTimeout(closeProjectTimer.current);
      setSelectedProjectId(projectId);
      setProjectTransition("entering");
      return;
    }
    if (!previousRouteProjectId.current) return;
    previousRouteProjectId.current = undefined;
    setProjectTransition("exiting");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    closeProjectTimer.current = window.setTimeout(() => {
      setSelectedProjectId(undefined);
      closeProjectTimer.current = null;
    }, reducedMotion ? 0 : 210);
  }, [projectId]);

  const selectedProject = selectedProjectId
    ? visibleEntries.find((entry) => entry.id === selectedProjectId)
    : undefined;
  const journalArticle = getJournalArticle(journalId);

  useLayoutEffect(() => {
    if (journalId) {
      previousJournalId.current = journalId;
      return;
    }
    if (!previousJournalId.current) return;
    previousJournalId.current = undefined;
    if (journalReturnScrollTop.current !== null && !archiveRef.current?.classList.contains("archive--v9")) {
      archiveRef.current?.scrollTo({ top: journalReturnScrollTop.current, behavior: "instant" });
    }
    const frame = requestAnimationFrame(() => {
      const target = journalReturnFocus.current?.isConnected
        ? journalReturnFocus.current
        : archiveRef.current?.querySelector<HTMLElement>("#journal-title");
      target?.focus({ preventScroll: true });
      journalReturnFocus.current = null;
      journalReturnScrollTop.current = null;
      setJournalOrigin(null);
    });
    return () => cancelAnimationFrame(frame);
  }, [journalId]);

  useLayoutEffect(() => {
    if (!selectedProject || !projectSourceOrigin || !detailRef.current) return;
    const bounds = detailRef.current.getBoundingClientRect();
    setProjectOrigin({
      x: projectSourceOrigin.x - bounds.left,
      y: projectSourceOrigin.y - bounds.top,
    });
  }, [projectSourceOrigin, selectedProject]);

  useEffect(() => {
    if (!selectedProject) return;
    const frame = requestAnimationFrame(() => setProjectTransition("entered"));
    return () => cancelAnimationFrame(frame);
  }, [selectedProject]);

  useLayoutEffect(() => {
    if (selectedProject) {
      const frame = requestAnimationFrame(() => {
        detailRef.current?.focus({ preventScroll: true });
      });
      previousProjectId.current = selectedProject.id;
      return () => cancelAnimationFrame(frame);
    }

    if (!previousProjectId.current) return;

    // A history traversal to #index can reposition the underlying scrollport.
    // Restore it before the first uncovered frame. The reader owns its own scroll.
    const quickReadReturn = Boolean(projectReader);
    const scrollRoot = quickReadReturn
      ? document.querySelector<HTMLElement>(".quick-read-page")
      : archiveRef.current;
    if (projectReturnScrollTop.current !== null && (quickReadReturn || !archiveRef.current?.classList.contains("archive--v9"))) {
      scrollRoot?.scrollTo({ top: projectReturnScrollTop.current, behavior: "instant" });
    }
    let followupFrame: number | null = null;
    const restoreProjectContext = () => {
      const target = projectReturnFocus.current?.isConnected
        ? projectReturnFocus.current
        : projectReturnTarget.current
          ? (quickReadReturn ? document : archiveRef.current)?.querySelector<HTMLElement>(
              `[data-project-entry="${projectReturnTarget.current.entryId}"][data-project-context="${projectReturnTarget.current.context}"]`,
            )
          : null;
      if (!quickReadReturn && target && archiveRef.current && !archiveRef.current.classList.contains("archive--v9") && projectReturnFocusTop.current !== null) {
        archiveRef.current.scrollBy({ top: target.getBoundingClientRect().top - projectReturnFocusTop.current, behavior: "instant" });
      }
      (target ?? archiveRef.current?.querySelector<HTMLElement>("#worlds"))?.focus({ preventScroll: true });
      projectReturnFocus.current = null;
      projectReturnTarget.current = null;
      projectReturnScrollTop.current = null;
      projectReturnFocusTop.current = null;
    };
    const frame = requestAnimationFrame(() => {
      followupFrame = requestAnimationFrame(restoreProjectContext);
    });
    previousProjectId.current = selectedProjectId;
    return () => {
      cancelAnimationFrame(frame);
      if (followupFrame !== null) cancelAnimationFrame(followupFrame);
    };
  }, [projectReader, selectedProject, selectedProjectId]);

  useEffect(() => {
    if (!active) return;
    document.title = selectedProject
      ? `${projectText(selectedProject, language).title} — ${language === "zh" ? "王心蕊" : "Olivia Wong"} / Four Hearts`
      : journalArticle
        ? `${journalArticle.title[language]} — Journal / Four Hearts`
        : language === "zh" ? "王心蕊 — Four Hearts" : "Olivia Wong — Four Hearts";
  }, [active, language, journalArticle, selectedProject]);

  const selectTheme = (
    theme: ThemeId,
    source: ThemeSelectionSource = "select",
    origin?: ThemeZoomOrigin,
  ) => {
    // Only a deliberate second click on an active leaf toggles Overview.
    // Drag-and-snap of the same leaf keeps the focus intact.
    const zoomOut = source === "select" && activeTheme === theme && viewMode === "focused";
    setActiveTheme(theme);
    setViewMode(zoomOut ? "overview" : "focused");
    setSelectedProjectId(undefined);
    onThemeChange(theme, false, !zoomOut, origin);
  };

  const openProject = (entry: ArchiveEntry, origin?: ThemeZoomOrigin) => {
    indexProjectBackdrop.current = viewMode !== "focused" && !showThemeArchive;
    setProjectReader(quickReadId);
    if (closeProjectTimer.current !== null) window.clearTimeout(closeProjectTimer.current);
    previousRouteProjectId.current = projectId;
    const activeElement = document.activeElement;
    projectReturnFocus.current = activeElement instanceof HTMLElement ? activeElement : null;
    projectReturnTarget.current = activeElement instanceof HTMLElement && activeElement.dataset.projectEntry
      ? {
          entryId: activeElement.dataset.projectEntry,
          context: activeElement.dataset.projectContext ?? "selected",
        }
      : null;
    projectReturnScrollTop.current = quickReadId
      ? document.querySelector<HTMLElement>(".quick-read-page")?.scrollTop ?? 0
      : archiveRef.current?.scrollTop ?? 0;
    projectReturnFocusTop.current = activeElement instanceof HTMLElement
      ? activeElement.getBoundingClientRect().top
      : null;
    setActiveTheme(entry.primaryTheme);
    setProjectSourceOrigin(origin ?? null);
    setProjectOrigin(origin ?? { x: 50, y: 50 });
    setProjectTransition("entering");
    setSelectedProjectId(entry.id);
    onProjectOpen(entry, origin);
  };

  const closeProject = () => {
    if (projectTransition === "exiting") return;
    setProjectTransition("exiting");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    closeProjectTimer.current = window.setTimeout(() => {
      previousRouteProjectId.current = undefined;
      setSelectedProjectId(undefined);
      onProjectClose(activeTheme);
      closeProjectTimer.current = null;
    }, reducedMotion ? 0 : 210);
  };

  // Keep the selected poster and its own scrollport alive underneath the project
  // until both the close animation and history traversal have finished.
  const reader = quickReadId ?? (projectId || selectedProject ? projectReader : undefined);
  const keepIndexBehindProject = indexProjectBackdrop.current && Boolean(selectedProject || projectId || (projectTransition === "exiting" && !initialFocused));
  const worldFocused = (viewMode === "focused" || showThemeArchive) && !keepIndexBehindProject;

  return (
    <>
      <main
        ref={archiveRef}
        className={worldFocused ? "archive" : "archive archive--v9"}
        data-zoom={selectedProject ? "project" : worldFocused ? "world" : "index"}
        aria-label={copy.archiveAria}
        aria-hidden={Boolean(selectedProject || reader || journalId)}
        inert={Boolean(selectedProject || reader || journalId)}
      >
        {worldFocused ? (
        <div className="archive__shell">
          <header className="archive__bar" id="top" aria-hidden={worldFocused} inert={worldFocused}>
            <a
              className="archive__identity-lockup"
              href="#index"
              onClick={(event) => {
                event.preventDefault();
                setMenuOpen(false);
                onThemeChange(activeTheme, false, false);
                scrollToSection("top");
              }}
            >
              <span className="archive__mark" aria-hidden="true"><i /><i /><i /><i /><b /></span>
              <span className="archive__brand-stack">
                <span className="archive__wordmark">FOUR HEARTS</span>
                <span className="archive__byline">OLIVIA WONG · 王心蕊</span>
              </span>
            </a>

            <button
              className="archive__menu-toggle"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="primary-navigation"
              aria-label={menuOpen ? copy.closeNavigation : copy.openNavigation}
              onClick={() => setMenuOpen((open) => !open)}
            >
              <span aria-hidden="true" />
              <span aria-hidden="true" />
            </button>

            <nav
              className="archive__nav"
              id="primary-navigation"
              aria-label={copy.navigation}
              data-open={menuOpen ? "true" : "false"}
            >
              <button type="button" aria-current="page" onClick={() => scrollToSection("top")}>Index</button>
              <button type="button" onClick={() => scrollToSection("selected-works")}>{copy.navWork}</button>
              <button type="button" onClick={() => scrollToSection("about")}>{copy.navAbout}</button>
              <button type="button" onClick={() => scrollToSection("journal")}>{copy.navJournal}</button>
            </nav>

            <div className="archive__bar-actions">
              <LanguageSwitch className="archive__language" />
            </div>
          </header>

          <div className="archive__stage">
            <section className="archive__hero" aria-labelledby="archive-title" aria-hidden={worldFocused} inert={worldFocused}>
              <div className="archive__identity">
                <h1 id="archive-title">
                  <span lang="en">Olivia Wong</span>
                  <span className="archive__hero-name-divider" aria-hidden="true"> / </span>
                  <span lang="zh-CN">王心蕊</span>
                </h1>
                <p className="archive__lede">{copy.heroLead}</p>
                <div className="archive__hero-social"><ContactLinks compact /></div>
                <div className="archive__hero-actions">
                  <button type="button" onClick={() => scrollToSection("selected-works")}>
                    {copy.seeSelected}
                  </button>
                </div>
              </div>
            </section>

            <section
              id="worlds"
              className="archive__theme-section"
              role="region"
              tabIndex={-1}
              aria-label={copy.overviewTitle}
            >
              <LeafCanvas
                activeTheme={activeTheme}
                focused={worldFocused}
                onThemeChange={selectTheme}
                onProjectOpen={openProject}
              />
            </section>
          </div>

          <section id="selected-works" className="archive__selected" aria-labelledby="selected-title" aria-hidden={worldFocused} inert={worldFocused}>
            <div className="archive__section-heading">
              <div>
                <h2 id="selected-title">{copy.selectedWorks}</h2>
                <span className="archive__section-index" aria-hidden="true">01 / {String(featuredEntries.length).padStart(2, "0")}</span>
              </div>
              <div className="archive__rail-controls" role="group" aria-label={copy.selectedWorks}>
                <span className="archive__rail-progress" aria-hidden="true">
                  {String(featuredEntries.length ? railPosition.index + 1 : 0).padStart(2, "0")}
                  <span aria-hidden="true"> / </span>
                  {String(featuredEntries.length).padStart(2, "0")}
                </span>
                <button type="button" aria-label={copy.previousPage} aria-controls="selected-work-rail" disabled={!railPosition.canPrevious} onClick={() => scrollWorks(-1)}>
                  <span aria-hidden="true">←</span>
                </button>
                <button type="button" aria-label={copy.nextPage} aria-controls="selected-work-rail" disabled={!railPosition.canNext} onClick={() => scrollWorks(1)}>
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            </div>
            <div ref={selectedRailRef} id="selected-work-rail" className="selected-grid" role="region" aria-label={copy.selectedWorks} tabIndex={0}>
              {featuredEntries.map((entry) => (
                <ProjectCard key={entry.id} entry={entry} featured onOpen={(origin) => openProject(entry, origin)} />
              ))}
            </div>
            <button
              className="archive__all-projects-link"
              ref={projectArchiveToggleRef}
              type="button"
              aria-expanded={projectArchiveOpen}
              aria-controls="all-projects"
              onClick={() => setProjectArchiveOpen((open) => !open)}
            >
              {projectArchiveOpen ? copy.closeProjectArchive : copy.viewAllProjects}
              <span aria-hidden="true">{projectArchiveOpen ? "↗" : "↘"}</span>
            </button>
          </section>

          <section id="all-projects" className="archive__project-index" aria-labelledby="all-projects-title" aria-hidden={!projectArchiveOpen || worldFocused} inert={!projectArchiveOpen || worldFocused} hidden={!projectArchiveOpen}>
            <div className="archive__section-heading">
              <div>
                <h2 id="all-projects-title">{copy.allProjects}</h2>
                <span className="archive__section-index" aria-hidden="true">02 / {String(allProjectEntries.length).padStart(2, "0")}</span>
              </div>
              <div className="archive__project-index-actions">
                <button className="archive__project-index-close" type="button" onClick={closeProjectArchive}>
                  {copy.closeProjectArchive}<span aria-hidden="true">↗</span>
                </button>
              </div>
            </div>
            <ProjectDirectory onOpen={openProject} />
          </section>


          <section id="about" className="archive__about" aria-labelledby="about-title" aria-hidden={worldFocused} inert={worldFocused}>
            <div className="archive__about-heading">
              <h2 id="about-title">{copy.aboutTitle}</h2>
            </div>
            <p>{copy.aboutBody}</p>
            <nav className="archive__about-paths" aria-label={copy.aboutPathsLabel}>
              <button type="button" onClick={() => onQuickReadOpen("experience")}>
                <span className="archive__path-art archive__path-art--badge" aria-hidden="true"><i /><b /></span>
                <span className="archive__path-copy"><small>01</small><strong>{copy.experienceLabel}</strong></span>
                <i className="archive__path-arrow" aria-hidden="true">↗</i>
              </button>
              <button type="button" onClick={() => onQuickReadOpen("education")}>
                <span className="archive__path-art archive__path-art--folder" aria-hidden="true"><i /><b /></span>
                <span className="archive__path-copy"><small>02</small><strong>{copy.educationLabel}</strong></span>
                <i className="archive__path-arrow" aria-hidden="true">↗</i>
              </button>
              <button type="button" onClick={() => onQuickReadOpen("work")}>
                <span className="archive__path-art archive__path-art--work" aria-hidden="true"><i /><b /><em /></span>
                <span className="archive__path-copy"><small>03</small><strong>{copy.selectedWorkLabel}</strong></span>
                <i className="archive__path-arrow" aria-hidden="true">↗</i>
              </button>
            </nav>
          </section>

          <JournalSection
            articles={journalArticles}
            active={active}
            readerOpen={Boolean(journalId)}
            inactive={worldFocused}
            onOpenArticle={(id, trigger) => {
              journalReturnFocus.current = trigger;
              journalReturnScrollTop.current = archiveRef.current?.scrollTop ?? 0;
              const bounds = trigger.getBoundingClientRect();
              setJournalOrigin({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
              onJournalOpen(id);
            }}
            onOpenCollect={() => {
              selectTheme("keep");
              scrollToSection("worlds");
            }}
          />


          <footer className="archive__footer" aria-hidden={worldFocused} inert={worldFocused}>
            <span className="archive__footer-note">王心蕊 / Olivia Wong · Four Hearts</span>
            <div className="archive__footer-links">
              <button type="button" onClick={onClose}>{copy.exploreRoom}</button>
              <button type="button" onClick={() => scrollToSection("top")}>{copy.backToTop}</button>
            </div>
          </footer>
        </div>
        ) : (
          <IndexV9Page
            rootRef={archiveRef}
            active={active && !selectedProject && !reader && !journalId}
            featuredEntries={featuredEntries}
            allProjectEntries={allProjectEntries}
            allProjects={<ProjectDirectory onOpen={openProject} />}
            articles={journalArticles}
            onJournalOpen={(id, trigger) => {
              journalReturnFocus.current = trigger;
              journalReturnScrollTop.current = archiveRef.current?.scrollTop ?? 0;
              const bounds = trigger.getBoundingClientRect();
              setJournalOrigin({ x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 });
              onJournalOpen(id);
            }}
            onProjectOpen={openProject}
            onQuickReadOpen={(...[page, selection]) => {
              if (page === "education") setEducationFolder(selection ?? "zhenru");
              if (page === "experience") setBioAZProject(selection ?? "workbench");
              onQuickReadOpen(page);
            }}
            onRoomOpen={onClose}
            onRoomPreload={onRoomPreload}
            roomEntryRef={roomEntryRef}
            onNavigate={scrollToSection}
          />
        )}
      </main>
      {reader && (
        <div className={!worldFocused ? "v9-detail-layer" : undefined} style={{ visibility: selectedProject ? "hidden" : undefined }} aria-hidden={selectedProject ? true : undefined} inert={Boolean(selectedProject)} onClick={(event) => { if (!worldFocused && event.target === event.currentTarget) onQuickReadClose(); }}>
          <QuickReadPage
            pageId={reader}
            educationFolder={educationFolder}
            bioAZProject={bioAZProject}
            onBioAZProjectChange={setBioAZProject}
            backLabel={!worldFocused ? (language === "zh" ? "返回" : "Back") : undefined}
            entries={featuredEntries}
            onBack={onQuickReadClose}
            onNavigate={(page) => { if (page === "education" && quickReadId !== "education") setEducationFolder("zhenru"); onQuickReadOpen(page); }}
            onProjectOpen={openProject}
          />
        </div>
      )}
      {journalArticle && (
        <div className={!worldFocused ? "v9-detail-layer" : undefined} onClick={(event) => { if (!worldFocused && event.target === event.currentTarget) onJournalClose(); }} onKeyDown={(event) => { if (!worldFocused && event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onJournalClose(); } }}>
          <JournalReader
            article={journalArticle}
            origin={journalOrigin}
            backLabel={fromDirectory ? (language === "zh" ? "返回手记目录" : "Back to Journal index") : undefined}
            onBack={onJournalClose}
          />
        </div>
      )}
      {selectedProject && (
        <div className={!worldFocused ? "v9-detail-layer" : undefined} onClick={(event) => { if (!worldFocused && event.target === event.currentTarget) closeProject(); }}>
          <ProjectDetail
            key={selectedProject.id}
            entry={selectedProject}
            detailRef={detailRef}
            onBack={closeProject}
            backLabel={worldFocused ? undefined
              : projectReader === "education" ? (language === "zh" ? "返回教育档案" : "Back to education")
              : projectReader ? (language === "zh" ? "返回快速阅读" : "Back to Quick Read")
              : fromDirectory ? (language === "zh" ? "返回作品目录" : "Back to project index")
              : language === "zh" ? "返回" : "Back"}
            transition={projectTransition}
            origin={projectOrigin}
          />
        </div>
      )}
    </>
  );
}
// End of archive view.
