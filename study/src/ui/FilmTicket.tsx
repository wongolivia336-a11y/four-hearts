import type { ThemeZoomOrigin } from "../brand/Heartwheel";
import { filmTime, screenings, type ArchiveEntry } from "../data/library";
import { projectText, useLanguage } from "../i18n";
import { ProjectLink } from "./ProjectLink";
import "./FilmTicket.css";

type FilmProps = {
  onOpen?: (entry: ArchiveEntry, origin: ThemeZoomOrigin) => void;
};

export function FilmTickets({ onOpen }: FilmProps) {
  return (
    <div className="film-invite">
      {screenings.map(entry => <FilmTicket key={entry.id} entry={entry} onOpen={onOpen} />)}
    </div>
  );
}

function FilmTicket({ entry, onOpen }: FilmProps & { entry: (typeof screenings)[number] }) {
  const { language } = useLanguage();
  const zh = language === "zh";
  const title = projectText(entry, language).title;
  const episodes = entry.screening.episodes;
  const content = <>
    <span className="film-ticket__art" aria-hidden="true" />
    <span className="film-ticket__title">
      <small>{episodes
        ? (zh ? "系列动画 · " + episodes + " 部" : episodes + " animated shorts")
        : (zh ? "我的动画短片" : "My animated short")}</small>
      <strong>{title}</strong>
    </span>
    <span className="film-ticket__stub">
      <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path fill="currentColor" d="M1 1 9 6 1 11Z"/></svg>
      <time dateTime={`PT${entry.screening.seconds}S`}>{filmTime(entry.screening.seconds)}</time>
    </span>
  </>;
  return <div className="film-seat" data-film={entry.id}>
    {onOpen
      ? <button type="button" className="film-ticket" data-project-entry={entry.id}
          data-project-context="screening" data-cursor="link" onClick={event => {
            event.currentTarget.focus({ preventScroll: true });
            const { left, width, top, height } = event.currentTarget.getBoundingClientRect();
            onOpen(entry, { x: left + width / 2, y: top + height / 2 });
          }}>{content}</button>
      : <ProjectLink className="film-ticket" href={entry.links[0].url}>{content}</ProjectLink>}
  </div>;
}
