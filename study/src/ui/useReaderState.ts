import { useCallback, useEffect, useState } from "react";
import { backWithinSite } from "../interaction/siteHistory";

// A reader can sit on another reader (the résumé image over the text).
// Give each level one history entry. Changing pages replaces the selection
// in place, so Back returns to the document instead of replaying every page.
export function useReaderState<T>(key: string) {
  const read = () => (history.state?.readers?.[key] ?? null) as T | null;
  const [current, setCurrent] = useState<T | null>(read);

  useEffect(() => {
    const restore = () => setCurrent(history.state?.readers?.[key] ?? null);
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, [key]);

  const select = useCallback((value: T | null) => {
    const previous = history.state?.readers?.[key] ?? null;
    if (value === null) {
      if (previous !== null) backWithinSite();
    } else {
      const state = { ...history.state, readers: { ...history.state?.readers, [key]: value } };
      if (previous === null) history.pushState(state, "");
      else history.replaceState(state, "");
    }
    setCurrent(value);
  }, [key]);

  return [current, select] as const;
}
