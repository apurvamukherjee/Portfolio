/**
 * Lets one drop of ink fall from an element to the name at the bottom of the footer, in front of
 * everything between them, and says where it landed.
 */
export function spill(from: HTMLElement, footer: HTMLElement, colour: string, onLand: (clientX: number) => void) {
  const name = footer.querySelector<HTMLElement>('.ft-name')
  if (!name || !('animate' in name)) return
  const box = footer.getBoundingClientRect()
  const start = from.getBoundingClientRect()
  const x = start.left + start.width * (0.3 + Math.random() * 0.4)
  const top = start.bottom - box.top - 8
  const fall = name.getBoundingClientRect().top - box.top + name.clientHeight * 0.26 - top
  if (fall < 40) return

  const drop = document.createElement('span')
  drop.className = 'ft-drop'
  drop.setAttribute('aria-hidden', 'true')
  drop.style.cssText = `left:${x - box.left}px;top:${top}px;background:${colour}`
  footer.append(drop)
  drop
    .animate(
      [
        { transform: 'translate(-50%, -6px) scale(0.2)', easing: 'ease-out' },
        { transform: 'translate(-50%, 4px) scale(1, 1.1)', offset: 0.28, easing: 'cubic-bezier(0.55, 0, 0.9, 0.55)' },
        { transform: `translate(-50%, ${fall}px) scale(0.75, 1.6)` },
      ],
      { duration: 380 + Math.sqrt(fall) * 24 },
    )
    .finished.then(
      () => onLand(x),
      () => {},
    )
    .finally(() => drop.remove())
}
