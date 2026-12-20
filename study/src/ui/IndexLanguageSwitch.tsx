import { useEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { createPortal, flushSync } from "react-dom";
import { HEART_PETAL } from "../data/heartPalette";
import { useLanguage, type Language } from "../i18n";
import { tactileFeedback } from "../interaction/tactile";
import { LanguageSwitch } from "./LanguageSwitch";
import "./IndexLanguageSwitch.css";

// Use the first visible reading passage as an anchor, even if the two
// languages split that passage into different numbers of paragraphs.
function rememberPlace(root: HTMLElement | null) {
  if (!root) return;
  const end = root.scrollHeight - root.clientHeight - root.scrollTop < 1;
  let line = root.getBoundingClientRect().top + root.clientHeight * .36;
  const chapters = root.querySelectorAll<HTMLElement>(".v9-page > section[id], .v9-page > footer[id], .v9-page .record[id]");
  const chapter = Array.from(chapters).reverse().find(el => el.getBoundingClientRect().top <= line);
  // The pinned print takes up part of the reading area on a narrow screen.
  if (chapter?.id === "manifesto" && chapter.querySelector<HTMLElement>(".reading-column")?.offsetTop) {
    const field = chapter.querySelector(".reflection-stage");
    if (field) line = Math.max(line, field.getBoundingClientRect().bottom + 16);
  }
  const passages = chapter?.querySelectorAll<HTMLElement>("[data-reading]");
  const anchor = passages && Array.from(passages).reverse().find(el => el.getBoundingClientRect().top <= line);
  const place = anchor ?? chapter;
  const before = place?.getBoundingClientRect().top;
  const align = () => {
    if (end) root.scrollTo({ top: root.scrollHeight, behavior: "instant" });
    else if (place?.isConnected && before !== undefined) {
      const shift = place.getBoundingClientRect().top - before;
      if (Math.abs(shift) >= .5) root.scrollBy({ top: shift, behavior: "instant" });
    }
  };
  return () => {
    align();
    const top = root.scrollTop;
    // The language attribute and type metrics can settle one layout later.
    // Respect a reader who has already started scrolling again.
    requestAnimationFrame(() => {
      if (root.isConnected && root.scrollTop === top) align();
    });
  };
}

function PaintBrush() {
  return <>
    <div className="language-swash" style={{ "--wet-ink": `linear-gradient(${HEART_PETAL.join(",")})` } as CSSProperties}>
      <i />
    </div>
    <div className="language-brush">
      <svg viewBox="0 0 64 140" focusable="false"><use href="#v9-language-brush" /></svg>
    </div>
  </>;
}

type Stroke = "waiting" | "painting" | "fallback";

export function IndexLanguageSwitch({ rootRef, reduced }: { rootRef: RefObject<HTMLElement | null>; reduced: boolean }) {
  const { language, setLanguage } = useLanguage();
  const [stroke, setStroke] = useState<Stroke | null>(null);
  const pending = useRef<{ finish: () => void; cancel: () => void } | null>(null);
  useEffect(() => () => pending.current?.cancel(), []);
  useEffect(() => { if (reduced) pending.current?.finish(); }, [reduced]);

  const paint = (next: Language) => {
    pending.current?.finish();
    const change = (pass: Stroke | null, locale = next) => {
      const restore = rememberPlace(rootRef.current);
      flushSync(() => {
        setStroke(pass);
        setLanguage(locale);
      });
      restore?.();
    };
    tactileFeedback("paper");
    if (reduced || !CSS.supports("translate", "0 0") || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      change(null);
      return;
    }

    const tip = rootRef.current?.querySelector(".language-switch__brush")?.getBoundingClientRect();
    const style = document.documentElement.style;
    if (tip) {
      // The snapshot's pseudo-elements inherit from the document root.
      style.setProperty("--ink-start-x", `${tip.left + tip.width / 2}px`);
      style.setProperty("--ink-start-y", `${tip.bottom - 3}px`);
    }

    let transition: ViewTransition | undefined;
    let applied = false;
    const events = new AbortController();
    const cancel = () => {
      events.abort();
      clearTimeout(safety);
      transition?.skipTransition();
      style.removeProperty("--ink-start-x");
      style.removeProperty("--ink-start-y");
      pending.current = null;
    };
    const finish = () => {
      if (pending.current?.finish !== finish) return;
      cancel();
      if (applied) setStroke(null);
      else change(null);
    };
    const apply = (pass: Stroke) => {
      if (pending.current?.finish !== finish) return;
      applied = true;
      change(pass);
    };

    // Never trap the reader behind a snapshot on a second tap or a scroll.
    const options = { passive: true, capture: true, signal: events.signal };
    for (const event of ["keydown", "wheel", "touchmove", "resize"]) {
      window.addEventListener(event, finish, options);
    }
    // A view transition retargets taps to <html>. Honour a second click on
    // the language control without replaying taps on any other content.
    window.addEventListener("click", event => {
      if (event.target !== document.documentElement) return;
      const button = rootRef.current?.querySelector(".language-switch__toggle")?.getBoundingClientRect();
      if (button && event.clientX >= button.left && event.clientX <= button.right
        && event.clientY >= button.top && event.clientY <= button.bottom) {
        cancel();
        change(null, language);
      } else finish();
    }, options);
    // Leave room for the 1.12s pass plus snapshot capture on slower phones.
    const safety = window.setTimeout(finish, 2100);
    pending.current = { finish, cancel };
    if (!document.startViewTransition) {
      // Older webviews get the new type immediately and the same brush above it.
      apply("fallback");
      return;
    }
    flushSync(() => setStroke("waiting"));
    transition = document.startViewTransition(() => apply("painting"));
    const release = () => flushSync(finish);
    // Switching tabs can abort the snapshot before the animation starts.
    transition.ready.catch(release);
    transition.finished.then(release, release);
  };

  return <>
    <LanguageSwitch mode="toggle" className="v9-language" onLanguageChange={paint} />
    {stroke && createPortal(
      <div className="v9-language-wipe" data-pass={stroke} aria-hidden="true"
        onAnimationEnd={event => {
          if (stroke === "fallback" && event.animationName === "ink-sweep") pending.current?.finish();
        }}>
        {stroke !== "waiting" && <PaintBrush />}
      </div>, document.body,
    )}
  </>;
}
