import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n";
import { tactileFeedback } from "../interaction/tactile";

export function NamePortrait() {
  const { language } = useLanguage();
  const zh = language === "zh";
  const trigger = useRef<HTMLButtonElement>(null);
  const [visible, setVisible] = useState(false);
  const mouse = useRef(false);

  useEffect(() => {
    if (!visible) return;
    const dismiss = (event: PointerEvent) => {
      if (!trigger.current?.contains(event.target as Node)) setVisible(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setVisible(false);
    };
    document.addEventListener("pointerdown", dismiss, true);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss, true);
      document.removeEventListener("keydown", escape);
    };
  }, [visible]);

  return (
    <h1 id="desk-name">
      <button ref={trigger} className="name-portrait" type="button" data-cursor="link"
        aria-label={zh ? "王心蕊 · Olivia Wong，手绘自画像" : "Olivia Wong · 王心蕊, hand-drawn self-portrait"}
        aria-pressed={visible}
        onPointerEnter={event => {
          if (event.pointerType === "mouse") { mouse.current = true; setVisible(true); }
        }}
        onPointerLeave={event => {
          if (event.pointerType === "mouse") { mouse.current = false; setVisible(false); }
        }}
        onBlur={() => setVisible(false)}
        onClick={event => {
          tactileFeedback("tick");
          setVisible(value => mouse.current && event.detail > 0 ? true : !value);
        }}>
        <span lang={zh ? "zh-CN" : "en"}>{zh ? "王心蕊" : "Olivia Wong"}</span>
        <span className="name-portrait__margin">
          <span className="name-portrait__signature" lang={zh ? "en" : "zh-CN"}>
            {zh ? "Olivia Wong" : "王心蕊"}
            <svg viewBox="0 0 108 11" preserveAspectRatio="none" aria-hidden="true">
              <path d="M2 7Q43 .2 106 4M21 10Q46 5 85 7" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
          </span>
          <img width="200" height="200" src="/visuals/olivia-self-portrait.png"
            alt={zh ? "王心蕊的手绘自画像" : "Olivia’s self-portrait"} draggable={false} />
        </span>
      </button>
    </h1>
  );
}
