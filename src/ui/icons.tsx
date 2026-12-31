// Thin-line icons for the UI design system (see ./ui.css). One stroke width,
// round caps, drawn on a 24px grid and coloured by `currentColor`, so every
// icon matches the 1px frame lines around it at any size.
import type { ReactNode } from 'react';
import { PixelIcon } from './PixelIcon';
import { NEW_DESIGN } from '../design';
import coinSvg from '../assets/design/coin.svg';
import { CART, CART_COLORS, COIN, COIN_SMALL, COIN_COLORS } from './pixelIcons';

function Icon({ size = 22, children }: { size?: number; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

export type IconProps = { size?: number };

export const IconBack = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M20 12H5M11 6l-6 6 6 6" />
  </Icon>
);

// a right arrow, IconBack mirrored ("Tune future crafts", 10 px after the text)
// the Enter key: adds what was typed
export const IconEnter = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M19 6v5a3 3 0 0 1-3 3H5M9 10l-4 4 4 4" />
  </Icon>
);

export const IconArrowRight = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </Icon>
);

// a row that opens a page of its own
export const IconChevron = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M9.5 6l6 6-6 6" />
  </Icon>
);

export const IconClose = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

// currency: the gold clover coin (pixel art, ./pixelIcons.ts). The 16 px
// drawing at whole-pixel steps (16 up to 31 px), so it stays crisp in a line
// of text.
// (the new design: the gold coin from the coin bag, design/icons/coin.svg)
export const IconCoin = ({ size = 20 }: IconProps) =>
  NEW_DESIGN ? (
    <img src={coinSvg} width={size} height={size} alt="" aria-hidden className="ds-coin-icon" draggable={false} />
  ) : (
    <PixelIcon map={COIN_SMALL} colors={COIN_COLORS} px={Math.max(1, Math.floor(size / 16))} className="ds-coin-icon" />
  );

// "in inventory": a small tied pouch
export const IconBag = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M9 4h6l-1.5 3h-3z" />
    <path d="M10.5 7C6 9 5 13 5.5 16.5 6 19.5 8.5 20.5 12 20.5s6-1 6.5-4C19 13 18 9 13.5 7" />
  </Icon>
);

export const IconHand = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11" />
    <path d="M11 10V4.5a1.5 1.5 0 0 1 3 0V11" />
    <path d="M14 10.5V6a1.5 1.5 0 0 1 3 0v6.5" />
    <path d="M17 11a1.5 1.5 0 0 1 3 0v2.5a7 7 0 0 1-7 7h-1a6 6 0 0 1-4.9-2.6L4 14.3a1.6 1.6 0 0 1 2.6-1.8L8 14V9.5" />
  </Icon>
);

export const IconSprout = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M12 21v-9" />
    <path d="M12 12C12 8 9 6 4.5 6c0 4 3 6 7.5 6z" />
    <path d="M12 12c0-4 3-6 7.5-6 0 4-3 6-7.5 6z" />
  </Icon>
);

// "place in world": a folded map
export const IconMap = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M3.5 6.5 9 4l6 2.5L20.5 4v13.5L15 20l-6-2.5L3.5 20z" />
    <path d="M9 4v13.5M15 6.5V20" />
  </Icon>
);

// craft token: a coin-like disc with a spark
export const IconSpark = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6" />
  </Icon>
);

// the craft button: a small hammer
export const IconHammer = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M13.5 6.5 5 15a1.8 1.8 0 0 0 2.5 2.5L16 9" />
    <path d="M11.5 4.5 15 3l6 6-1.5 3.5-2-2-2 2-4-4 2-2z" />
  </Icon>
);

// past chats: a clock with a turn-back arrow
export const IconHistory = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M4 12a8 8 0 1 0 2.4-5.7" />
    <path d="M4 4v4h4" />
    <path d="M12 8v4.5l3 2" />
  </Icon>
);

// settings: a cog (8 teeth around a ring)
export const IconGear = ({ size }: IconProps) => (
  <Icon size={size}>
    <circle cx="12" cy="12" r="3.2" />
    <path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.8 1.8M16.7 16.7l1.8 1.8M5.5 18.5l1.8-1.8M16.7 7.3l1.8-1.8" />
    <circle cx="12" cy="12" r="6.4" />
  </Icon>
);

// the paint workshop (craft/PaintWorkshop.tsx)
export const IconUndo = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M9 5 4 10l5 5" />
    <path d="M4.5 10H14a5 5 0 0 1 0 10h-3" />
  </Icon>
);
export const IconRedo = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="m15 5 5 5-5 5" />
    <path d="M19.5 10H10a5 5 0 0 0 0 10h3" />
  </Icon>
);
export const IconPen = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M4 20l1.2-4.800L16 4.400a1.8 1.8 0 0 1 2.5 0l1.1 1.100a1.8 1.8 0 0 1 0 2.5L8.8 18.800z" />
    <path d="M14 6.400l3.6 3.6" />
  </Icon>
);
export const IconEraser = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M8.5 19.5 4 15a1.7 1.7 0 0 1 0-2.400l8.1-8.100a1.7 1.7 0 0 1 2.4 0l5 5a1.7 1.7 0 0 1 0 2.400l-7.6 7.600z" />
    <path d="M8 8.600l7.4 7.400M8.5 19.5H20" />
  </Icon>
);
export const IconPipette = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M12.5 9.5 5 17l-1 3 3-1 7.5-7.5" />
    <path d="M11 8l5 5M13 6.8 16 4a2.5 2.5 0 0 1 4 4l-2.8 3" />
  </Icon>
);
export const IconGrid = ({ size }: IconProps) => (
  <Icon size={size}>
    <rect x="4" y="4" width="16" height="16" rx="2.5" />
    <path d="M9.3 4v16M14.7 4v16M4 9.300h16M4 14.700h16" />
  </Icon>
);
// a brush, painting an item by hand
export const IconBrush = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M20.3 3.700c-3.600 1.300-7.600 4.900-9.800 8.300l2.600 2.600c3.400-2.200 6.200-6.800 7.200-10.900z" />
    <path d="M10.5 12.600c-2.300-.5-4 .8-4.300 3-.2 1.700-1 2.700-2.500 3.300 3.500 1.900 9 .9 9-3.300" />
  </Icon>
);
export const IconEye = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M2.8 12C5 8 8.2 6 12 6s7 2 9.2 6c-2.2 4-5.4 6-9.2 6s-7-2-9.2-6z" />
    <circle cx="12" cy="12" r="2.8" />
  </Icon>
);
export const IconPlus = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);
export const IconMinus = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M5 12h14" />
  </Icon>
);
export const IconSave = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M6 4h10l4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
    <path d="M8 4v4.500h6.500V4M7.500 20v-6.500h9V20" />
  </Icon>
);
export const IconCheck = ({ size }: IconProps) => (
  <Icon size={size}>
    <path d="M5 12.5 10 17.5 19.5 7" />
  </Icon>
);

// the shop's two modes, stacked under its back button, as pixel-art
// bookmarks: selling earns coins (the big clover coin), buying fills the cart
export const IconSell = () => <PixelIcon map={COIN} colors={COIN_COLORS} px={1} />;

export const IconBuy = () => <PixelIcon map={CART} colors={CART_COLORS} px={2} />;
