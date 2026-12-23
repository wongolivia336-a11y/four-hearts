import { useLayoutEffect, useRef } from "react";
import type { HotspotId } from "../data/hotspots";
import { focus } from "./studyStore";
import { backWithinSite } from "./siteHistory";

// The room's two exit controls are accessible on the desktop, even when
// several windows are open. Native file and preview dialogs cover both.
export function macDepth() {
  return history.state?.mac ? 1 + (history.state.macWindows?.length ?? 0) : 0;
}

export function useMacHistory(focused: HotspotId | null) {
  const wasOnMac = useRef(false);

  useLayoutEffect(() => {
    const restore = () => {
      if (location.hash !== "#room") return;
      if (history.state?.mac && !wasOnMac.current) focus("laptop");
      if (!history.state?.mac && wasOnMac.current) focus(null);
    };
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  useLayoutEffect(() => {
    if (location.hash !== "#room") return;
    const onMac = focused === "laptop";
    const depth = macDepth();
    if (onMac && !depth) history.pushState({ ...history.state, mac: true }, "");
    if (!onMac && wasOnMac.current && depth) backWithinSite(depth);
    wasOnMac.current = onMac;
  }, [focused]);
}
