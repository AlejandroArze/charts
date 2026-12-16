// The Outliners logo in each chart's background watermark, above Vela's «SYMBOL · timeframe».
// Vela builds the watermark (div.vela-watermark: the mark, then the replay line) inside every
// chart it creates; this puts the logo first in it. The logo is an inline SVG filled with
// `currentColor`, so it takes the watermark's own color and faintness: white on the dark
// theme, black on the light one (the brandbook's versions). Vela's PNG export draws the
// watermark's inline SVG shapes too, so the logo is also in screenshots.
import LOGO from '../brand/horizontal.svg?raw';

const LOGO_CLASS = 'oc-wm-logo';

function decorate(mark: Element): void {
    if (mark.firstElementChild?.classList.contains(LOGO_CLASS)) return;
    const holder = document.createElement('template');
    holder.innerHTML = LOGO.trim();
    const svg = holder.content.firstElementChild;
    if (!svg) return;
    svg.classList.add(LOGO_CLASS);
    mark.prepend(svg);
}

export function registerWatermarkLogo(): void {
    const marks = document.getElementsByClassName('vela-watermark'); // live: charts come and go
    let queued = false;
    const pass = (): void => {
        queued = false;
        for (const mark of Array.from(marks)) decorate(mark);
    };
    // One pass per frame at most, whatever the number of DOM changes.
    new MutationObserver(() => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(pass);
    }).observe(document.getElementById('app') ?? document.body, { childList: true, subtree: true });
    pass();
}
