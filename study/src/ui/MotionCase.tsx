import { useRef, useState } from "react";
import { useLanguage } from "../i18n";
import "./StudioCase.css";
import "./MotionCase.css";

const base = "/portfolio/editions/motion/echo";
const frames = [
  [1.42, "起势", "Pulse"],
  [9.38, "图标", "Icons"],
  [12.67, "回握", "Press"],
  [22.91, "声纹", "Sound"],
  [33.54, "交接", "Handoff"],
] as const;

function PlayIcon() {
  return <svg width="18" height="18" aria-hidden="true" viewBox="0 0 18 18">
    <path fill="currentColor" d="M4 3.7a1 1 0 0 1 1.5-.86l10 5.3a1 1 0 0 1 0 1.72l-10 5.3A1 1 0 0 1 4 14.3z"/>
  </svg>;
}

export default function MotionCase() {
  const zh = useLanguage().language === "zh";
  const player = useRef<HTMLVideoElement>(null);
  const [view, setView] = useState<"poster" | "film" | "frame">("poster");
  const [playing, setPlaying] = useState(false);
  const [half, setHalf] = useState(false);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);
  const title = zh ? "呼应" : "Echo";

  function reveal(el: HTMLVideoElement) {
    const rect = el.getBoundingClientRect();
    const panel = el.closest("#theme-panel");
    const bar = panel?.querySelector(".archive__project-toolbar");
    if (!panel || !bar) return;
    const top = bar.getBoundingClientRect().bottom + 8;
    if (rect.top < top || rect.bottom > panel.getBoundingClientRect().bottom - 8) {
      panel.scrollBy({ top: rect.top - top, behavior: "instant" });
    }
  }
  function play() {
    const el = player.current;
    if (!el) return;
    if (!el.paused) { el.pause(); return; }
    reveal(el);
    setView("film");
    if (el.ended) el.currentTime = 0;
    void el.play().catch(error => {
      if (error.name !== "NotAllowedError" && error.name !== "AbortError") setFailed(true);
    });
  }
  function freeze(at: number) {
    const el = player.current;
    if (!el) return;
    el.pause();
    reveal(el);
    setView("frame");
    if (!el.readyState) el.preload = "auto";
    el.currentTime = at;
    setTime(at);
  }
  function toggleSpeed() {
    const el = player.current;
    if (!el) return;
    el.defaultPlaybackRate = el.playbackRate = half ? 1 : 0.5;
    setHalf(!half);
  }
  const handoff = frames[4][0];
  const cue = (
    <button className="motion-cue" type="button" onClick={() => freeze(handoff)}
      aria-label={zh ? "定格在 33.54 秒，查看交接" : "Freeze the handoff at 33.54 seconds"}>
      {handoff}{zh ? " 秒" : "s"}
    </button>
  );

  return (
    <article className="edition motion-sheet" data-title="motion-studies">
      <header className="motion-mast">
        <div>
          <small>04　/　{zh ? "动效实验" : "MOTION STUDIES"}　/　<time dateTime="PT40S">00:40</time></small>
          <h2 id="project-detail-title">{title}</h2>
        </div>
        <p>{zh
          ? <>递东西时，我总要等对方接稳了才松手。<br/>停在 {cue}，手表已经接住蓝点，手机还没松开。</>
          : <>When I pass you something, for an instant we’re both holding it. At {cue} the watch has caught the blue dot and the phone hasn’t let go.</>}</p>
      </header>
      <div className="motion-screen">
        <video ref={player} playsInline preload="none" controls={view === "film"}
          src={base + ".mp4"} poster={base + ".jpg"} aria-label={title}
          onPlay={() => { setView("film"); setPlaying(true); }}
          onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}
          onRateChange={event => setHalf(event.currentTarget.playbackRate === 0.5)}
          onTimeUpdate={event => setTime(event.currentTarget.currentTime)}
          onError={() => { setFailed(true); setPlaying(false); }}>
          {!zh && <track kind="subtitles" label="English" srcLang="en" default src={base + ".en.vtt"}/>}
        </video>
        {failed ? <a className="motion-recover" href={base + ".mp4"}>{zh ? "打开视频文件" : "Open film"} ↗</a>
          : view !== "film" && (
            <button className={"motion-start" + (view === "frame" ? " motion-resume" : "")} type="button"
              aria-label={(zh ? "播放" : "Play ") + title} onClick={play}>
              <span><PlayIcon/>{view === "poster" && (zh ? "播放" : "Play")}</span>
            </button>
          )}
      </div>
      <div className="motion-inspect">
        <div className="motion-frame-head">
          <strong>{zh ? "点击画面定格" : "Freeze frame"}</strong>
          <button type="button" aria-pressed={half} onClick={toggleSpeed}>
            {zh ? "半速" : "Slow"}　0.5×
          </button>
          <button type="button" onClick={play}>
            {playing ? (zh ? "暂停" : "Pause") : (zh ? "播放" : "Play")}
            {playing ? <span aria-hidden="true">Ⅱ</span> : <PlayIcon/>}
          </button>
        </div>
        <div className="motion-strip" role="group" aria-label={zh ? "关键帧" : "Key frames"}>
          {frames.map(([at, cn, en], i) => (
            <button type="button" key={at} onClick={() => freeze(at)}
              aria-current={view !== "poster" && time >= at - .04 && time < (frames[i+1]?.[0] ?? Infinity) - .04 ? "step" : undefined}>
              <img src={base + "-" + i + ".jpg"} decoding="async" alt=""/>
              <span>{zh ? cn : en}<time>{at.toFixed(2)}s</time></span>
            </button>
          ))}
        </div>
      </div>
    </article>
  );
}
