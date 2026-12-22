/** One color and one kind of gradient per topic, used wherever that topic appears. The dark end sits under the words. */
export interface Hue { /** Dark end of the gradient as r g b, laid under white words. */ shade: string; bg: string; to: string; on: string; grad: string; art: Art }
export type Art = 'web' | 'contour' | 'chevrons' | 'pixels' | 'arcs' | 'tiles' | 'waves' | 'dots' | 'graph' | 'rays'
export const HUES = {
  // mesh: several soft pools of color
  violet: { shade: '53 36 158', bg: '#4A38C9', to: '#6E3FD8', on: '#FFFFFF', art: 'web', grad: 'radial-gradient(60% 75% at 92% 8%, #FF86C8, transparent 70%), radial-gradient(55% 70% at 100% 100%, #38B6FF, transparent 72%), radial-gradient(50% 60% at 55% 0%, #8E63FF, transparent 75%), linear-gradient(120deg, #35249E, #5A3FE0)' },
  // radial: rings spreading from a bright center
  blue: { shade: '18 58 143', bg: '#1B5FD0', to: '#1446A6', on: '#FFFFFF', art: 'contour', grad: 'radial-gradient(75% 105% at 78% 34%, #A6F0FF 0%, #55B9FF 24%, #1F74E8 50%, #164FB8 72%, #123A8F 100%)' },
  // conic: color turning around a point
  orange: { shade: '', bg: '#FF8246', to: '#FFB05A', on: '#17191D', art: 'chevrons', grad: 'conic-gradient(from 205deg at 72% 46%, #FFC04D, #FF8A3D 22%, #FF6B5E 45%, #FF9AA8 62%, #FFD98A 82%, #FFC04D)' },
  // linear: one long sweep
  green: { shade: '5 68 56', bg: '#0B7A5B', to: '#056B78', on: '#FFFFFF', art: 'pixels', grad: 'linear-gradient(105deg, #054438 0%, #08664F 38%, #19A57A 68%, #8FE388 88%, #E6F9A0 100%)' },
  // diagonal through three colors
  pink: { shade: '74 26 120', bg: '#A82B6E', to: '#7A2A9C', on: '#FFFFFF', art: 'arcs', grad: 'linear-gradient(48deg, #4A1A78 0%, #A3276F 42%, #F0567A 70%, #FFAF7A 100%)' },
  // glow from a corner
  yellow: { shade: '', bg: '#FFC83D', to: '#FFA36B', on: '#17191D', art: 'tiles', grad: 'radial-gradient(95% 130% at 100% 100%, #FF8E5E 0%, #FFB347 38%, #FFD652 66%, #FFF0A8 100%)' },
} satisfies Record<string, Hue>
const OF: Record<string, keyof typeof HUES> = {
  'neural-networks': 'violet', 'gradient-descent': 'blue', backpropagation: 'orange', 'computer-vision': 'green', transformers: 'pink', 'reinforcement-learning': 'yellow',
  'neural-network': 'violet', surfaces: 'blue', filters: 'green', cnn: 'green', attention: 'pink', transformer: 'pink',
}
export const hue = (id: string): Hue => HUES[OF[id] ?? 'violet']
export const hueVars = (id: string) => ({ '--h': hue(id).bg, '--h2': hue(id).to, '--on': hue(id).on, '--grad': hue(id).grad, ...(hue(id).shade && { '--shade': hue(id).shade }) }) as React.CSSProperties
