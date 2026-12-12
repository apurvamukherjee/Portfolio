/**
 * Swap the built-in figure for a real 3D model of you.
 *
 * 1. Export a .glb (Blender: File > Export > glTF 2.0, format "glTF Binary"). Keep it under
 *    ~4 MB: decimate the mesh and use 1K-2K textures, since visitors download it on scroll.
 * 2. Drop it in public/assets/models/, e.g. public/assets/models/apurva.glb.
 * 3. Set url below to '/assets/models/apurva.glb'.
 *
 * Optional, picked up by name if your file has them:
 * - A mesh named "Screen": the scene paints the design / code / deploy / Visor screens onto it.
 * - An animation clip (the first one): scrubbed by scroll, so the clip plays as visitors scroll
 *   through the section and rewinds when they scroll back. A Mixamo clip works well here.
 *
 * Leave url as null to keep the built-in hooded figure.
 */
export const CUSTOM_MODEL: {
  url: string | null
  /** Uniform scale applied to the loaded scene. The built-in figure is about 1.8 units tall. */
  scale: number
  /** Where the model's origin sits, in scene units (the figure's feet sit near y = 0). */
  position: [number, number, number]
} = {
  url: null,
  scale: 1,
  position: [0, 0, 0],
}
