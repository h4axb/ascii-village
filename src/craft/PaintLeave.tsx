// Leaving the paint workshop always asks (its back and close buttons, Esc), and
// says so when the painting isn't saved yet.
import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { ChoicePanel, PanelCloseContext } from '../ui';
import type { PaintHandle } from './PaintWorkshop';

export type PaintWay = 'back' | 'close'; // a step back, or out of the panel

export function PaintLeave({ way, paint, text, onGo, onStay }: {
  way: PaintWay;
  paint: RefObject<PaintHandle>;
  text?: ReactNode; // what else happens on leaving
  onGo: (dropped: boolean) => void; // dropped: unsaved changes are to go
  onStay: () => void;
}) {
  // as it stood when the question came up: nothing can be painted meanwhile
  const [{ unsaved, empty }] = useState(() => ({ unsaved: !!paint.current?.unsaved(), empty: !!paint.current?.empty() }));
  const go = way === 'back' ? 'Go back' : 'Leave';
  const stay = { label: 'Keep painting', run: onStay };
  const drop = { label: 'Discard changes', run: () => onGo(true) };
  const save = { label: way === 'back' ? 'Save and go back' : 'Save and leave', run: () => (paint.current?.save(), onGo(false)) };
  const options = [
    // (an empty picture can't be saved: the safe choice comes first)
    ...(!unsaved ? [{ label: go, run: () => onGo(false) }, stay] : empty ? [stay, drop] : [save, drop, stay]),
  ];
  const [sel, setSel] = useState(0);
  const keys = useRef<(k: string) => boolean>(() => false);
  keys.current = (k) => {
    if (k === 'Escape') onStay();
    else if (k === 'Enter') options[sel].run();
    else if (k === 'ArrowDown') setSel((sel + 1) % options.length);
    else if (k === 'ArrowUp') setSel((sel + options.length - 1) % options.length);
    else return false;
    return true;
  };
  // capture phase, so neither the world nor the panel below gets them
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.repeat || !keys.current(e.key)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
    };
    window.addEventListener('keydown', h, true);
    return () => window.removeEventListener('keydown', h, true);
  }, []);
  return (
    <div className="cw3-scrim">
      {/* no X of its own: "Keep painting" is that */}
      <PanelCloseContext.Provider value={null}>
        <ChoicePanel
          title={unsaved ? (empty ? 'Discard changes?' : 'Save changes?') : way === 'back' ? 'Go back?' : 'Leave the workshop?'}
          question={
            (unsaved || text) && (
              <>
                {unsaved && (
                  <>
                    {empty ? (
                      'An empty design can’t be saved. Leaving will discard the latest edits.'
                    ) : (
                      <>
                        Leaving <b>without</b> saving will discard the latest edits.
                      </>
                    )}{' '}
                  </>
                )}
                {text}
              </>
            )
          }
          options={options.map((o) => o.label)}
          sel={sel}
          onSel={setSel}
          onPick={(i) => options[i].run()}
          keys={options.map((o) => (o.run === onStay ? 'Esc' : undefined))}
          enter
        />
      </PanelCloseContext.Provider>
    </div>
  );
}
