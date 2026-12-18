/**
 * Stand-in for the 3D figure: shown at once while the 3D loads (then cross-faded away), and
 * kept for browsers without WebGL 2, when the GPU drops the context or the model can't load. It
 * is a render of the same model from the hero's camera, so the two match.
 */
export function HoodiePoster() {
  return (
    <img
      className="ws-poster-img"
      src={`${import.meta.env.BASE_URL}assets/models/figure-poster.webp`}
      alt=""
      width={900}
      height={900}
      decoding="async"
      draggable={false}
    />
  )
}
