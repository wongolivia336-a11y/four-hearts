import { useEffect, useId, useState, type CSSProperties, type MouseEvent } from "react";
import type { ThemeZoomOrigin } from "../brand/Heartwheel";
import { allProjectEntries, featuredEntries, filmTime, screenings, type ArchiveEntry } from "../data/library";
import { projectText, useLanguage } from "../i18n";
import { currentIndexReturn } from "./useIndexReturn";
import { ProjectLink } from "./ProjectLink";
import "./ProjectDirectory.css";

// The Mac groups projects by file type. Here we group by design practice and
// distinguish the work on view from the publication status of its page.
const fields = {
  product: { zh: "产品与工具", en: "Products & tools", ink: "#466850", tint: "#afc09c" },
  play: { zh: "交互与影像", en: "Interaction & film", ink: "#4b6485", tint: "#acbfdc" },
  research: { zh: "研究与可视化", en: "Research & data", ink: "#975458", tint: "#dfb0b0" },
};
const formats = {
  film: { zh: "动画与动效", en: "Animation & motion" },
  prototype: { zh: "交互原型", en: "Prototype" },
  web: { zh: "在线作品", en: "Web project" },
  study: { zh: "研究成果", en: "Study" },
  repository: { zh: "项目仓库", en: "Repository" },
};
type Field = keyof typeof fields;
type Format = keyof typeof formats;
const fieldIds = Object.keys(fields) as Field[];
const formatIds = Object.keys(formats) as Format[];
const fieldOf = (entry: ArchiveEntry): Field => {
  if (entry.collection === "research" || entry.id === "zhenru-temple") return "research";
  if (entry.collection === "work" || ["a-box-of-days", "psychologist-cafe"].includes(entry.id)) return "product";
  return "play";
};
const formatOf = (entry: ArchiveEntry): Format => {
  if (entry.screening || entry.id === "motion-studies") return "film";
  if (entry.id === "street-stall") return "web";
  if (entry.status === "prototype" || entry.id === "bioaz-agent-workbench" || entry.id === "knock-knock") return "prototype";
  if (fieldOf(entry) === "research") return "study";
  return entry.links.some(link => link.url.includes(".vercel.app")) ? "web" : "repository";
};
const drawings: Record<string, string> = {
  "bioaz-agent-workbench": "bioaz",
  "knock-knock": "knock-knock",
  qiaopi: "qiaopi",
  "zhenru-temple": "zhenru",
};
const folios = [...featuredEntries, ...allProjectEntries.filter(item => item.id === "zhenru-temple" && !item.featured)];
const screens = [
  { id: "psychologist-cafe", image: "terrace.webp", zh: "实机短片", en: "Film", time: "00:40" },
  { id: "yugo", image: "yugo-landscape.jpg", zh: "亲子原型", en: "Prototype", time: "01:24" },
  { id: "street-stall", image: "stall-12.jpg", zh: "试玩", en: "Playable", time: "00:42" },
  { id: "motion-studies", image: "motion/cover.jpg", zh: "呼应 · 跨屏交接", en: "Echo · Handoff", time: "00:40" },
];
const pinned = new Set([...folios, ...screenings, ...screens].map(item => item.id));
const ink = (field: Field) => ({
  "--directory-ink": fields[field].ink, "--directory-tint": fields[field].tint,
}) as CSSProperties;
type OpenProject = (entry: ArchiveEntry, origin: ThemeZoomOrigin) => void;

function Work({ entry, onOpen, featured }: {
  entry: ArchiveEntry;
  onOpen: OpenProject;
  featured?: boolean;
}) {
  const { language, copy } = useLanguage();
  const zh = language === "zh";
  const work = projectText(entry, language);
  const open = (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.focus({ preventScroll: true });
    const box = event.currentTarget.getBoundingClientRect();
    onOpen(entry, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };
  if (featured && entry.screening) {
    const { artwork, seconds, episodes } = entry.screening;
    return (
      <article className="catalog-screening" data-film={entry.id}>
        <button type="button" data-cursor="link" data-project-entry={entry.id}
          data-project-context="all-projects" onClick={open}>
          <img src={artwork} alt="" loading="lazy" decoding="async" />
          <span>
            <small>{episodes ? (zh ? "三季 · " + episodes + " 部" : "3 seasons · " + episodes + " shorts") : (zh ? "独立动画" : "Animated short")}　<time dateTime={`PT${seconds}S`}>{filmTime(seconds)}</time></small>
            <strong>{work.title}</strong>
            {episodes && <span className="catalog-screening__line">{zh ? "各位已经睡着的观众，晚上好。" : "Good evening to everyone already asleep."}</span>}
            <span className="catalog-screening__action">
              <svg width="11" height="12" aria-hidden="true"><path fill="currentColor" d="M1 1 10 6 1 11Z"/></svg>
              {episodes ? (zh ? "进入放映室" : "Watch the series") : (zh ? "看短片与手记" : "Film & notes")}
            </span>
          </span>
        </button>
      </article>
    );
  }

  const drawing = featured && drawings[entry.id];
  const screen = featured && screens.find(s => s.id === entry.id);
  const form = formats[formatOf(entry)][language];
  const subject = entry.id === "knock-knock" ? (work.tags[2] ?? work.tags[0]) : work.tags[0];

  return (
    <article className="catalog-work" data-featured={featured || undefined}
      data-field={fieldOf(entry)} style={ink(fieldOf(entry))}>
      <button type="button" className="catalog-work__open" data-cursor="link"
        data-project-entry={entry.id} data-project-context="all-projects"
        aria-label={work.title + " · " + form + " · " + copy.exploreProject}
        onClick={open}>
        {screen ? (
          <span className="catalog-screen">
            <img src={"/portfolio/editions/" + screen.image} decoding="async" alt="" />
            <small>{screen.time}</small>
          </span>
        ) : drawing ? (
          <span className="catalog-work__print">
            <img src={drawing === "zhenru" ? "/visuals/quick-read/education/zhenru.svg" : "/visuals/selected-works/" + drawing + "-cutout.png"} alt="" decoding="async" />
          </span>
        ) : <img className="catalog-work__icon" src={entry.desktopIcon} alt="" width="28" height="28" />}
        <span className="catalog-work__text">
          <strong>{work.title}</strong>
          {featured
            ? <span className="catalog-work__caption">{screen ? screen[language] : subject + " · " + form}</span>
            : <span className="catalog-work__description">{work.summary}</span>}
        </span>
        {!featured && <span className="catalog-work__format">{form}</span>}
        <span className="catalog-work__arrow" aria-hidden="true">↗</span>
      </button>
      {!screen && entry.links.length > 0 && (
        <details className="catalog-work__files">
          <summary aria-label={work.title + (zh ? " 的链接" : " links")}>
            <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true">
              <path d="M8 12l4-4M10 5l2-2a3.5 3.5 0 0 1 5 5l-3 3a3.5 3.5 0 0 1-5 0M10 15l-2 2a3.5 3.5 0 0 1-5-5l3-3a3.5 3.5 0 0 1 5 0" />
            </svg>
            {entry.links.length}
          </summary>
          <div>
            {entry.links.map((link, i) => (
              <ProjectLink key={link.url} href={link.url} target="_blank" rel="noreferrer">
                {work.links[i]} <span aria-hidden="true">↗</span>
              </ProjectLink>
            ))}
          </div>
        </details>
      )}
    </article>
  );
}

export function ProjectDirectory({ onOpen }: { onOpen: OpenProject }) {
  const { language } = useLanguage();
  const zh = language === "zh";
  const group = useId();
  const saved = currentIndexReturn();
  const savedField = fieldIds.find(id => id === saved?.directoryField) ?? "all";
  const savedFormat = formatIds.find(id => id === saved?.directoryFormat) ?? "all";
  const [field, setField] = useState<Field | "all">(savedField);
  const [format, setFormat] = useState<Format | "all">(savedFormat);
  // A Forward traversal can re-open a detail after the visitor changed filters.
  useEffect(() => {
    if (saved?.directoryField) {
      setField(savedField);
      setFormat(savedFormat);
    }
  }, [saved?.directoryField, savedField, savedFormat]);
  const byField = allProjectEntries.filter(entry => field === "all" || fieldOf(entry) === field);
  const matches = byField.filter(entry => format === "all" || formatOf(entry) === format);
  const overview = field === "all" && format === "all";
  const types = ["all", ...fieldIds] as const;
  const fieldLabel = (id: typeof types[number]) => id === "all" ? (zh ? "全部" : "All") : fields[id][language];
  const fieldCount = (id: typeof types[number]) =>
    allProjectEntries.filter(entry => (id === "all" || fieldOf(entry) === id)
      && (format === "all" || formatOf(entry) === format)).length;
  const fieldName = zh ? "作品类型" : "Project type";
  const formatName = zh ? "成果形式" : "Project format";
  const resetScroll = (node: HTMLElement) => {
    node.closest(".v9-index-dialog__content")?.scrollTo({ top: 0, behavior: "instant" });
  };

  return (
    <div className="project-directory" data-directory-field={field} data-directory-format={format}>
      <div className="catalog-filter" onChange={e => resetScroll(e.currentTarget)}>
        <div className="catalog-filter__types" role="group" aria-label={fieldName}>
          {types.map(id => (
            <label key={id} style={id === "all" ? undefined : ink(id)}>
              <input type="radio" name={group} value={id} checked={field === id} disabled={!fieldCount(id)} onChange={() => setField(id)} />
              <span>{fieldLabel(id)}</span>{id === "all" && <sup>{fieldCount(id)}</sup>}
            </label>
          ))}
        </div>
        <select className="catalog-filter__mobile" aria-label={fieldName} value={field}
          onChange={event => setField(event.target.value as typeof field)}>
          {types.map(id => <option key={id} disabled={!fieldCount(id)} value={id}>{fieldLabel(id)} ({fieldCount(id)})</option>)}
        </select>
        <select aria-label={formatName} value={format} data-filtered={format !== "all" || undefined}
          onChange={event => setFormat(event.target.value as typeof format)}>
          <option value="all">{zh ? "所有成果" : "All formats"}</option>
          {formatIds.map(id => {
            const count = byField.filter(entry => formatOf(entry) === id).length;
            return <option key={id} disabled={!count} value={id}>{formats[id][language]} ({count})</option>;
          })}
        </select>
      </div>
      <span className="sr-only" role="status">{zh ? `共 ${matches.length} 件作品` : `${matches.length} projects`}</span>
      {overview && (
        <>
        <section className="catalog-feature" aria-labelledby={group + "-feature"}>
          <h3 id={group + "-feature"}><span aria-hidden="true">✳</span> {zh ? "设计案例" : "Case studies"}</h3>
          <div>{folios.map(entry => <Work key={entry.id} entry={entry} onOpen={onOpen} featured />)}</div>
        </section>
        <section className="catalog-feature catalog-recent" aria-labelledby={group + "-recent"}>
          <h3 id={group + "-recent"}><span aria-hidden="true">▷</span> {zh ? "放映与试玩" : "Watch & play"}</h3>
          <div>
            {screenings.map(entry => <Work key={entry.id} entry={entry} onOpen={onOpen} featured />)}
            {screens.map(screen => {
              const entry = allProjectEntries.find(item => item.id === screen.id);
              return entry && <Work key={entry.id} entry={entry} onOpen={onOpen} featured />;
            })}
          </div>
        </section>
        </>
      )}
      <ol className="project-index">
        {fieldIds.map(id => {
          const list = matches.filter(entry => fieldOf(entry) === id && !(overview && pinned.has(entry.id)));
          return list.map((entry, i) => (
            <li key={entry.id}>
              {i === 0 && <h3 className="catalog-heading" style={ink(id)}>
                {fields[id][language]}<small>{list.length}</small>
              </h3>}
              <Work entry={entry} onOpen={onOpen} />
            </li>
          ));
        })}
      </ol>
    </div>
  );
}
