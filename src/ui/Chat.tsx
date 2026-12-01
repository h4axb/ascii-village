// A conversation, message by message: each message has the speaker's face in
// a square box with their name under it, and a framed bubble pointing at
// them. Mitchy (and any NPC) on the left, the player on the right.
//
//   [face]  ┌ bubble ─────┐                     ┌ bubble ┐  [face]
//   Mitchy  └─────────────┘                     └────────┘  Player
//
// Purely presentational; the owner builds the list (see src/CraftModal.tsx).
import { createContext, useContext, type ReactNode } from 'react';
import { FitSprite, type SpriteLook } from './FitSprite';
import { NEW_DESIGN } from '../design';
import { pixelAvatarUrl } from './pixelAvatar';
import mitchyAvatar from '../assets/design/mitchy.svg';

// the speaker of the message a bubble is in: its name tag (new design)
const SpeakerName = createContext('');

export interface Speaker {
  name: string;
  look: SpriteLook;
  solid?: { eyeRow?: number }; // the player's per-cell backing (see FitSprite)
  cover?: boolean; // crop a wide face to fill the box (the player's) instead of fitting it whole
  fill?: number; // how far the art fills the box (default 1.1 with cover, else 0.9)
}

export function Portrait({ who, side = 'left' }: { who: Speaker; side?: 'left' | 'right' }) {
  // the new design: pixel avatars (UMSETZUNGSPLAN 2) - Mitchy's drawn one, the player's built from the
  // current sprite (outfit included), cropped by the box (CSS)
  if (NEW_DESIGN)
    return (
      <div className="ds-portrait">
        <div
          className="ds-portrait-box ds-avatar"
          style={{ backgroundImage: side === 'left' && who.name === 'Mitchy' ? `url(${mitchyAvatar})` : pixelAvatarUrl(who.look, side === 'left' ? '#fbc08f' : '#a5d89a') }}
          role="img"
          aria-label={who.name}
        />
      </div>
    );
  return (
    <div className="ds-portrait">
      <div className="ds-portrait-box">
        <FitSprite look={who.look} solid={who.solid} cover={!!who.cover} fill={who.fill ?? (who.cover ? 1.1 : 0.9)} maxScale={3} />
      </div>
      <div className="ds-portrait-name">{who.name}</div>
    </div>
  );
}

// One message. `side` puts the face left (npc) or right (player); several
// bubbles in a row from the same speaker share one face.
export function ChatMessage({
  who,
  side,
  children,
}: {
  who: Speaker;
  side: 'left' | 'right';
  children: ReactNode; // one or more <Bubble>s
}) {
  return (
    <div className={'ds-msg ' + side}>
      <Portrait who={who} side={side} />
      <SpeakerName.Provider value={who.name}>
        <div className="ds-msg-bubbles">{children}</div>
      </SpeakerName.Provider>
    </div>
  );
}

// the ear of the new design's bubble (design/crafting-specs/bubble/bubble-plain.svg): at the top corner,
// in the bubble's colour (currentColor of .ds-bubble-ear, set in CSS)
const EAR = 'M9.75 24.5 C6.02 16.94 4.95 3.67 9.01 4.9 C13.55 6.28 12.49 17.38 25.5 15.09 L22 27 Z';

export function Bubble({ children, className }: { children: ReactNode; className?: string }) {
  const name = useContext(SpeakerName);
  return (
    <div className={'ds-bubble' + (className ? ' ' + className : '')}>
      {children}
      {/* the new design: the speaker's name tag and the ear on every chat bubble (CSS hides
          both on the result card) */}
      {NEW_DESIGN && name && (
        <>
          <span className="ds-bubble-tag" aria-hidden>
            {name}
          </span>
          <span className="ds-bubble-ear" aria-hidden>
            <svg viewBox="4 3 26 23" preserveAspectRatio="none">
              <path fill="currentColor" d={EAR} />
            </svg>
          </span>
        </>
      )}
    </div>
  );
}

// A framed box with the dashed corner brackets of the dialogue box.
export function Frame({ children, className, brackets = true }: { children: ReactNode; className?: string; brackets?: boolean }) {
  return (
    <div className={'ds-frame' + (className ? ' ' + className : '')}>
      {brackets && (
        <>
          <span className="ds-bracket tl" />
          <span className="ds-bracket tr" />
          <span className="ds-bracket bl" />
          <span className="ds-bracket br" />
        </>
      )}
      {children}
    </div>
  );
}
