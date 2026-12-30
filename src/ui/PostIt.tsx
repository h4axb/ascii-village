// The shop's Buy / Sell switch in the new design: two post-its at the sheet's left edge, the
// quest panel's bookmarks (quest/QuestPanel.tsx TabArt) mirrored, blue and pink like there. The
// picked one lies on the paper, the other one is tucked under it. Look: design-v2.css .ds-flag.
const FLAG_PATH = 'M87 0H2.6Q0 0 1 2.4L9.3 19.5Q10 21 9.3 22.5L1 39.6Q0 42 2.6 42H87Q90 42 90 39V3Q90 0 87 0Z';
const ICONS = {
  buy: 'M18.5 12.500h3l2.600 11.500h9.800l2.300-8.200h-13.200M25.600 28.700h.1M32.600 28.700h.1',
  sell: 'M29 12a9 9 0 1 0 0 18a9 9 0 1 0 0-18zM29 16.500v9M31.600 18.600c-.6-.8-1.500-1-2.600-1c-1.500 0-2.600.6-2.600 1.700c0 2.500 5.300 1 5.300 3.500c0 1.100-1.200 1.700-2.700 1.700c-1.200 0-2.200-.4-2.800-1.200',
};

export function ShopFlags({ tab, onTab }: { tab: 'buy' | 'sell'; onTab: (t: 'buy' | 'sell') => void }) {
  return (
    <>
      {(['buy', 'sell'] as const).map((t) => (
        <button
          key={t}
          className={`ds-flag ${t}${tab === t ? ' on' : ''}`}
          onClick={() => onTab(t)}
          aria-label={t === 'sell' ? 'Sell' : 'Buy'}
          aria-pressed={tab === t}
          title={t === 'sell' ? 'Sell' : 'Buy'}
        >
          <svg width="94" height="45" viewBox="0 0 94 45" aria-hidden>
            <path className="ds-flag-edge" d={FLAG_PATH} />
            <path className="ds-flag-face" d={FLAG_PATH} />
            <path className="ds-flag-icon" d={ICONS[t]} />
          </svg>
        </button>
      ))}
    </>
  );
}
