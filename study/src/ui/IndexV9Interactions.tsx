import { tactileFeedback } from "../interaction/tactile";
import { useLanguage } from "../i18n";
import { useEffect, useLayoutEffect, useId, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from "react";

export type IndexSectionKind = "works" | "journal" | "experience" | "education";

export function IndexSectionAction({
  kind,
  label,
  onClick,
  buttonRef,
}: {
  kind: IndexSectionKind;
  label: string;
  onClick: () => void;
  buttonRef?: RefObject<HTMLButtonElement | null>;
}) {
  const { language } = useLanguage();
  const directory = kind === "works" || kind === "journal";
  const caption = directory
    ? (language === "zh" ? "目录" : "Index")
    : (language === "zh" ? "档案" : "Archive");
  return (
    <button
      className="v9-section-action"
      ref={buttonRef}
      data-kind={kind}
      type="button"
      data-cursor="link"
      aria-label={label}
      aria-haspopup="dialog"
      title={label}
      onClick={() => { tactileFeedback("paper"); onClick(); }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        {kind === "works" && <>
          <rect x="4.5" y="4.5" width="5.2" height="5.2" rx=".8" />
          <rect x="14.3" y="4.5" width="5.2" height="5.2" rx=".8" />
          <rect x="4.5" y="14.3" width="5.2" height="5.2" rx=".8" />
          <rect x="14.3" y="14.3" width="5.2" height="5.2" rx=".8" />
        </>}
        {kind === "journal" && <path d="M7 4.5h7l4 4v11H7zM14 4.8v4h4M10 12h5M10 15h5" />}
        {kind === "experience" && <path d="M8.5 4.5h7M12 4.5v3M6.2 8h11.6v11.5H6.2zM9 11h6M9 14h4" />}
        {kind === "education" && <path d="M4.5 8V5.8h7l2 2.2h6v11H4.5zM4.8 10h14.4" />}
      </svg>
      <span>{caption}</span>
    </button>
  );
}

export function IndexFooterClover({ label, children }: { label: string; children: ReactNode }) {
  const [turning, setTurning] = useState(false);
  const [spark, setSpark] = useState(0);
  const resetRef = useRef<number | null>(null);

  useEffect(() => () => {
    if (resetRef.current !== null) window.clearTimeout(resetRef.current);
  }, []);

  const turn = () => {
    tactileFeedback("tick");
    setSpark((value) => value + 1);
    setTurning(true);
    if (resetRef.current !== null) window.clearTimeout(resetRef.current);
    resetRef.current = window.setTimeout(() => setTurning(false), 820);
  };

  return (
    <button
      className={`v9-footer-clover${turning ? " is-turning" : ""}`}
      type="button"
      data-cursor="clover"
      style={{ "--footer-turn": `${(spark % 4) * 90}deg` } as CSSProperties}
      aria-label={label}
      title={label}
      onClick={turn}
    >
      <span key={`art-${spark}`} className="v9-footer-clover__art">{children}</span>
      {spark > 0 && <span key={`sparks-${spark}`} className="v9-footer-clover__sparks" aria-hidden="true"><i /><i /><i /><i /></span>}
    </button>
  );
}

export function IndexDialog({
  open,
  eyebrow,
  title,
  closeLabel,
  onClose,
  children,
}: {
  open: boolean;
  eyebrow?: string;
  title: string;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className="v9-index-dialog"
      aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section className="v9-index-dialog__sheet">
        <header className="v9-index-dialog__header">
          <div>
            {eyebrow && <span className="v9-index-dialog__eyebrow">{eyebrow}</span>}
            <h2 id={titleId}>{title}</h2>
          </div>
          <button className="v9-index-dialog__close" type="button" data-cursor="link" aria-label={closeLabel} title={closeLabel} onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="m6.5 6.5 11 11m0-11-11 11" /></svg>
          </button>
        </header>
        <div className="v9-index-dialog__content">{children}</div>
      </section>
    </dialog>
  );
}
