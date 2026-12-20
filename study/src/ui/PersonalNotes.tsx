import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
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

// A slot is a short stretch of native scroll, shared across translations.
// Learning's opening is one paragraph in Chinese and two in English.
const spans = personalNotes.map(({ body }) => Math.max(body.zh.length, body.en.length));
const starts = spans.map((_, i) => spans.slice(0, i).reduce((sum, n) => sum + n, 0));
const slotCount = spans.reduce((sum, span) => sum + span, 0);

function at(position: number, language: "en" | "zh") {
  const chapter = starts.findLastIndex(start => start <= position);
  const count = personalNotes[chapter].body[language].length;
  const paragraph = Math.max(0, Math.floor(position) - starts[chapter] - (spans[chapter] - count));
  return { chapter, paragraph };
}

// Keep a recognizable composition while a paragraph is being read. The
// larger movement between two compositions straddles the chapter boundary.
function composition(position: number) {
  const transition = .72;
  for (let i = 1; i < starts.length; i++) {
    const distance = position - starts[i];
    if (distance < -transition) return i - 1;
    if (distance < transition) return i - .5 + distance / (transition * 2);
  }
  return starts.length - 1;
}

export function PersonalNotes({ rootRef, active, reduced, onSkip, onJournalOpen }: Props) {
  const { language } = useLanguage();
  const zh = language === "zh";
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [slot, setSlot] = useState(0);
  const { chapter, paragraph } = at(slot, language);
  const note = personalNotes[chapter];

  useEffect(() => {
    const root = rootRef.current, section = sectionRef.current;
    const stage = stageRef.current, canvas = canvasRef.current;
    const nav = root?.querySelector<HTMLElement>(".nav");
    if (!active || !root || !section || !stage || !canvas || !nav) return;
    let ink: ReturnType<typeof mountManifestInk>;
    let frame = 0, last = -1;
    const read = (now: number) => {
      frame = 0;
      const bounds = section.getBoundingClientRect();
      if (bounds.top > root.clientHeight + 80 || bounds.bottom < 0) {
        ink?.destroy();
        ink = undefined;
        return;
      }
      const range = Math.max(1, bounds.height - stage.offsetHeight);
      const start = root.getBoundingClientRect().top + nav.offsetHeight;
      const position = Math.max(0, Math.min(slotCount - .001, (start - bounds.top) * slotCount / range));
      const index = Math.floor(position);
      if (index !== last) {
        stage.dataset.direction = last > index ? "up" : "down";
        last = index;
        setSlot(index);
      }
      ink ??= mountManifestInk(canvas, stage, reduced);
      const pose = composition(position);
      ink?.seek(reduced ? Math.round(pose) : pose, reduced ? 0 : position, now);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(read); };
    const observer = new ResizeObserver(() => {
      const header = nav.offsetHeight;
      section.style.setProperty("--notes-top", header + "px");
      section.style.setProperty("--sheet", Math.max(0, root.clientHeight - header) + "px");
      schedule();
    });
    [nav, root, section, stage].forEach(el => observer.observe(el));
    root.addEventListener("scroll", schedule, { passive: true });
    schedule();
    return () => {
      root.removeEventListener("scroll", schedule);
      observer.disconnect();
      cancelAnimationFrame(frame);
      ink?.destroy();
    };
  }, [rootRef, active, reduced, language]);

  function moveTo(index: number) {
    const root = rootRef.current, section = sectionRef.current, stage = stageRef.current;
    const nav = root?.querySelector<HTMLElement>(".nav");
    if (!root || !section || !stage || !nav) return;
    const bounds = section.getBoundingClientRect();
    const start = bounds.top - root.getBoundingClientRect().top - nav.offsetHeight;
    const delta = start + (bounds.height - stage.offsetHeight) * (index + .62) / slotCount;
    tactileFeedback("paper");
    root.scrollBy({ top: delta, behavior: reduced || Math.abs(delta) > root.clientHeight * 1.5 ? "instant" : "smooth" });
  }

  return (
    <section ref={sectionRef} id="manifesto" className="reading-sequence"
      style={{ "--slots": slotCount } as CSSProperties}
      aria-label={zh ? "关于 AI 与人的七则手记" : "Seven notes on AI and people"}>
      <div ref={stageRef} className="manifest-sticky" data-shot={chapter} data-paragraph={paragraph}>
        <canvas ref={canvasRef} className="reflection-print" aria-hidden="true" />
        <div className="note-guide">
          <span className="note-topic">{number(chapter)} / {note.topic[language]}
            {zh && <span lang="en"> · {note.topic.en}</span>}
          </span>
          <button className="cine-skip" type="button" data-cursor="link" onClick={onSkip}>
            {zh ? "到页尾" : "To the footer"}<span className="cine-skip__arrow" aria-hidden="true">↓</span>
          </button>
        </div>
        {personalNotes.map(({ topic, title, body }, i) => (
          <article key={topic.en} id={`reflection-${i}`} className="note-copy"
            aria-labelledby={`note-title-${i}`} data-current={chapter === i || undefined}>
            <h2 id={`note-title-${i}`}>{title[language]}</h2>
            <div className="note-passages">
              {body[language].map((text, j) => (
                <div className="reflection-passage" key={j} data-current={chapter === i && paragraph === j || undefined}>
                  <p>{text}</p>
                  {i === personalNotes.length - 1 && j === body[language].length - 1 && (
                    <button className="cine-journal" type="button" data-cursor="link"
                      tabIndex={chapter === i && paragraph === j ? 0 : -1}
                      onClick={event => { tactileFeedback("paper"); onJournalOpen("humanism-in-ai", event.currentTarget); }}>
                      {zh ? "阅读我的人本设计手记" : "Read my notes on designing for people"} <span aria-hidden="true">↗</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </article>
        ))}
        <div className="reading-steps" role="group" aria-label={zh ? "手记章节" : "Chapters"}
          style={{ "--read": (paragraph + 1) / note.body[language].length * 100 + "%" } as CSSProperties}>
          {personalNotes.map(({ topic, title }, i) => (
            <button key={topic.en} className="cine-dot" type="button" data-cursor="nav"
              aria-label={`${number(i)} / ${topic[language]} · ${title[language]}`}
              aria-controls={`reflection-${i}`} aria-current={i === chapter ? "step" : undefined}
              data-cue={topic[language]} onClick={() => moveTo(starts[i])} />
          ))}
        </div>
      </div>
    </section>
  );
}
