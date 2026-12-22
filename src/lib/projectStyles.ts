import type { IconType } from 'react-icons'
import { TbBrandApple, TbBrandReactNative, TbBrowser, TbDeviceGamepad2Filled, TbDeviceMobileFilled, TbFlaskFilled } from 'react-icons/tb'
import type { ShelfCategory } from '../data/projects'

/** Book-cloth tones, assigned by spine identity so a project keeps its color across reorders. */
export const CLOTH = [
  'bg-cloth-1', 'bg-cloth-2', 'bg-cloth-3', 'bg-cloth-4',
  'bg-cloth-5', 'bg-cloth-6', 'bg-cloth-7', 'bg-cloth-8',
] as const

/** Woven cloth: two hairline gratings at opposing angles, at an opacity you read as texture
 *  rather than see as stripes. */
export const CLOTH_WEAVE = {
  backgroundImage:
    'repeating-linear-gradient(90deg, rgba(255,255,255,0.035) 0 1px, transparent 1px 3px), repeating-linear-gradient(0deg, rgba(0,0,0,0.05) 0 1px, transparent 1px 3px)',
}

/** Small foil-stamp glyph per category, embossed near the base of each book spine. */
export const CATEGORY_ICON: Record<ShelfCategory, IconType> = {
  mac: TbBrandApple,
  web: TbBrowser,
  games: TbDeviceGamepad2Filled,
  apps: TbDeviceMobileFilled,
  native: TbBrandReactNative,
  exp: TbFlaskFilled,
}
