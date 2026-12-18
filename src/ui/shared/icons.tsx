// Element icons (inline SVG, drawn in currentColor).
import type { Element } from '../../engine/types';

const PATHS: Record<Element, string> = {
  ember: '<path fill="currentColor" d="M12 2c1 4 6 6.5 6 12a6 6 0 0 1-12 0c0-3 1.6-5 3-7 .6 2 1.2 3 2.6 3.8C12.8 8 12.6 5 12 2z"/>',
  tide: '<path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" d="M2 9c2.5-3 5-3 7 0s4.5 3 7 0 4.5-3 6 0M2 16c2.5-3 5-3 7 0s4.5 3 7 0 4.5-3 6 0"/>',
  gale: '<path fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" d="M3 8h10a3 3 0 1 0-3-3M3 12.5h15a3 3 0 1 1-3 3M3 17h6"/>',
  frost: '<path fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" d="M12 2v20M3.3 7l17.4 10M3.3 17L20.7 7"/>',
  storm: '<path fill="currentColor" d="M13.5 2L5 13.5h5.5L9.5 22 19 9.5h-5.8z"/>',
  stone: '<path fill="currentColor" d="M12 2l8.7 5v10L12 22l-8.7-5V7z"/>',
};

export function ElementIcon({ el, size = '1em' }: { el: Element; size?: string | number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="ico" aria-hidden="true"
      style={{ color: `var(--${el})` }} dangerouslySetInnerHTML={{ __html: PATHS[el] }} />
  );
}
