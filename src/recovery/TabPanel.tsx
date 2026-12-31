// The game is open in two tabs (tabs.ts): the player says where it goes on.
import { useEffect, useState } from 'react';
import { Panel, PanelCloseContext } from '../ui';
import { closeThisTab, takeOver, type TabRole } from './tabs';
import { lastSavedAt, loadSave } from '../save';
import { lastSavedLine } from '../text';

export function TabPanel({ role }: { role: TabRole }) {
  const [sel, setSel] = useState(0);
  const [saved] = useState(() => lastSavedLine(lastSavedAt(), loadSave() !== null));
  const closed = role === 'closed';
  const options = [
    { label: 'Close this tab', sub: 'Continue in the other tab.', run: closeThisTab },
    { label: 'Play here', sub: 'The game will pause in the other tab.', run: () => void takeOver() },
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
  return (
    <div className="overlay tab-panel">
      <PanelCloseContext.Provider value={null}>
        {closed ? (
          <Panel title="This tab can be closed">
            <p className="ds-panel-text">The game is open in the other tab.</p>
          </Panel>
        ) : (
          <Panel title="ASCIIA BAY is open in another tab">
            <p className="ds-panel-text">
              Only one tab can run the game at a time.
              <br />
              {saved}
              <br />
              Which tab should stay active?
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
