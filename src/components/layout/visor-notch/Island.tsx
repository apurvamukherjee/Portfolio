import { useEffect, useRef } from 'react';
import { useBattery } from './battery';
import { Closed, closedWidth } from './Closed';
import { Visualizer } from './Cover';
import { Home } from './Home';
import { Shelf } from './Shelf';
import { useNotch, type Tab } from './store';
import './audio';
import './Island.css';

const VISOR_SITE = 'https://apurvamukherjee.github.io/visor/';
const ACCENT = '#ff2d55';
const OPEN = { w: 640, h: 196 };
const CLOSED_H = 32;
// Same feel as Visor's default: open on hover, close shortly after the pointer leaves.
const CLOSE_DELAY_MS = 350;

const tabs: { id: Tab; label: string; path: string }[] = [
  { id: 'home', label: 'Home', path: 'M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z' },
  { id: 'shelf', label: 'Shelf', path: 'M4 13l2-8h12l2 8v6H4zm2.3 0H9a3 3 0 0 0 6 0h2.7l-1.4-6H7.7z' },
];

function Header() {
  const tab = useNotch((s) => s.tab);
  const setTab = useNotch((s) => s.setTab);
  const { supported, level, charging } = useBattery();
  return (
    <div className="island-header">
      <div className="island-tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} aria-label={t.label} className="island-tab" onClick={() => setTab(t.id)}>
            <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d={t.path} /></svg>
          </button>
        ))}
      </div>
      <a className="island-link" href={VISOR_SITE} target="_blank" rel="noopener noreferrer">View project ↗</a>
      {supported && (
        <span className="island-battery">
          {Math.round(level * 100)}%
          <span className={`island-battery-cell${charging ? ' is-charging' : ''}`}><i style={{ width: `${level * 100}%` }} /></span>
        </span>
      )}
    </div>
  );
}

// What the bar says once the island is open around it.
function BarHint() {
  const playing = useNotch((s) => s.playing);
  const sound = useNotch((s) => s.sound);
  return <span className="island-hint" aria-hidden>{playing ? <Visualizer playing={sound === 'on'} /> : 'press to play'}</span>;
}

export function Island() {
  const open = useNotch((s) => s.open);
  const tab = useNotch((s) => s.tab);
  const playing = useNotch((s) => s.playing);
  const setOpen = useNotch((s) => s.setOpen);
  const transient = useNotch((s) => s.transient);
  const timer = useNotch((s) => s.timerEnd !== null);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const enter = () => {
    clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const leave = () => {
    closeTimer.current = setTimeout(() => setOpen(false), CLOSE_DELAY_MS);
  };

  const press = () => {
    const notch = useNotch.getState();
    // Closed with music on, a tap only opens it; it shouldn't cut the song.
    if (notch.open || !notch.playing) notch.togglePlay();
    enter();
  };

  const rootRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLButtonElement>(null);

  // Touch has no hover-leave, and a programmatically opened island (see openNotch) was never hovered.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (rootRef.current?.contains(document.activeElement)) barRef.current?.focus();
      setOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);

  const size = open ? OPEN : { w: closedWidth(transient, timer), h: CLOSED_H };
  return (
    <div
      ref={rootRef}
      className={`island${open ? ' is-open' : ''}${playing ? ' is-playing' : ''}`}
      style={{ '--w': `${size.w}px`, '--h': `${size.h}px`, '--accent': ACCENT } as React.CSSProperties}
      onPointerEnter={(e) => e.pointerType === 'mouse' && enter()}
      onPointerLeave={(e) => e.pointerType === 'mouse' && leave()}
    >
      {/* The same button closed and open: hovering opens the island under the pointer, and a press that
          follows must still land on it. */}
      <button
        ref={barRef}
        className="island-hit"
        data-cursor={playing ? 'pause' : 'play'}
        aria-label={playing ? (open ? 'Pause the music' : 'Open the notch') : 'Play music in the notch'}
        aria-expanded={open}
        onClick={press}
      >
        {open ? <BarHint /> : <Closed />}
      </button>
      {open && (
        <div className="island-open">
          <Header />
          {tab === 'home' && <Home />}
          {tab === 'shelf' && <Shelf />}
        </div>
      )}
    </div>
  );
}
