// Element presentation: theme colours (also exposed as CSS variables) and SVG icons.
'use strict';

const EL_COLOR = {};
{
  const base = { ember: PALETTE.red, tide: PALETTE.blue, gale: PALETTE.yellow, stone: PALETTE.green };
  for (const el of ELS) {
    const c = new THREE.Color(base[el]);
    if (PALETTE.mode === 'light') c.lerp(new THREE.Color(PALETTE.foreground), 0.25);
    EL_COLOR[el] = '#' + c.getHexString();
    document.documentElement.style.setProperty(`--${el}`, EL_COLOR[el]);
  }
}
const ICON = {
  ember: '<svg viewBox="0 0 24 24" class="ico"><path fill="currentColor" d="M12 2c1 4 6 6.5 6 12a6 6 0 0 1-12 0c0-3 1.6-5 3-7 .6 2 1.2 3 2.6 3.8C12.8 8 12.6 5 12 2z"/></svg>',
  tide: '<svg viewBox="0 0 24 24" class="ico"><path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" d="M2 9c2.5-3 5-3 7 0s4.5 3 7 0 4.5-3 6 0M2 16c2.5-3 5-3 7 0s4.5 3 7 0 4.5-3 6 0"/></svg>',
  gale: '<svg viewBox="0 0 24 24" class="ico"><path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" d="M3 8h10a3 3 0 1 0-3-3M3 12.5h15a3 3 0 1 1-3 3M3 17h6"/></svg>',
  stone: '<svg viewBox="0 0 24 24" class="ico"><path fill="currentColor" d="M12 2l8.7 5v10L12 22l-8.7-5V7z"/></svg>',
};
