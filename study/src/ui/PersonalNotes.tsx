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

// A single print follows the reader on desktop. On small screens, drawings
// live in their own margins so that even a short landscape view can scroll.
function NotePrint({ scene, reduced, inline }: { scene: number; reduced: boolean; inline?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ink = useRef<ReturnType<typeof mountManifestInk>>(undefined);
  const target = useRef(scene);
  useEffect(() => {
    target.current = scene;
    ink.current?.turnTo(scene);
  }, [scene]);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const release = () => {
      ink.current?.destroy();
      ink.current = undefined;
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && canvas.clientWidth) {
        ink.current ??= mountManifestInk(canvas, target.current, reduced);
      } else release();
    }, { rootMargin: "160px 0px" });
    observer.observe(canvas);
    return () => { observer.disconnect(); release(); };
  }, [reduced]);
  return <canvas ref={canvasRef} className={inline ? "reflection-print-inline" : "reflection-print"} aria-hidden="true" />;
}

export function PersonalNotes({ rootRef, active, reduced, onSkip, onJournalOpen }: Props) {
  const { language } = useLanguage();
  const zh = language === "zh";
  const sectionRef = useRef<HTMLElement>(null);
  const guideRef = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const root = rootRef.current, section = sectionRef.current, guide = guideRef.current;
    const nav = root?.querySelector<HTMLElement>(".nav");
    if (!active || !root || !section || !guide || !nav) return;
    const articles = Array.from(section.querySelectorAll<HTMLElement>("article"));
    let frame = 0;
    const read = () => {
      frame = 0;
      const bounds = section.getBoundingClientRect();
      if (bounds.top > root.clientHeight || bounds.bottom < 0) return;
      const start = nav.getBoundingClientRect().bottom + guide.offsetHeight;
      const line = start + (root.clientHeight - start) * .34;
      const index = articles.findIndex(article => article.getBoundingClientRect().bottom > line);
      setCurrent(index === -1 ? articles.length - 1 : index);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(read); };
    const observer = new ResizeObserver(() => {
      section.style.setProperty("--notes-top", nav.offsetHeight + "px");
      schedule();
    });
    observer.observe(nav);
    observer.observe(section);
    observer.observe(root);
    root.addEventListener("scroll", schedule, { passive: true });
    schedule();
    return () => {
      root.removeEventListener("scroll", schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [rootRef, active, language]);

  const turnTo = (index: number) => {
    const root = rootRef.current, guide = guideRef.current;
    const article = sectionRef.current?.querySelectorAll("article")[index];
    const nav = root?.querySelector(".nav");
    if (!root || !guide || !article || !nav) return;
    const delta = article.getBoundingClientRect().top - nav.getBoundingClientRect().bottom - guide.offsetHeight;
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
        <div className="reading-column">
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
                  <NotePrint inline scene={i} reduced={reduced} />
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
        <NotePrint scene={current} reduced={reduced} />
      </div>
    </section>
  );
}
