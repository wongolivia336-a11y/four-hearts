import { TMDB_ATTRIBUTION, films, usingTmdb } from "../data/films";
import { useLanguage } from "../i18n";
import { FilmTickets } from "./FilmTicket";
import { RoomSheet } from "./Panel";

/**
 * The film wall's index. Grouped by director, because that is how the wall is
 * actually organised and how she thinks about it.
 */
export function CinemaPanel() {
  const { copy } = useLanguage();
  const directors = [...new Set(films.map((f) => f.director))];
  const hasArtwork = usingTmdb();

  return (
    <RoomSheet kicker={copy.cinemaKicker} title={copy.cinemaTitle} description={copy.cinemaBody}>

      <FilmTickets />
      {directors.map((director) => (
        <section key={director} className="cinema__group">
          <h3 className="cinema__director">{director}</h3>
          <ul className="cinema__list">
            {films
              .filter((f) => f.director === director)
              .map((film) => (
                <li key={film.id}>
                  <span className="cinema__title">{film.title}</span>
                  <span className="cinema__meta">
                    {film.titleEn} · {film.year}
                  </span>
                </li>
              ))}
          </ul>
        </section>
      ))}

      {hasArtwork ? (
        <p className="panel__note">{TMDB_ATTRIBUTION}</p>
      ) : (
        <p className="panel__note">{copy.posterFallback}</p>
      )}
    </RoomSheet>
  );
}
