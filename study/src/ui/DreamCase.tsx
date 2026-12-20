import type { ArchiveEntry } from "../data/library";
import { projectText, useLanguage } from "../i18n";
import "./DreamCase.css";

export default function DreamCase({ entry }: { entry: ArchiveEntry }) {
  const { language } = useLanguage();
  const title = projectText(entry, language).title;
  return (
    <article className="dream-screening">
      <h2 className="sr-only" id="project-detail-title">{title}</h2>
      <iframe title={title} src={entry.links[0].url} allowFullScreen />
    </article>
  );
}
