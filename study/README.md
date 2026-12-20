# FOUR HEARTS · App notes

[Portfolio overview](../README.md) · [Index](https://all-about-me-phi.vercel.app/#index) · [Room](https://all-about-me-phi.vercel.app/#room)

## Develop

Run these commands from `study/` in the `four-hearts` repository.

```sh
npm ci
npm run dev
```

Use `npm run lint` for source checks, `npm run build` for TypeScript and Vite, and `npm run preview` to serve the built site.

## Content and links

- [library.ts](src/data/library.ts) holds project IDs, public URLs, English and Chinese assets, and the order of selected work. Keep published IDs stable. [macSites.ts](src/data/macSites.ts) reads the same entries for the Macintosh.
- [journal.ts](src/data/journal.ts) lists articles. The [article files](src/data/journal-content) supply the text. Check the [content loader](src/data/journalContent.ts) when adding an edition.
- [App.tsx](src/App.tsx) reads URL fragments and browser history. Test a direct link and a return visit when changing routes.

| View | Example |
| --- | --- |
| Index | `#index` |
| Collection | `#index/build`, `#index/question`, `#index/play`, `#index/keep` |
| Project | `#index/question/qiaopi` |
| Journal | `#index/journal/cocoon` |
| Room | `#room` |

## Film screenings

- The [screening room](public/portfolio/editions/dream/index.html) for *A Dream on Record* ships with the main site. Open `#index/play/a-dream` from a film ticket or open `#index/journal/a-dream` to start with the story. Both use the same local player.
- The film runs for 450 seconds. The timed story links and storyboards use the film clock. The 32-second notes are separate, with one edit for each orientation. Keep the original film, the web encode, and the two notes edits distinct when replacing files. Test a cold seek to 02:59 and 03:42, then close playback to verify focus and audio.
- [Piano credit](public/portfolio/editions/dream/NOTICE.md) and the two font licenses in the screening folder travel with the assets. The English track is a translation for this site.
- `#index/play/motion-studies` shows *Echo*. Its five stills, time cues, and half-speed toggle all use one 40-second film.

## Moving between paper and the Room

The [paper desk](src/ui/IndexV9Page.tsx) and the [archive](src/ui/Archive.tsx) work independently of the 3D renderer. The [Room scene](src/scene/RoomScene.tsx) is loaded on demand. Wait for its first committed frame before revealing the scene. Keep the return and work links available while loading and after a failure.

When testing, open a project halfway down the Index and return to the same spot. Enter the Room, use the Macintosh, then go back. Repeat with reduced motion enabled and with WebGL unavailable.

## 3D development checks

The room is an open architectural diorama: its finite floor, wall thickness,
window opening and desk geometry live in `scene/layout.ts` and `scene/Shell.tsx`.
For development-only spatial checks, open one of these URLs while `npm run dev`
is running:

```text
/?debug=scene#room
/?debug=scene,wireframe#room
/?debug=scene,normals#room
/?debug=scene,shadows-off,postfx-off#room
```

See `docs/3d-audit.md` for the current verified issues, collision procedure,
lighting-state contract and GLB asset policy.

The lamp's physical dimmer is independently documented in
`docs/lamp-dimmer.md`. It uses a shared `lampPower` / `lampBrightness` control
state: the HUD range is an accessible 1% fallback, while the 3D dial owns its
own captured-pointer press/drag gesture.
