import { useEffect, useId, useRef, type CSSProperties, type KeyboardEvent } from "react";
import { HEART_PETAL } from "../data/heartPalette";
import { roomInk } from "./roomInk";
import { MacFiles } from "./MacFiles";
import { useMacHistory } from "../interaction/macHistory";
import { RoomObjectIcon } from "./RoomObjectIcon";
import { tactileFeedback } from "../interaction/tactile";
import { hotspots, type HotspotId } from "../data/hotspots";
import { HEART_PATH } from "../brand/heartPath";
import { hotspotText, useLanguage } from "../i18n";
import { setRoomDirectoryOpen, useFocusedRoom, useRoomDirectory } from "../interaction/studyStore";
import { useRoomDialog } from "./useRoomDialog";
import "./RoomNavigator.css";
import "./RoomControls.css";

// The lamp already has dedicated, accessible controls in the Room HUD.
// Keep the window as the last, full-width item.
const places = hotspots.filter((item): item is typeof item & {id: Exclude<HotspotId, "lamp">} => item.id !== "lamp");
const chineseObjects: Partial<Record<HotspotId, string>> = {
  laptop: "麦金塔", phone: "手机", portfolio: "作品集", shelf: "书架",
  camera: "相机", board: "软木板", sketchbook: "速写本", materials: "材料",
  whiteboard: "白板", marshall: "音箱", posters: "海报墙", domi: "多米", window: "窗户",
};

// Leave normal Tab traversal intact. The final window spans a whole row.
function moveAcrossDesk(event: KeyboardEvent<HTMLDivElement>) {
  if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
  if (!(event.target instanceof HTMLButtonElement)) return;
  const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
  const columns = getComputedStyle(event.currentTarget).gridTemplateColumns.split(" ").length;
  const index = buttons.indexOf(event.target);
  const last = buttons.length - 1;
  const next: Record<string, number> = {
    Home: 0, End: last,
    ArrowLeft: index - 1, ArrowRight: index + 1,
    ArrowUp: index - columns, ArrowDown: Math.min(last, index + columns),
  };
  event.preventDefault();
  buttons[next[event.key]]?.focus();
}

/** A quiet, keyboard-accessible way to find the actual objects in the room. */
export function RoomNavigator() {
  const { language } = useLanguage();
  const { focused, focus } = useFocusedRoom();
  useMacHistory(focused);
  const { open, setOpen } = useRoomDirectory();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const returnToTrigger = useRef(false);
  const previousFocus = useRef<HotspotId | null>(null);
  const titleId = useId();
  const { closeRef, onKeyDown } = useRoomDialog(open ? "room-index" : null, open, () => setOpen(false));
  const isZh = language === "zh";

  useEffect(() => () => setRoomDirectoryOpen(false), []);
  useEffect(() => {
    if (focused && open) setOpen(false);
    if (focused === "laptop" || focused === "window") {
      backRef.current?.focus({ preventScroll: true });
      returnToTrigger.current = true;
    }
    if (previousFocus.current && !focused && returnToTrigger.current) {
      returnToTrigger.current = false;
      const frame = window.requestAnimationFrame(() => triggerRef.current?.focus({ preventScroll: true }));
      previousFocus.current = focused;
      return () => window.cancelAnimationFrame(frame);
    }
    previousFocus.current = focused;
  }, [focused, open, setOpen]);

  const visit = (id: HotspotId) => {
    returnToTrigger.current = true;
    setOpen(false);
    focus(id);
    tactileFeedback("tick");
  };

  return (
    <div className="room-guide" data-focused={Boolean(focused)}>
      {focused === "laptop" && <MacFiles />}
      {(focused === "laptop" || focused === "window") && (
        <button className="room-guide__pull-back" type="button" ref={backRef} onClick={() => focus(null)}>
          <span className="room-back-arrow" aria-hidden="true">←</span> {isZh ? "回到房间" : "Back to room"}
        </button>
      )}
      <button ref={triggerRef} type="button" className="room-guide__trigger" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(!open)}>
        <svg className="room-guide__mark" viewBox="-155 -155 310 310" aria-hidden="true">
          {[0, 90, 180, 270].map((angle, index) => <path key={angle} style={{ "--petal": HEART_PETAL[index] } as CSSProperties} d={HEART_PATH} transform={`rotate(${angle})`} />)}
        </svg>
        {isZh ? "房间索引" : "Room index"}
        <span className="room-guide__arrow" aria-hidden="true">↗</span>
      </button>
      {open && <>
        <div className="room-guide__scrim" aria-hidden="true" onClick={() => setOpen(false)} />
        <section className="room-guide__sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={onKeyDown}>
          <div className="room-guide__header">
            <button ref={closeRef} type="button" className="room-guide__close" aria-label={isZh ? "关闭房间索引" : "Close room index"} onClick={() => setOpen(false)}>
              <svg width="18" height="18" viewBox="0 0 9 9" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
                <path fillRule="evenodd" d="M0 0H9V9H0ZM1 1H8V8H1Z"/>
                <path d="M2 2h1v1H2zM6 2h1v1H6zM3 3h1v1H3zM5 3h1v1H5zM4 4h1v1H4zM3 5h1v1H3zM5 5h1v1H5zM2 6h1v1H2zM6 6h1v1H6z"/>
              </svg>
            </button>
            <h2 id={titleId}>{isZh ? "房间索引" : "Room index"}</h2>
          </div>
          <p className="room-guide__hint">
            <span>{places.length}{isZh ? " 件物品" : " items"}</span>
            {isZh ? "选一件，走近看看。" : "Choose an object to move closer."}
          </p>
          <div className="room-guide__objects" onKeyDown={moveAcrossDesk}>
            {places.map((item) => {
              const localized = hotspotText(item.id, language, item);
              return (
                <button key={item.id} type="button" data-room-target={item.id} style={roomInk(item.id)} onClick={() => visit(item.id)}>
                  <RoomObjectIcon id={item.id} />
                  <span className="room-guide__name">{isZh ? chineseObjects[item.id] ?? localized.label : localized.label}</span>
                  {item.id === "window" && <span className="room-guide__glass">glassaha ↗</span>}
                </button>
              );
            })}
          </div>
        </section>
      </>}
    </div>
  );
}
