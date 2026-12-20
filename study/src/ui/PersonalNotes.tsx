import { useEffect, useRef, useState, type RefObject } from "react";
import { personalNotes } from "../data/personalNotes";
import { useLanguage } from "../i18n";
import { tactileFeedback } from "../interaction/tactile";
import { mountManifestInk } from "./manifestInk";
import "./ManifestInk.css";

type Props = {
  rootRef: RefObject<HTMLElement | null>;
  active: boolean;
  reduced: boolean;
  onSkip: () => void;
  onJournalOpen: (id: string, trigger: HTMLButtonElement) => void;
};

const number = (index: number) => String(index + 1).padStart(2, "0");

// On a phone the artwork comes before the column. In a spread they start
// on the same row. Measure the real inset for scrolling and chapter links.
function readingTop(nav: Element, guide: HTMLElement, column: HTMLElement) {
  return nav.getBoundingClientRect().bottom + guide.offsetHeight + column.offsetTop;
}

export function PersonalNotes({ rootRef, active, reduced, onSkip, onJournalOpen }: Props) {
  const { language } = useLanguage();
  const zh = language === "zh";
  const sectionRef = useRef<HTMLElement>(null);
  const guideRef = useRef<HTMLDivElement>(null);
  const columnRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const root = rootRef.current, section = sectionRef.current, guide = guideRef.current;
    const canvas = canvasRef.current, column = columnRef.current;
    const nav = root?.querySelector<HTMLElement>(".nav");
    if (!active || !root || !section || !guide || !nav || !canvas || !column) return;
    const articles = Array.from(column.querySelectorAll("article"));
    let ink: ReturnType<typeof mountManifestInk>;
    let frame = 0, chapter = -1;
    const read = (now: number) => {
      frame = 0;
      const bounds = section.getBoundingClientRect();
      if (bounds.top > root.clientHeight + 80 || bounds.bottom < 0) {
        ink?.destroy();
        ink = undefined;
        return;
      }

      // A chapter stop is exactly where its heading lands on a numbered tap.
      // Interpolate between those stops, allowing for different text lengths.
      const top = readingTop(nav, guide, column);
      const pages = articles.map(article => article.getBoundingClientRect());
      const last = pages.length - 1;
      let i = 0;
      while (i < last && pages[i].bottom <= top) i++;
      const page = pages[i];
      const progress = (top - page.top) / Math.max(1, page.height);
      const next = progress > .56 && i < last ? i + 1 : i;
      if (chapter !== next) {
        chapter = next;
        setCurrent(next);
      }
      ink ??= mountManifestInk(canvas, reduced);
      ink?.seek(reduced ? next : i + progress, now);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(read); };
    const observer = new ResizeObserver(() => {
      section.style.setProperty("--notes-top", nav.offsetHeight + "px");
      schedule();
    });
    [nav, root, section, guide, ...articles].forEach(element => observer.observe(element));
    root.addEventListener("scroll", schedule, { passive: true });
    schedule();
    return () => {
      root.removeEventListener("scroll", schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
      ink?.destroy();
    };
  }, [rootRef, active, reduced, language]);

  const turnTo = (index: number) => {
    const root = rootRef.current, guide = guideRef.current, column = columnRef.current;
    const article = column?.querySelectorAll("article")[index];
    const nav = root?.querySelector(".nav");
    if (!root || !guide || !column || !article || !nav) return;
    const delta = article.getBoundingClientRect().top - readingTop(nav, guide, column);
    tactileFeedback("paper");
    root.scrollBy({ top: delta, behavior: reduced || Math.abs(delta) > root.clientHeight * 1.6 ? "instant" : "smooth" });
  };

  return (
    <section ref={sectionRef} id="manifesto" className="reading-sequence"
      aria-label={zh ? "关于 AI 与人的七则手记" : "Seven notes on AI and people"}>
      <div ref={guideRef} className="manifest-sticky reading-guide" data-shot={current}>
        <div className="wrap">
          <div className="reading-steps" role="group" aria-label={zh ? "手记章节" : "Chapters"}>
            {personalNotes.map(({ topic, title }, i) => (
              <button key={topic.en} className="cine-dot" type="button" data-cue={topic[language]} data-cursor="nav"
                aria-label={`${number(i)} / ${topic[language]} · ${title[language]}`}
                aria-controls={`reflection-${i}`} aria-current={i === current ? "step" : undefined}
                onClick={() => turnTo(i)}>{number(i)}</button>
            ))}
          </div>
          <button className="cine-skip" type="button" data-cursor="link" onClick={onSkip}
            aria-label={zh ? "到页尾" : "Skip to the footer"}>
            <span>{zh ? "到页尾" : "To the footer"}</span><span aria-hidden="true">↓</span>
          </button>
        </div>
      </div>
      <div className="wrap reading-spread">
        <div className="reflection-stage" aria-hidden="true">
          <canvas ref={canvasRef} className="reflection-print" />
        </div>
        <div ref={columnRef} className="reading-column">
          {personalNotes.map(({ topic, title, body }, i) => {
            // The English opening of Learning spans two paragraphs.
            const lead = 1 + body[language].length - Math.min(body.zh.length, body.en.length);
            const paragraphs = body[language];
            return (
              <article key={topic.en} id={`reflection-${i}`} aria-labelledby={`note-title-${i}`} data-reading>
                <div className="note-heading">
                  <div className="note-topic">
                    <span>{number(i)} / {topic[language]}</span>
                    {zh && <span lang="en"><span className="topic-divider"> · </span>{topic.en}</span>}
                  </div>
                </div>
                <h2 id={`note-title-${i}`}>{title[language]}</h2>
                <div className="note-passages">
                  <div data-reading>{paragraphs.slice(0, lead).map((text, j) => <p key={j}>{text}</p>)}</div>
                  {paragraphs.slice(lead).map((text, j) => <p key={j} data-reading>{text}</p>)}
                </div>
                {i === personalNotes.length - 1 && (
                  <button className="cine-journal" data-cursor="link" type="button" data-reading
                    onClick={event => { tactileFeedback("paper"); onJournalOpen("humanism-in-ai", event.currentTarget); }}>
                    {zh ? "阅读我的人本设计手记" : "Read my notes on designing for people"} <span aria-hidden="true">↗</span>
                  </button>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
