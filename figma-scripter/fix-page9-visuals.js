// ASCIIA BAY → Figma: visual fixes for Page 9 (run in the Scripter plugin, on Page 9)
// 1 crafting panel grid · 2 coin bag vector · 3 coin pill highlight · 4 chat-history ribbon · 5 quest/key bookmark notch
// Only touches layers inside the sections "01 — …" to "12 — …" that the transfer created.

const COIN_BAG_SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"1217\" height=\"1293\" viewBox=\"0 0 1217 1293\" fill=\"none\"><defs><linearGradient id=\"cloth\" x1=\"342\" y1=\"271\" x2=\"900\" y2=\"1206\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#EBA365\"/><stop offset=\".40\" stop-color=\"#D98A51\"/><stop offset=\".82\" stop-color=\"#CA7947\"/><stop offset=\"1\" stop-color=\"#A95E38\"/></linearGradient><linearGradient id=\"topcloth\" x1=\"300\" y1=\"295\" x2=\"881\" y2=\"567\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#F4B17B\"/><stop offset=\".65\" stop-color=\"#E39A60\"/><stop offset=\"1\" stop-color=\"#D2844B\"/></linearGradient><linearGradient id=\"inner\" x1=\"440\" y1=\"127\" x2=\"556\" y2=\"334\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#CC7E44\"/><stop offset=\"1\" stop-color=\"#92502F\"/></linearGradient><linearGradient id=\"rope\" x1=\"353\" y1=\"478\" x2=\"961\" y2=\"575\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#96502B\"/><stop offset=\".5\" stop-color=\"#6F391F\"/><stop offset=\"1\" stop-color=\"#9E5128\"/></linearGradient><linearGradient id=\"goldRim\" x1=\"418\" y1=\"626\" x2=\"753\" y2=\"1017\" gradientUnits=\"userSpaceOnUse\"><stop offset=\"0\" stop-color=\"#F7D970\"/><stop offset=\".35\" stop-color=\"#F7B92C\"/><stop offset=\".78\" stop-color=\"#FFCF41\"/><stop offset=\"1\" stop-color=\"#B75D18\"/></linearGradient><linearGradient id=\"goldFace\" x1=\"454\" y1=\"666\" x2=\"691\" y2=\"984\" gradientUnits=\"userSpaceOnUse\"><stop stop-color=\"#FBC64B\"/><stop offset=\".55\" stop-color=\"#F7A51F\"/><stop offset=\"1\" stop-color=\"#E48A13\"/></linearGradient><pattern id=\"dots\" width=\"26\" height=\"26\" patternUnits=\"userSpaceOnUse\" patternTransform=\"rotate(12)\"><circle cx=\"6\" cy=\"6\" r=\"4.7\" fill=\"#894C2E\" opacity=\".55\"/></pattern><pattern id=\"fineDots\" width=\"11\" height=\"11\" patternUnits=\"userSpaceOnUse\"><circle cx=\"2.5\" cy=\"2.5\" r=\"1.25\" fill=\"#CF792D\" opacity=\".22\"/></pattern><clipPath id=\"bagClip\"><path d=\"M358 473 C295 562 219 662 176 811 C128 978 155 1082 239 1148 C355 1241 720 1252 878 1164 C1034 1076 1021 908 970 777 C919 657 839 554 775 476 Z\"/></clipPath><clipPath id=\"coinClip\"><circle cx=\"580\" cy=\"825\" r=\"171\"/></clipPath></defs><!-- pouch body --><path d=\"M358 473 C295 562 219 662 176 811 C128 978 155 1082 239 1148 C355 1241 720 1252 878 1164 C1034 1076 1021 908 970 777 C919 657 839 554 775 476 Z\" fill=\"url(#cloth)\"/><g clip-path=\"url(#bagClip)\"><path d=\"M291 522 C356 625 303 698 260 843 C212 997 277 1096 400 1134 C575 1191 846 1132 942 984 C936 1080 884 1183 780 1212 C578 1280 274 1228 174 1090 C101 986 176 716 291 522Z\" fill=\"#F7BD7A\" opacity=\".23\"/><path d=\"M910 622 C985 782 1001 1022 920 1118 C841 1208 690 1232 522 1228 C741 1161 904 1010 909 813Z\" fill=\"#A85A38\" opacity=\".26\"/><path d=\"M222 665 C215 835 255 1032 391 1147 C287 1118 210 1060 182 960 C165 855 183 747 222 665Z\" fill=\"#EDAA6F\" opacity=\".27\"/><path d=\"M240 781 C218 923 280 1053 393 1139 L735 1200 C540 1219 329 1173 220 1070 C166 1009 167 895 240 781Z\" fill=\"url(#dots)\" opacity=\".8\"/><ellipse cx=\"547\" cy=\"1145\" rx=\"380\" ry=\"110\" fill=\"#9D5938\" opacity=\".08\"/></g><!-- wavy open mouth and upper fabric --><path d=\"M219 321 C229 280 270 262 309 250 C365 231 371 159 427 156 C478 146 490 196 546 191 C583 187 595 123 660 118 C713 110 736 155 786 149 C836 142 864 91 900 117 C941 150 904 238 882 290 C849 370 806 431 768 483 C674 518 430 526 357 486 C302 444 213 402 219 321Z\" fill=\"url(#inner)\"/><path d=\"M218 328 C238 345 265 344 303 330 C350 315 363 273 427 270 C489 267 512 307 557 296 C617 282 636 218 687 215 C743 208 762 246 808 234 C850 224 885 177 916 164 C919 238 845 371 776 482 C669 517 463 525 357 486 C302 447 208 383 218 328Z\" fill=\"url(#topcloth)\"/><!-- broad soft folds, no black outlines --><path d=\"M344 370 C374 335 411 360 429 403 C438 430 454 439 478 413 C508 376 500 292 547 300 C576 308 560 391 583 418 C616 456 663 321 703 309 C733 301 730 361 723 405 C758 378 776 317 819 312 C846 307 825 370 801 431 C764 493 715 502 677 488 C635 475 597 462 561 487 C517 515 475 480 449 457 C421 427 399 421 376 446 C348 476 314 419 344 370Z\" fill=\"#AF663D\" opacity=\".65\"/><path d=\"M383 529 C345 576 318 619 338 645 C354 658 386 608 414 580 C408 634 428 652 451 626 C477 594 495 537 519 532 C520 615 532 633 561 608 C589 575 594 533 610 526 C632 593 663 631 691 606 C702 595 695 555 691 538 C728 587 753 610 780 590 C809 567 784 530 763 497Z\" fill=\"#AA5E3B\" opacity=\".45\"/><!-- drawstring rope with loop --><path d=\"M747 481 C803 404 864 346 901 350 C958 355 938 401 904 428 C873 452 828 463 770 491\" stroke=\"url(#rope)\" stroke-width=\"24\" stroke-linecap=\"round\"/><path d=\"M760 492 C847 484 912 508 925 543 C934 566 908 570 888 550 C856 520 812 502 760 492\" stroke=\"url(#rope)\" stroke-width=\"24\" stroke-linecap=\"round\"/><path d=\"M758 497 C806 542 828 571 807 616\" stroke=\"#874523\" stroke-width=\"26\" stroke-linecap=\"round\"/><path d=\"M371 500 C494 517 627 504 744 482\" stroke=\"url(#rope)\" stroke-width=\"33\" stroke-linecap=\"round\"/><circle cx=\"751\" cy=\"480\" r=\"35\" fill=\"#97532C\"/><circle cx=\"744\" cy=\"471\" r=\"14\" fill=\"#AD6536\" opacity=\".5\"/><!-- golden coin --><circle cx=\"580\" cy=\"827\" r=\"194\" fill=\"#A55D25\" opacity=\".20\"/><circle cx=\"580\" cy=\"827\" r=\"189\" fill=\"#C77717\"/><circle cx=\"580\" cy=\"818\" r=\"183\" fill=\"url(#goldRim)\"/><circle cx=\"580\" cy=\"816\" r=\"168\" fill=\"#FCE17E\"/><circle cx=\"580\" cy=\"826\" r=\"154\" fill=\"url(#goldFace)\"/><g clip-path=\"url(#coinClip)\"><rect x=\"475\" y=\"658\" width=\"225\" height=\"238\" fill=\"url(#fineDots)\" opacity=\".8\"/></g><path d=\"M476 734 C488 704 511 687 530 681\" stroke=\"#FFF2B0\" stroke-width=\"24\" stroke-linecap=\"round\"/><path d=\"M653 955 C669 946 685 932 690 912\" stroke=\"#FFE384\" stroke-width=\"20\" stroke-linecap=\"round\"/><!-- six-armed asterisk, cream, rounded ends --><g transform=\"translate(580 830)\" stroke=\"#FFF2D0\" stroke-width=\"25\" stroke-linecap=\"round\"><path d=\"M0 -71V71\"/><path d=\"M-61 -36L61 36\"/><path d=\"M-61 36L61 -36\"/></g></svg>";
const RIBBON_SVG = "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"50\" height=\"77\" viewBox=\"0 0 50 77\"><path d=\"M2 3H38A12 12 0 0 1 50 15V77L26 66.6L2 77Z\" fill=\"#8a6a24\"/><path d=\"M0 0H36A12 12 0 0 1 48 12V74L24 63.6L0 74Z\" fill=\"#ffda6e\"/></svg>";
const GRID_TILE_HASH = '3dd5664aafd417ce6e028b615288053e1415f05e';

const page = figma.currentPage;
if (page.name !== 'Page 9') throw new Error('Open Page 9 first, then run again.');
const sections = page.children.filter(n => n.type === 'SECTION' && /^\d\d — /.test(n.name));
if (!sections.length) throw new Error('No transfer sections found on this page.');
const findAll = (pred) => sections.flatMap(s => s.findAll(pred));
const report = {};
const count = (k) => { report[k] = (report[k] || 0) + 1; };

// a home for the shared components: below the screens of section 12
const sec12 = sections.find(s => s.name.startsWith('12 —'));
let shelf = sec12 && sec12.findChild(n => n.name === 'Components (shared)');
if (sec12 && !shelf) {
  shelf = figma.createFrame();
  shelf.name = 'Components (shared)';
  shelf.fills = [];
  sec12.appendChild(shelf);
  shelf.x = 160; shelf.y = sec12.height + 40;
  shelf.resize(600, 200);
  sec12.resizeWithoutConstraints(sec12.width, sec12.height + 320);
}
function component(name, svg, w, h, x) {
  let c = shelf && shelf.findChild(n => n.type === 'COMPONENT' && n.name === name);
  if (c) return c;
  c = figma.createComponent();
  c.name = name;
  c.fills = [];
  c.resize(w, h);
  const v = figma.createNodeFromSvg(svg);
  v.name = 'vector';
  c.appendChild(v);
  v.resize(w, h); v.x = 0; v.y = 0;
  if (shelf) { shelf.appendChild(c); c.x = x; c.y = 40; } else { page.appendChild(c); }
  return c;
}

// 1 · crafting panel: cream base + 22 px grid + radial vignette (design-v2.css .ds-frame.cw3)
{
  const C = { r: 246 / 255, g: 241 / 255, b: 227 / 255 };
  const k = 1 / Math.SQRT2, o = 0.5 - 0.5 * k;
  const fills = [
    { type: 'SOLID', color: C, opacity: 0.94 },
    { type: 'IMAGE', imageHash: GRID_TILE_HASH, scaleMode: 'TILE', scalingFactor: 0.5 },
    { type: 'GRADIENT_RADIAL', gradientTransform: [[k, 0, o], [0, k, o]], gradientStops: [
      { position: 0, color: { ...C, a: 0 } }, { position: 0.4, color: { ...C, a: 0.2 } },
      { position: 0.75, color: { ...C, a: 0.6 } }, { position: 1, color: { ...C, a: 0.92 } }] },
  ];
  for (const f of findAll(n => n.type === 'FRAME' && n.name === 'ds-frame.cw3')) { f.fills = fills; count('crafting panels: grid'); }
  for (const n of page.children.filter(n => n.name.startsWith('grid-tile'))) n.remove();
}

// 2 · coin bag: the game's own coin-bag.svg as a component, instead of the captured picture
{
  const bag = component('Coin bag', COIN_BAG_SVG, 64, 68, 0);
  const rects = findAll(n => n.type === 'RECTANGLE' && n.name.startsWith('img/background') &&
    n.parent && n.parent.type === 'FRAME' && n.parent.name === 'span' &&
    n.parent.parent && /hud-coins|ds-currency/.test(n.parent.parent.name));
  for (const r of rects) {
    const box = r.parent;
    const inst = bag.createInstance();
    box.insertChild(box.children.indexOf(r), inst);
    inst.resize(box.width, box.height); inst.x = 0; inst.y = 0;
    inst.name = 'Coin bag';
    r.remove();
    count('coin bags: vector');
  }
}

// 3 · coin pill highlight: top + right edge only, top half only (the ::after rim)
{
  const rims = findAll(n => n.type === 'FRAME' && n.name === 'span' && n.parent && /hud-coins|ds-currency/.test(n.parent.name) &&
    Array.isArray(n.strokes) && n.strokes.length > 0);
  for (const f of rims) {
    const w = f.width, h = f.height, t = 2.5;
    const r = h / 2 - t / 2, cx = w - h / 2;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<path d="M0 ' + t / 2 + 'H' + cx + 'A' + r + ' ' + r + ' 0 0 1 ' + (w - t / 2) + ' ' + h / 2 + '" fill="none" stroke="#fffbe9" stroke-opacity="0.95" stroke-width="' + t + '"/></svg>';
    const v = figma.createNodeFromSvg(svg);
    v.name = 'highlight rim (top + right)';
    f.strokes = [];
    f.appendChild(v); v.x = 0; v.y = 0;
    count('coin pill rims: vector arc');
  }
}

// 4 · chat-history bookmark ribbon (desktop shape from the CSS data URI)
{
  const ribbon = component('Bookmark ribbon · chat history', RIBBON_SVG, 50, 77, 120);
  const rects = findAll(n => n.type === 'RECTANGLE' && n.name.startsWith('img/background') &&
    n.parent && /^btn · (show|hide) chat history/.test(n.parent.name));
  for (const r of rects) {
    const box = r.parent;
    const inst = ribbon.createInstance();
    box.insertChild(box.children.indexOf(r), inst);
    inst.resize(box.width, box.height); inst.x = 0; inst.y = 0;
    inst.name = 'Bookmark ribbon';
    r.remove();
    count('history bookmarks: vector');
  }
}

// 5 · quest / key bookmarks: notched bottom (clip-path) + 2/3 px ochre drop shadow
{
  const tabs = findAll(n => n.type === 'FRAME' && n.parent && n.parent.name === 'qp-tabs' && !n.findChild(c => c.name === 'bookmark shape'));
  for (const f of tabs) {
    const fill = (Array.isArray(f.fills) && f.fills[0] && f.fills[0].type === 'SOLID') ? f.fills[0].color : { r: 0.973, g: 0.91, b: 0.722 };
    const hex = '#' + [fill.r, fill.g, fill.b].map(x => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
    const w = f.width, h = f.height;
    const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '" viewBox="0 0 ' + w + ' ' + h + '">' +
      '<path d="M0 0H' + (w - 12) + 'A12 12 0 0 1 ' + w + ' 12V' + h + 'L' + w / 2 + ' ' + (h * 0.86) + 'L0 ' + h + 'Z" fill="' + hex + '"/></svg>';
    const v = figma.createNodeFromSvg(svg);
    v.name = 'bookmark shape';
    v.effects = [{ type: 'DROP_SHADOW', color: { r: 0.541, g: 0.416, b: 0.141, a: 1 }, offset: { x: 2, y: 3 }, radius: 0, spread: 0, visible: true, blendMode: 'NORMAL' }];
    f.fills = [];
    f.topRightRadius = 0;
    f.clipsContent = false;
    f.insertChild(0, v); v.x = 0; v.y = 0;
    count('quest/key bookmarks: notch');
  }
}

print(report);
