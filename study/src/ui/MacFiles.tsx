import { ProjectLink } from "./ProjectLink";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { ProjectDetail } from "./Archive";
import { projectText, useLanguage } from "../i18n";
import type { ArchiveEntry } from "../data/library";
import { projects, siteCount, repositoryCount, type FileView } from "../data/macSites";
import { onMacFileOpen } from "../interaction/macFile";
import { useReaderState } from "./useReaderState";

/** Keep the room mounted and restore focus to the same file or board button. */
export function RoomProjectDialog({ entry, backLabel, onBack, listLabel, children }: {
  entry: ArchiveEntry | undefined;
  backLabel: string;
  onBack: () => void;
  listLabel?: string;
  children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const detail = useRef<HTMLElement>(null);
  const lastFile = useRef<string | null>(null);
  useLayoutEffect(() => {
    const modal = dialog.current!;
    modal.showModal();
    return () => modal.close();
  }, []);

  // A list and its file share one modal so that restoring both on reload
  // cannot put an invisible dialog in front of the project.
  useLayoutEffect(() => {
    if (entry) {
      lastFile.current = entry.id;
      detail.current?.focus({ preventScroll: true });
    } else if (lastFile.current) {
      const row = dialog.current?.querySelector<HTMLButtonElement>(`[data-mac-file="${lastFile.current}"]`);
      row?.focus({ preventScroll: true });
      row?.scrollIntoView({ block: "nearest", behavior: "instant" });
      lastFile.current = null;
    }
  }, [entry]);

  return (
    <dialog ref={dialog} className="mac-files" aria-labelledby={entry ? "project-detail-title" : undefined}
      aria-label={entry ? undefined : listLabel}
      onKeyDown={(event) => event.stopPropagation()}
      onClick={event => { if (event.target === event.currentTarget) onBack(); }}
      onCancel={(event) => { event.preventDefault(); onBack(); }}>
      {children}
      {entry && <div className="v9-detail-layer" onClick={(event) => {
        if (event.target === event.currentTarget) onBack();
      }}>
        <ProjectDetail entry={entry} detailRef={detail} transition="entered" origin={{ x: 0, y: 0 }}
          backLabel={backLabel} onBack={onBack} />
      </div>}
    </dialog>
  );
}

/** Same files as the CRT, readable without zooming a small projected screen. */
export function MacFiles({ paper = false }: { paper?: boolean }) {
  const { language } = useLanguage();
  const zh = language === "zh";
  const list = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [view, setView] = useReaderState<FileView>("macList");
  const [file, setFile] = useReaderState<string>("macFile");
  const entry = projects.find(item => item.entry.id === file)?.entry;
  const listOpen = view !== null;
  const isOpen = listOpen || Boolean(entry);
  const wasOpen = useRef(false);
  const label = zh ? "电脑里的作品" : "Projects on this Mac";
  const backToMac = zh ? "返回电脑" : "Back to Mac";

  useLayoutEffect(() => {
    if (!paper) return onMacFileOpen(item => setFile(item.id));
  }, [paper, setFile]);

  // After a refresh there may be no original icon for the dialog to focus.
  useLayoutEffect(() => {
    if (wasOpen.current && !isOpen && document.activeElement === document.body) {
      trigger.current?.focus({ preventScroll: true });
    }
    wasOpen.current = isOpen;
  }, [isOpen]);

  const selectView = (next: FileView) => {
    if (next === view) return;
    if (list.current) list.current.scrollTop = 0;
    setView(next);
  };

  return <>
    <button ref={trigger} type="button" className="mac-files-open" aria-haspopup="dialog" onClick={event => {
      event.currentTarget.focus({ preventScroll: true });
      selectView("all");
    }}>
      <span className="mac-files-open__label">{paper ? (zh ? "打开文件" : "Open files") : (zh ? "作品列表" : "Projects") + " (" + projects.length + ")"} <span className="room-guide__arrow" aria-hidden="true">↗</span></span>
    </button>
    {isOpen && <RoomProjectDialog entry={entry} listLabel={label}
      backLabel={listOpen ? (zh ? "返回作品列表" : "Back to files") : backToMac}
      onBack={() => entry ? setFile(null) : setView(null)}>
      {view && <div className="mac-files__list" ref={list} hidden={Boolean(entry)}>
        <header>
          <h2>{label}</h2>
          <button type="button" onClick={() => setView(null)} aria-label={paper ? (zh ? "关闭列表" : "Close list") : backToMac}>×</button>
          <div className="mac-files__views" role="group" aria-label={zh ? "显示内容" : "Show"}>
            <button type="button" aria-pressed={view === "all"} onClick={() => selectView("all")}>{zh ? "作品档案" : "All files"} · {projects.length}</button>
            <button type="button" aria-pressed={view === "sites"} onClick={() => selectView("sites")}>{zh ? "在线预览" : "Live sites"} · {siteCount}</button>
            <button type="button" aria-pressed={view === "code"} onClick={() => selectView("code")}>{zh ? "源码" : "Code"} · {repositoryCount}</button>
          </div>
        </header>
        {view !== "all" ? projects.flatMap(({ entry: item, sites, code }) => {
          const text = projectText(item, language);
          return (view === "code" ? code : sites).map(({ url, index }, order) => (
            <ProjectLink className="mac-files__live" key={url} href={url} target="_blank" rel="noopener noreferrer">
              <img src={item.desktopIcon} width="26" height="26" alt="" />
              <span>{text.title}{order > 0 && " · " + text.links[index]}{view === "code" && <small>{new URL(url).pathname.slice(1)}</small>}</span>
              <span aria-hidden="true">↗</span>
            </ProjectLink>
          ));
        }) : projects.map(({ entry: item }) => (
          <button key={item.id} type="button" data-mac-file={item.id} aria-haspopup="dialog" onClick={(event) => {
            event.currentTarget.focus({ preventScroll: true });
            setFile(item.id);
          }}>
            <img src={item.desktopIcon} width="26" height="26" alt="" />
            <span>{projectText(item, language).title}</span>
            <span aria-hidden="true">↗</span>
          </button>
        ))}
      </div>}
    </RoomProjectDialog>}
  </>;
}
