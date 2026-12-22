import { CanvasTexture, NearestFilter, SRGBColorSpace } from 'three'
import { paint } from '../ui/draw'
/** Turn an activation map into a crisp texture. */
export function mapTexture(w: number, h: number, f: (i: number) => [number, number, number]) {
  const cv = document.createElement('canvas')
  paint(cv, w, h, f)
  const t = new CanvasTexture(cv)
  t.magFilter = t.minFilter = NearestFilter; t.generateMipmaps = false; t.colorSpace = SRGBColorSpace
  return t
}
