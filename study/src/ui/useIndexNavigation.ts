import { useEffect, type MouseEvent, type RefObject } from "react";
import { tactileFeedback } from "../interaction/tactile";

const anchors = new Set(["index", "works", "about", "lab", "journal", "experience", "education", "closing"]);

export function useIndexNavigation(
  rootRef: RefObject<HTMLElement | null>,
  scrollToSection: (id: string, behavior?: ScrollBehavior) => void,
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let frame = 0;
    let cancelled = false;

    // React mounts the anchor after the browser's initial fragment search.
    // Recheck after the fonts settle unless the visitor has moved on.
    const align = () => {
      const id = location.hash.slice(1);
      if (!anchors.has(id) || root.closest("[inert]")) return;
      scrollToSection(id === "index" ? "top" : id, "instant");
    };
    const initial = location.hash;
    if (initial && initial !== "#index" && anchors.has(initial.slice(1))) {
      align();
      const top = root.scrollTop;
      void document.fonts.ready.then(() => {
        if (!cancelled && location.hash === initial && root.scrollTop === top) align();
      });
    }

    const restore = (event: HashChangeEvent) => {
      // Readers and the Room restore their own precise position on Back.
      if (!anchors.has(new URL(event.oldURL).hash.slice(1))) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(align);
    };
    window.addEventListener("hashchange", restore);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", restore);
    };
  }, [rootRef, scrollToSection]);

  const navigate = (id: string) => {
    const hash = id === "top" ? "#index" : "#" + id;
    if (location.hash !== hash) history.pushState(null, "", hash);
    tactileFeedback("tick");
    scrollToSection(id);
  };

  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    const id = event.currentTarget.hash === "#index" ? "top" : event.currentTarget.hash.slice(1);
    navigate(id);
    if (!event.detail) {
      document.getElementById(id)?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    }
  };

  return { navigate, follow };
}
