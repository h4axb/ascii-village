// The rating of a finished craft in the new design (the /1 flow): Mitchy asks
// in the chat, the player's answers stand on the right, without a card. The
// workshop (CraftModal.tsx) owns the state and writes the questions and the
// thank-you as chat bubbles; this is what can be clicked:
//
//   vote   ▲ I like it / ▼ Not quite
//   tags   up to 3 tags: standard ones, other players' ones, own ones. "+ Add
//          your own tag" folds out into a text field: ↵ (or Enter) adds the
//          text as a picked tag and the field stays open for the next one; a
//          click anywhere else folds it in. Done is away meanwhile; it works
//          from the first tag on.
//
// Pure feedback: nothing here changes the game (src/feedback/). The old
// design (/alt) keeps CraftClarify.tsx RatingPanel.
import { useEffect, useRef, useState } from 'react';
import { mixed, OWN_CHIP, type RateStep } from './CraftClarify';
import { cleanTag, FEEDBACK_REASONS, POSITIVE_REASONS, TAG_MAX } from './feedback/schema';
import { IconEnter } from './ui';

const MAX_TAGS = 3;

export const RATE_Q = 'How did this craft turn out?';
export const VOTE_LABEL = { up: 'I like it', down: 'Not quite' } as const;
export const TAGS_Q = { up: 'What did you like?', down: 'What didn’t work for you?' } as const;
export const RATE_THANKS = 'Thanks for your feedback.';

export function RatingChat({
  vote,
  step,
  picked,
  ownOpen,
  own,
  peers,
  onVote,
  onPicked,
  onOwnOpen,
  onOwn,
  onDone,
}: {
  vote: 'up' | 'down' | null;
  step: RateStep;
  picked: string[]; // all picked tags, the player's own ones too
  ownOpen: boolean;
  own: string; // what stands in the own tag's field
  peers: { up: string[]; down: string[] };
  onVote: (v: 'up' | 'down') => void;
  onPicked: (p: string[]) => void;
  onOwnOpen: (open: boolean) => void;
  onOwn: (t: string) => void;
  onDone: () => void;
}) {
  const ownRef = useRef<HTMLSpanElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [refused, setRefused] = useState(false);

  useEffect(() => {
    if (!ownOpen) return;
    inputRef.current?.focus({ preventScroll: true });
    // folds on the click, not on the press: what is pressed must not move away
    // under the pointer (and marking text beyond the field is no click elsewhere)
    let outside = true;
    const isOut = (e: Event) => !ownRef.current?.contains(e.target as Node);
    const onDown = (e: PointerEvent) => void (outside = isOut(e));
    const onClick = (e: MouseEvent) => {
      if (outside && isOut(e)) onOwnOpen(false);
    };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('click', onClick, true);
    };
  }, [ownOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (step === 'done') return null;
  if (step === 'vote' || !vote)
    return (
      <div className="rate-chat">
        <div className="fb-vote-row">
          <button className="fb-vote-btn" onClick={() => onVote('up')}>
            ▲ {VOTE_LABEL.up}
          </button>
          <button className="fb-vote-btn" onClick={() => onVote('down')}>
            ▼ {VOTE_LABEL.down}
          </button>
        </div>
      </div>
    );

  const listed = mixed(vote === 'down' ? FEEDBACK_REASONS.filter((r) => r !== 'Other') : POSITIVE_REASONS, peers[vote]).map((t) => t.label);
  const labels = [...listed, ...picked.filter((t) => !listed.includes(t))];
  const full = picked.length >= MAX_TAGS;
  const toggle = (t: string) => {
    if (picked.includes(t)) onPicked(picked.filter((x) => x !== t));
    else if (!full) onPicked([...picked, t]);
  };
  const canAdd = !full && own.trim().length >= 2;
  const addOwn = () => {
    if (!canAdd) return;
    const t = cleanTag(own);
    if (!t) return setRefused(true);
    // the same words as a tag that is there: that one is picked
    const label = labels.find((l) => l.toLowerCase() === t.toLowerCase()) ?? t;
    if (!picked.includes(label)) onPicked([...picked, label]);
    onOwn('');
    inputRef.current?.focus();
  };

  return (
    <div className="rate-chat">
      <div className="fb-chips">
        {labels.map((label) => {
          const on = picked.includes(label);
          return (
            <button key={label} className={'fb-chip' + (on ? ' on' : '')} aria-pressed={on} disabled={!on && full} onClick={() => toggle(label)}>
              {label}
            </button>
          );
        })}
        <span className={'rate-own' + (ownOpen ? ' open' : '')} ref={ownRef}>
          <button className="fb-chip rate-own-label" disabled={!ownOpen && full} aria-expanded={ownOpen} tabIndex={ownOpen ? -1 : 0} onClick={() => onOwnOpen(true)}>
            {OWN_CHIP}
          </button>
          <span className="rate-own-field" aria-hidden={!ownOpen}>
            <input
              ref={inputRef}
              value={own}
              maxLength={TAG_MAX}
              readOnly={full}
              tabIndex={ownOpen ? 0 : -1}
              autoComplete="off"
              aria-label="Your tag"
              aria-invalid={refused || undefined}
              placeholder={full ? 'Up to 3 tags' : vote === 'down' ? '“Wings too small”' : '“Lovely wings”'}
              onChange={(e) => {
                setRefused(false);
                onOwn(e.target.value.slice(0, TAG_MAX));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  addOwn();
                }
                if (e.key !== 'Escape') e.stopPropagation(); // typing stays out of the world and the menus
              }}
            />
            <button type="button" className="rate-own-add" aria-label="Add tag" title="Add tag" disabled={!canAdd} tabIndex={ownOpen ? 0 : -1} onMouseDown={(e) => e.preventDefault()} onClick={addOwn}>
              <IconEnter size={20} />
            </button>
          </span>
        </span>
      </div>
      {refused && ownOpen && (
        <span className="rate-refused" role="alert">
          This tag can’t be used. Try other words.
        </span>
      )}
      <button className={'rate-done' + (ownOpen ? ' away' : '')} disabled={!picked.length} onClick={onDone}>
        Done
      </button>
    </div>
  );
}
