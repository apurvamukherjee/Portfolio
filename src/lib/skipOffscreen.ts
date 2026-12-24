/**
 * Switches on `content-visibility: auto` for the big sections, by marking the page `data-skips`.
 *
 * Not in Safari, nor in any browser on an iPhone or iPad, which are Safari inside: WebKit draws a
 * section that came back into view but lets every press fall through it, so nothing there works.
 */
export function skipOffscreen() {
  if (navigator.vendor.startsWith('Apple')) return
  document.documentElement.dataset.skips = ''
}
