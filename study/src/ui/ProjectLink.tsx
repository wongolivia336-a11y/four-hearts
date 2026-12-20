import { useLayoutEffect, useRef, useState, type ComponentPropsWithoutRef } from "react";
import { createPortal } from "react-dom";
import { projects } from "../data/macSites";
import { projectText } from "../i18n";
import { useReaderState } from "./useReaderState";
import "./ProjectLink.css";

// Only embed the exact public demos in our catalogue. Source code, articles,
// downloads and modified clicks keep the browser's usual link behaviour.
const demos = new Map(projects.flatMap(({ entry, sites }) =>
  sites.map(({ url, index }) => [url, { entry, index }] as const)
));

// The 3D Mac uses a separate React root. Route it and the Index through
// one viewer, even when the same URL occurs in several files on the page.
let openDemo: ((url: string) => void) | undefined;

export function ProjectLink({ href, onClick, ...props }: ComponentPropsWithoutRef<"a">) {
  if (!href || !demos.has(href)) return <a {...props} href={href} onClick={onClick} />;

  return <a {...props} href={href} aria-haspopup="dialog" onClick={event => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey || !window.HTMLDialogElement?.prototype.showModal || !openDemo) return;
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    openDemo(href);
  }} />;
}

export function ProjectPreviewHost() {
  const [url, select] = useReaderState<string>("demo");
  useLayoutEffect(() => {
    openDemo = select;
    return () => { openDemo = undefined; };
  }, [select]);

  return url && demos.has(url)
    ? createPortal(<ProjectPreview key={url} url={url} dismiss={() => select(null)} />, document.body)
    : null;
}

function ProjectPreview({ url, dismiss }: { url: string; dismiss: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [revision, setRevision] = useState(0);
  const [loading, setLoading] = useState(true);
  const { entry, index } = demos.get(url)!;
  const zh = document.documentElement.lang.startsWith("zh");
  const text = projectText(entry, zh ? "zh" : "en");
  const title = index ? text.title + " · " + text.links[index] : text.title;

  useLayoutEffect(() => {
    const modal = dialog.current!;
    document.querySelectorAll<HTMLVideoElement>(".edition-film video").forEach(video => video.pause());
    modal.showModal();
    return () => modal.close();
  }, []);

  function back() {
    if (!dialog.current?.open) return;
    dialog.current.close();
    dismiss();
  }

  return (
    <dialog className="project-preview" ref={dialog} aria-label={title}
      onCancel={event => { event.preventDefault(); event.stopPropagation(); back(); }}
      onKeyDown={event => event.stopPropagation()}
      onClick={event => event.stopPropagation()}
      onPointerDown={event => event.stopPropagation()}>
      <header>
        <button type="button" onClick={back}>← {zh ? "返回" : "Back"}</button>
        <strong title={title}>{title}</strong>
        <button type="button" aria-label={zh ? "重新载入" : "Reload"} onClick={() => {
          setLoading(true);
          setRevision(n => n + 1);
        }}>↻</button>
        <a href={url} target="_blank" rel="noopener noreferrer">{zh ? "新窗口" : "New tab"} ↗</a>
      </header>
      <div className="project-preview__page">
        {loading && <div role="status">{zh ? "正在打开" : "Opening"} {url.startsWith("/") ? "" : new URL(url).hostname}…</div>}
        <iframe key={revision} title={title} src={url} allowFullScreen={!!entry.screening} referrerPolicy="no-referrer"
          sandbox={url.startsWith("/") ? undefined : "allow-scripts allow-same-origin allow-forms allow-popups"}
          onLoad={() => setLoading(false)} />
      </div>
    </dialog>
  );
}
