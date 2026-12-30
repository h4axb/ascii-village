// The game is open in two tabs (tabs.ts): the player says where it goes on.
import { useEffect, useState } from 'react';
import { Panel, PanelCloseContext } from '../ui';
import { closeThisTab, takeOver, type TabRole } from './tabs';
import { savedParts } from './time';
import { lastSavedAt } from '../save';

export function TabPanel({ role }: { role: TabRole }) {
  const [sel, setSel] = useState(0);
  const [at] = useState(lastSavedAt);
  const closed = role === 'closed';
  const options = [
    { label: 'Close this tab', sub: 'Keep playing in the other one.', run: closeThisTab },
    { label: 'Play in this tab', sub: 'The other one pauses.', run: () => void takeOver() },
  ];
  // every key is the panel's: the game below stands still
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^F\d+$/.test(e.key)) return; // the browser's own
      e.preventDefault();
      e.stopImmediatePropagation();
      if (closed || e.repeat) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Tab') setSel((s) => 1 - s);
      else if (e.key === 'Enter' || e.key === ' ') options[sel].run();
    };
    window.addEventListener('keydown', down, true);
    return () => window.removeEventListener('keydown', down, true);
  });
  const p = savedParts(at);
  return (
    <div className="overlay tab-panel">
      <PanelCloseContext.Provider value={null}>
        {closed ? (
          <Panel title="You can close this tab now">
            <p className="ds-panel-text">Your game continues in the other tab.</p>
          </Panel>
        ) : (
          <Panel title="Asciia Bay is open in another tab">
            <p className="ds-panel-text">
              Only one tab can play at a time.{' '}
              {p && (
                <>
                  Your progress was saved {p.day && `${p.day} `}at <b>{p.time}</b>.{' '}
                </>
              )}
              Where do you want to continue?
            </p>
            <div className="ds-options" role="listbox">
              {options.map((o, i) => (
                <button
                  key={o.label}
                  role="option"
                  aria-selected={i === sel}
                  className={'ds-option has-sub' + (i === sel ? ' sel' : '')}
                  onMouseEnter={() => setSel(i)}
                  onClick={o.run}
                >
                  <span className="ds-option-label">{o.label}</span>
                  <span className="ds-option-sub">{o.sub}</span>
                </button>
              ))}
            </div>
          </Panel>
        )}
      </PanelCloseContext.Provider>
    </div>
  );
}
