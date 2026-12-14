// /intro-player: the intro cinematic on its own, like a video. A bar at the
// bottom (play/pause, a slider with the sequences marked, the time, the
// sequence's name, the speed, full screen) fades out after 2 s without the
// mouse moving. It never hands over to the game and never touches a save.
//
// /intro-player?embed=1 is the world editor's preview (DevIntroTab.tsx): no
// bar of its own; the editor drives it with postMessage and hears the clock
// back (see PlayerMsg / PlayerState).
import { useEffect, useRef, useState } from 'react';
import IntroCinematic, { type IntroCinematicHandle } from './IntroCinematic';
import { SHOT_LIST, T } from './config';
import './player.css';

export type PlayerMsg =
  | { type: 'intro-seek'; t: number; play?: boolean }
  | { type: 'intro-play'; play: boolean }
  | { type: 'intro-speed'; v: number }
  | { type: 'intro-range'; a: number; b: number; loop: boolean } // play only [a, b]
  | { type: 'intro-range-clear' }
  | { type: 'intro-css'; css: string }; // a draft stylesheet laid over cinematic.css
export interface PlayerState {
  type: 'intro-state';
  t: number;
  playing: boolean;
}

export const seqLabel = (id: string, label: string) => (/^shot\d$/.test(id) ? `Montage ${label}` : label);
export const seqAt = (t: number) => [...SHOT_LIST].reverse().find((s) => t >= s.at) ?? SHOT_LIST[0];
const mmss = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

export default function IntroPlayer() {
  const q = new URLSearchParams(window.location.search);
  const embed = q.has('embed');
  const startAt = Math.max(0, Math.min(T.end, Number(q.get('t')) || 0));
  const cin = useRef<IntroCinematicHandle>(null);
  const [t, setT] = useState(startAt);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [shown, setShown] = useState(true);
  const range = useRef<{ a: number; b: number; loop: boolean } | null>(null);
  const hideTimer = useRef(0);
  const barRef = useRef<HTMLDivElement>(null);

  // the bar fades out after 2 s without the mouse moving (not while over it)
  useEffect(() => {
    if (embed) return;
    const wake = () => {
      setShown(true);
      window.clearTimeout(hideTimer.current);
      hideTimer.current = window.setTimeout(() => {
        if (!barRef.current?.matches(':hover')) setShown(false);
      }, 2000);
    };
    wake();
    window.addEventListener('pointermove', wake);
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    return () => {
      window.removeEventListener('pointermove', wake);
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
      window.clearTimeout(hideTimer.current);
    };
  }, [embed]);

  // the editor's preview: driven from the parent window
  useEffect(() => {
    if (!embed) return;
    const onMsg = (e: MessageEvent<PlayerMsg>) => {
      if (e.origin !== window.location.origin || !e.data || typeof e.data !== 'object') return;
      const c = cin.current;
      const m = e.data;
      if (m.type === 'intro-seek') c?.seek?.(m.t, m.play);
      else if (m.type === 'intro-play') c?.setPlaying?.(m.play);
      else if (m.type === 'intro-speed') c?.setSpeed?.(m.v);
      else if (m.type === 'intro-range') {
        range.current = { a: m.a, b: m.b, loop: m.loop };
        const now = c?.time?.() ?? 0;
        if (now < m.a || now >= m.b) c?.seek?.(m.a);
      } else if (m.type === 'intro-range-clear') range.current = null;
      else if (m.type === 'intro-css') {
        let el = document.getElementById('intro-css-draft');
        if (!el) {
          el = document.createElement('style');
          el.id = 'intro-css-draft';
          document.head.append(el);
        }
        el.textContent = m.css;
      }
    };
    window.addEventListener('message', onMsg);
    window.parent?.postMessage({ type: 'intro-ready' }, window.location.origin);
    return () => window.removeEventListener('message', onMsg);
  }, [embed]);

  const onTick = (now: number, isPlaying: boolean) => {
    const r = range.current;
    if (r && isPlaying && now >= r.b) {
      if (r.loop) cin.current?.seek?.(r.a, true);
      else cin.current?.seek?.(r.b, false);
    }
    setT(now);
    setPlaying(isPlaying);
    if (embed) window.parent?.postMessage({ type: 'intro-state', t: now, playing: isPlaying } satisfies PlayerState, window.location.origin);
  };

  const toggle = () => cin.current?.setPlaying?.(!playing);
  useEffect(() => {
    if (embed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') toggle();
      else if (e.key === 'ArrowRight') cin.current?.seek?.(t + 5000);
      else if (e.key === 'ArrowLeft') cin.current?.seek?.(t - 5000);
      else if (e.key.toLowerCase() === 'f') fullscreen();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const fullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    else document.documentElement.requestFullscreen().catch(() => {});
  };
  const seq = seqAt(t);

  return (
    <div className={'intro-player' + (embed ? ' embed' : '') + (shown ? '' : ' idle')}>
      <IntroCinematic ref={cin} onComplete={() => {}} external muted={embed} autoplay={!embed} startAt={startAt} onTick={onTick} />
      {!embed && (
        <div ref={barRef} className={'ip-bar' + (shown ? '' : ' hidden')} onPointerDown={(e) => e.stopPropagation()}>
          <div className="ip-track">
            {SHOT_LIST.map((s) => (
              <div key={s.id} className="ip-seg" style={{ left: `${(s.at / T.end) * 100}%`, width: `${((s.end - s.at) / T.end) * 100}%` }} title={seqLabel(s.id, s.label)} />
            ))}
            <div className="ip-fill" style={{ width: `${(t / T.end) * 100}%` }} />
            <input
              className="ip-range"
              type="range"
              min={0}
              max={T.end}
              step={1000 / 60}
              value={t}
              aria-label="Position im Intro"
              onChange={(e) => cin.current?.seek?.(Number(e.target.value), false)}
            />
          </div>
          <div className="ip-row">
            <button onClick={toggle} title="Leertaste" aria-label={playing ? 'Pause' : 'Abspielen'}>
              {playing ? '❚❚' : '▶'}
            </button>
            <span className="ip-time">
              {mmss(t)} / {mmss(T.end)}
            </span>
            <span className="ip-seq">{seqLabel(seq.id, seq.label)}</span>
            <span className="ip-grow" />
            {[0.5, 1, 2].map((v) => (
              <button
                key={v}
                className={speed === v ? 'on' : ''}
                onClick={() => {
                  setSpeed(v);
                  cin.current?.setSpeed?.(v);
                }}
              >
                {v}×
              </button>
            ))}
            <button onClick={fullscreen} title="Vollbild (F)" aria-label="Vollbild">
              ⛶
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
