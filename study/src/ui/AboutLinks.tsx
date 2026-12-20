import { useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import type { ArchiveEntry } from "../data/library";
import type { JournalArticle } from "../data/journal";
import { GITHUB_USER } from "../data/links";
import { projectText, useLanguage } from "../i18n";
import "./AboutLinks.css";

type Props = {
  projects: readonly ArchiveEntry[];
  articles: readonly JournalArticle[];
  children: ReactNode;
};

function Preview({ href, projects, articles }: Omit<Props, "children"> & { href: string }) {
  const { language, copy } = useLanguage();
  if (href === "#works") {
    const work = projects.find(item => item.id === "bioaz-agent-workbench") ?? projects[0];
    if (!work) return null;
    const { title, summary } = projectText(work, language);
    return <>
      <img src={work.id === "bioaz-agent-workbench" ? "/visuals/selected-works/bioaz-cutout.png" : work.cover} alt="" />
      <div><small>{copy.selectedWorks}</small><strong>{title}</strong>{summary}</div>
    </>;
  }
  if (href === "#journal") {
    const entry = articles[0];
    if (!entry) return null;
    return <>
      <svg aria-hidden="true" viewBox="0 0 74 80" stroke="#935553" strokeWidth="1.6" strokeLinejoin="round" fill="none">
        <g transform="rotate(-8 37 40)">
          <path fill="#fff9ec" d="M10 11Q25 7 37 15Q51 10 64 13V67Q49 64 37 69Q23 62 10 66Z"/>
          <path d="M37 15V69M16 24Q25 22 31 26M16 32Q23 30 31 34M16 40Q23 38 31 42M16 48Q23 46 27 49M43 28Q49 25 58 26M43 36Q49 33 58 34M43 44L53 42"/>
          <path fill="#db9384" d="M47 12V26L51 22L55 25V12Z"/>
        </g>
      </svg>
      <div><small>{language === "zh" ? "手记" : "Journal"}</small><strong>{entry.title[language]}</strong>{(entry.pullQuote ?? entry.summary)[language]}</div>
    </>;
  }
  const prefix = "https://github.com/" + GITHUB_USER + "/";
  const repos = projects.map(item => item.links.find(link => link.url.startsWith(prefix))?.url.slice(prefix.length)).filter(Boolean).slice(0, 3);
  return <>
    <svg aria-hidden="true" viewBox="0 0 74 80" stroke="#476682" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <g transform="rotate(5 37 40)">
        <rect x="7" y="15" width="60" height="49" rx="5" fill="#fffaf1"/>
        <path d="M7 26H67M14 21h1m5 0h1m5 0h1M20 37l8 7-8 7M35 51h14" />
      </g>
    </svg>
    <div><small>GitHub</small><strong>@{GITHUB_USER}</strong><code>{repos.join("\n")}</code></div>
  </>;
}

// One tooltip for the paragraph lets adjacent links swap previews without overlap.
export function AboutLinks({ projects, articles, children }: Props) {
  const [anchor, setAnchor] = useState<HTMLAnchorElement | null>(null);
  const id = useId();
  const tip = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(undefined);
  const hide = () => {
    window.clearTimeout(timer.current);
    setAnchor(null);
  };
  const leave = () => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(hide, 170);
  };
  const show = (target: EventTarget) => {
    if (!(target instanceof HTMLAnchorElement)) return;
    window.clearTimeout(timer.current);
    setAnchor(target);
  };
  useLayoutEffect(() => () => window.clearTimeout(timer.current), []);

  useLayoutEffect(() => {
    const el = tip.current;
    if (!anchor || !el) return;
    const paragraph = anchor.closest(".intro");
    if (!paragraph) return;
    const heading = paragraph.previousElementSibling;
    const contact = paragraph.nextElementSibling?.querySelector("a:last-of-type");
    const nav = paragraph.closest(".archive--v9")?.querySelector(".nav");
    const position = () => {
      const a = anchor.getBoundingClientRect();
      const p = paragraph.getBoundingClientRect();
      const edge = 12;
      const safeTop = (nav?.getBoundingClientRect().bottom ?? 0) + edge;
      const rightLimit = innerWidth - el.offsetWidth - edge;
      let left = Math.max(edge, Math.min(rightLimit, a.left + (a.width - el.offsetWidth) / 2));

      // Keep adjacent previews on the same side, independent of text length.
      const introTop = heading?.getBoundingClientRect().top ?? p.top;
      const icons = contact?.getBoundingClientRect();
      const roomAbove = introTop - safeTop;
      const besideIcons = !icons || icons.right + edge <= rightLimit;
      const below = (besideIcons ? p.bottom : icons.bottom) + edge;
      const roomBelow = innerHeight - below;
      let top: number;
      if (roomAbove >= roomBelow && roomAbove >= el.offsetHeight + edge) {
        top = introTop - el.offsetHeight - edge;
      } else if (roomBelow >= el.offsetHeight + edge) {
        top = below;
        if (icons && besideIcons) left = Math.max(left, icons.right + edge);
      } else {
        // A short landscape viewport may only have room next to this line.
        const up = a.top - edge - el.offsetHeight;
        const near = a.top - safeTop > innerHeight - a.bottom ? a.top - edge - el.offsetHeight : a.bottom + edge;
        top = up >= safeTop ? up : Math.max(edge, Math.min(near, innerHeight - el.offsetHeight - edge));
      }
      el.style.left = Math.round(left) + "px";
      el.style.top = Math.round(top) + "px";
      el.style.setProperty("--pin", (a.left + a.width / 2 - left) + "px");
      el.dataset.side = top > a.top ? "below" : "above";
    };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") setAnchor(null); };
    const close = () => setAnchor(null);
    const scroll = () => {
      // Keyboard focus may scroll the index before its initial paint.
      const rect = anchor.getBoundingClientRect();
      if (anchor.matches(":focus-visible") && rect.top >= 0 && rect.bottom <= innerHeight) position();
      else close();
    };
    anchor.setAttribute("aria-describedby", id);
    position();
    const observer = new ResizeObserver(position);
    observer.observe(el);
    window.addEventListener("keydown", escape);
    window.addEventListener("resize", position);
    window.addEventListener("scroll", scroll, true);
    window.addEventListener("blur", close);
    return () => {
      anchor.removeAttribute("aria-describedby");
      observer.disconnect();
      window.removeEventListener("keydown", escape);
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", scroll, true);
      window.removeEventListener("blur", close);
    };
  }, [anchor, id]);

  return <>
    <div className="intro"
      onPointerOver={e => { if (e.pointerType !== "touch") show(e.target); }}
      onPointerOut={e => { if (e.target instanceof HTMLAnchorElement) leave(); }}
      onFocus={e => { if (e.target.matches(":focus-visible")) show(e.target); }}
      onClick={hide} onBlur={hide}>{children}</div>
    {anchor && createPortal(
      <div className="about-glimpse" ref={tip} id={id} role="tooltip"
        onPointerEnter={() => window.clearTimeout(timer.current)} onPointerLeave={leave}>
        <Preview href={anchor.getAttribute("href") ?? ""} projects={projects} articles={articles} />
      </div>, document.body)}
  </>;
}
