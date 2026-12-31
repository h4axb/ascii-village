// The right-hand detail column. New design: a soft card that only shows the
// item (price and amount in one tag, picture, name and text centred, the
// prompt folded away) and the action buttons on their own below it. Old
// design (/alt): the item's picture beside its name and a few
// stat rows, a rule, the description, a rule, then full-width action
// buttons. Every section is optional so other panels (shop, crafting,
// storage) can reuse the same structure.
import { useState, type ReactNode } from 'react';
import { NEW_DESIGN } from '../design';
import { FitSprite, type SpriteLook } from './FitSprite';
import { IconChevron, IconCoin } from './icons';

export interface Stat {
  icon: ReactNode;
  value: ReactNode;
  label: string;
}

export interface Action {
  icon?: ReactNode;
  label: string;
  key?: string; // its key, small behind the label
  onClick: () => void;
  disabled?: boolean;
  // default: the outlined action button. 'go': the one primary action of a
  // screen, green once enabled. 'link': a small underlined help action that
  // must not compete with the others.
  variant?: 'default' | 'go' | 'link';
}

// price and amount, top right on the new design's card
export interface ItemTag {
  price?: number;
  amount?: string; // "×3", "2 left", "In hand"
}

// the text the item was crafted with, opened by a click
function ItemPrompt({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={'ds-item-prompt' + (open ? ' open' : '')}>
      <button
        type="button"
        aria-expanded={open}
        // a click leaves the focus where it was, so Enter stays the window's own
        onMouseDown={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
        }}
        onClick={() => setOpen(!open)}
      >
        <IconChevron />
        <span>Your description</span>
      </button>
      {open && <p>“{text}”</p>}
    </div>
  );
}

export function DetailPanel({
  look,
  title,
  titleAside,
  stats = [],
  tag,
  prompt,
  children,
  extra,
  actions = [],
  empty,
  faded,
}: {
  look?: SpriteLook;
  title?: string;
  titleAside?: ReactNode; // right of the title, e.g. the item's coin value
  stats?: Stat[];
  tag?: ItemTag; // new design: shown instead of titleAside and stats
  prompt?: string; // new design
  children?: ReactNode; // description block
  extra?: ReactNode; // a screen-specific block under the description (e.g. payment controls)
  actions?: Action[];
  faded?: boolean; // the picture steps back (sold out)
  empty?: ReactNode; // shown instead when nothing is selected
}) {
  if (!look || !title) {
    return <aside className="ds-detail ds-detail-empty">{empty}</aside>;
  }
  const buttons = actions.length > 0 && (
    <div className="ds-actions">
      {actions.map((a) =>
        a.variant === 'link' ? (
          <button key={a.label} className="ds-link" onClick={a.onClick} disabled={a.disabled}>
            {a.label}
          </button>
        ) : (
          <button
            key={a.label}
            className={'ds-action' + (a.variant === 'go' ? ' go' : '')}
            onClick={a.onClick}
            disabled={a.disabled}
          >
            {(a.icon || !NEW_DESIGN) && <span className="ds-action-icon">{a.icon}</span>}
            <span>
              {a.label}
              {a.key && <span className="ds-option-key"> [{a.key}]</span>}
            </span>
          </button>
        ),
      )}
    </div>
  );
  const statRows = stats.map((s) => (
    <div key={s.label} className="ds-stat">
      <span className="ds-stat-icon">{s.icon}</span>
      <span className="ds-stat-value">{s.value}</span>
      <span className="ds-stat-label">{s.label}</span>
    </div>
  ));
  if (NEW_DESIGN)
    return (
      <aside className="ds-detail">
        <div className={'ds-item' + (faded ? ' faded' : '')}>
          {tag && (tag.price !== undefined || tag.amount) && (
            <div className="ds-item-tag">
              {tag.price !== undefined && (
                <span>
                  <IconCoin size={18} /> {tag.price}
                </span>
              )}
              {tag.amount && <b>{tag.amount}</b>}
            </div>
          )}
          <FitSprite className="ds-detail-art" look={look} fill={0.8} maxScale={2.6} cells />
          <div className="ds-detail-title">{title}</div>
          {children && <div className="ds-detail-desc">{children}</div>}
          {!tag && statRows}
          {prompt && <ItemPrompt key={title + prompt} text={prompt} />}
          {extra}
        </div>
        {buttons}
      </aside>
    );
  return (
    <aside className="ds-detail">
      <div className="ds-detail-head">
        <FitSprite className="ds-detail-art" look={look} fill={0.8} maxScale={2.6} cells />
        <div className="ds-detail-titles">
          <div className="ds-detail-title">
            <span>{title}</span>
            {titleAside && <span className="ds-detail-title-aside">{titleAside}</span>}
          </div>
          {statRows}
        </div>
      </div>
      {children && <div className="ds-detail-desc">{children}</div>}
      {extra}
      {buttons}
    </aside>
  );
}
