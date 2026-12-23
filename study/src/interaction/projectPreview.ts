import { projects } from "../data/macSites";

// The CRT and the page are separate React roots. Both open the same
// full-size viewer, and only for the catalogue's public demos.
export const demos = new Map(projects.flatMap(({ entry, sites }) =>
  sites.map(({ url, index }) => [url, { entry, index }] as const)
));

let openDemo: ((url: string) => void) | undefined;

export function registerProjectPreview(open: (url: string) => void) {
  openDemo = open;
  return () => { openDemo = undefined; };
}

export function openProjectPreview(url: string) {
  if (!demos.has(url) || !openDemo || !window.HTMLDialogElement?.prototype.showModal) return false;
  openDemo(url);
  return true;
}
