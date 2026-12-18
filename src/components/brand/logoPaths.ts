/** Tracé vectoriel du logo d'origine. Ne pas retoucher sans validation de la marque. */
export const LOGO_VIEWBOX = { width: 1400, height: 871 } as const;
export const LOGO_STROKE_WIDTH = 70;

/** Le trait principal, dans l'ordre où la main le dessine. `length` sert à l'animation. */
export const logoStrokes = [
  {
    d: 'M948 281C972 330 981 420 996 470C1005 503 1030 503 1048 485C1090 450 1119 375 1119 290C1117 130 1035 35 920 35C838 35 790 80 755 137C731 180 715 193 700 193C685 193 669 180 645 137C612 80 562 35 480 35C360 35 281 150 281 290C281 460 400 625 537 722',
    length: 2294,
  },
  {
    d: 'M347 488C360 440 382 410 402 358L447 240C453 221 463 224 463 240C456 330 458 400 470 480C480 560 490 610 503 640C512 670 525 690 537 722',
    length: 795,
  },
  {
    d: 'M537 722C510 662 502 630 502 575C502 480 520 390 555 342C565 328 570 332 572 345C590 440 623 608 700 608C778 608 808 440 819 312C820 298 824 298 830 310C852 360 865 430 865 500C863 680 790 790 700 835',
    length: 1683,
  },
] as const;

export const logoDrop =
  'M698 310C680 310 661 325 661 357C661 400 675 455 697 474C720 455 734 400 734 357C734 325 716 310 698 310Z';
export const logoBrush =
  'M872 675C900 650 925 622 948 597C985 560 1030 600 1004 637C950 712 860 790 755 850C770 790 820 740 850 675Z';
export const logoDot = { cx: 928, cy: 164.5, rx: 50.5, ry: 46 } as const;

export const logoWaves = {
  leftInner: { d: 'M162 220C145 310 155 390 195 473', width: 68 },
  leftOuter: { d: 'M41 300C30 340 35 365 48 392', width: 66 },
  rightInner: { d: 'M1239 220C1260 310 1250 390 1208 473', width: 68 },
  rightOuter: { d: 'M1362 300C1373 340 1366 365 1353 392', width: 66 },
} as const;
