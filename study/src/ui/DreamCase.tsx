import type { ArchiveEntry } from "../data/library";
import { projectText, useLanguage } from "../i18n";
import "./DreamCase.css";

export default function ScreeningCase({ entry }: { entry: ArchiveEntry }) {
  const { language } = useLanguage();
  const title = projectText(entry, language).title;
  const series = !!entry.screening?.episodes;
  const url = entry.links[0].url + (series && language === "en" ? "?lang=en" : "");
  return (
    <article className="dream-screening" data-screening={entry.id}>
      <h2 className="sr-only" id="project-detail-title">{title}</h2>
      <iframe title={title} src={url} allowFullScreen />
    </article>
  );
}
