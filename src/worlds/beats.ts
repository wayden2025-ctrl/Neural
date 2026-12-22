import type { Shot } from './stage'
/** Captions for the pinned openings. Every number here is checked in src/worlds/worlds.test.ts. */
export interface Beat { at: number; h: string; p: string }
export const BEATS: Record<string, Beat[]> = {
  'neural-network': [
    { at: 0.26, h: 'No straight line works', p: 'A ring of gold points surrounds the blue ones. One straight cut across this sheet can never separate them.' },
    { at: 0.5, h: 'Three neurons bend the sheet', p: 'Each hidden neuron gives every point one new coordinate. Three neurons turn a flat sheet into this shape.' },
    { at: 0.86, h: 'Now one flat cut is enough', p: 'The last neuron slices the bent sheet at one height. All 220 points land on the correct side.' }],
  'gradient-descent': [
    { at: 0.22, h: '1,500 random starts', p: 'Each light is one setting of the weights. The height below it is how wrong the network would be.' },
    { at: 0.48, h: 'Each step goes downhill', p: 'A light only feels the slope beneath it. It steps the steepest way down, then checks the slope again.' },
    { at: 0.86, h: 'Speed carries more of them home', p: 'Plain descent brought 183 lights to the lowest point. Momentum, from the same starts, brought 426.' }],
  backpropagation: [
    { at: 0.26, h: 'A guess runs forward', p: 'Brighter blue connections add more to the total. The network answers 54%. The right answer was 0%.' },
    { at: 0.53, h: 'The blame runs back', p: 'Orange shows how much each connection adds to the mistake. Thicker means it matters more.' },
    { at: 0.86, h: '361 numbers shift at once', p: 'Each one moves a little against its share of the blame. After a single step the answer drops from 54% to 28%.' }],
  cnn: [
    { at: 0.24, h: 'A picture is a grid of numbers', p: 'There are 784 squares here. Deeper, brighter blocks hold more ink.' },
    { at: 0.5, h: 'Eight filters look for strokes', p: 'Each small filter slides over the whole digit. Its map lights up where it finds its own pattern.' },
    { at: 0.86, h: 'The strokes add up to a 7', p: 'Sixteen smaller maps combine the strokes. Ten bars show the result, and the 7 wins with 98%.' }],
  attention: [
    { at: 0.27, h: 'Every word looks back', p: 'Each arc joins a word to an earlier one. A thicker arc means it takes more from that word.' },
    { at: 0.56, h: 'Eight heads look for different things', p: 'Each color is one attention head. They all read the same sentence and follow different words.' },
    { at: 0.86, h: 'One head finds the hat', p: 'To finish “the hat is”, this head gives 98% of its attention to the earlier “hat”. The model then says “blue”.' }],
  'reinforcement-learning': [
    { at: 0.22, h: 'It starts out knowing nothing', p: 'Every open square is flat. The agent wanders until it happens to reach the green goal. Red squares end the run.' },
    { at: 0.5, h: 'The reward spreads backward', p: 'Squares near the goal gain value first, then the squares before them. Taller means more reward to come.' },
    { at: 0.86, h: 'Now it can climb to the goal', p: 'After 6,000 tries, the agent takes the best move it knows from every square. This route needs 21 moves.' }],
}
export const SHOTS: Record<string, Shot[]> = {
  'neural-network': [[0, [8, 6.4, 13], [0, -0.6, 0]], [0.24, [0.5, 14, 8], [0, 0, -0.6]], [0.52, [10, 5.4, 13], [0, 0.5, 0]], [0.8, [14, 3.4, 10], [0, 0.6, 0]], [1, [10, 4.6, 14], [0, 0.6, 0]]],
  'gradient-descent': [[0, [7.5, 8.2, 11], [0, -0.5, 0]], [0.24, [0, 11, 11], [0, 0, 0]], [0.5, [-6.5, 6.8, 9.5], [0, -0.6, 0]], [0.86, [4, 11.5, 9.5], [0, -0.6, 0]], [1, [5.5, 10.5, 10], [0, -0.6, 0]]],
  backpropagation: [[0, [8.4, 4, 16.6], [-0.9, 0, 0]], [0.27, [-9, 3, 10], [-0.6, 0, 0]], [0.53, [9.5, 2.6, 9], [0.6, 0, 0]], [0.86, [2, 4.2, 13.5], [0, 0, 0]], [1, [0, 3.6, 13.5], [0, 0, 0]]],
  cnn: [[0, [9.5, 5, 13], [0, 0, -7]], [0.24, [1.6, 1.2, 12], [0, 0, 0]], [0.5, [-2.4, 1.6, 5.4], [0, 0.4, -7]], [0.72, [3.4, 1.4, -1.6], [0, 0.4, -14]], [0.88, [1.6, 1.6, -7.2], [0, 0.4, -20]], [1, [1, 1.4, -7], [0, 0.4, -20]]],
  attention: [[0, [7.5, 4.6, 15], [0.6, 0, 0]], [0.27, [-2, 3.2, 14], [0, 0.8, 0]], [0.56, [12, 5, 8.5], [0, 0, 0]], [0.86, [2.8, 2.6, 14.4], [1.1, 0, 0]], [1, [2.4, 2.2, 14.4], [1.1, 0, 0]]],
  transformer: [[0, [10, 4.8, 14.6], [0.3, 0.2, 0]], [1, [10, 4.8, 14.6], [0.3, 0.2, 0]]],
  'reinforcement-learning': [[0, [9.2, 11, 16.4], [1.2, 0.2, 0]], [0.22, [-2, 11, 10], [0, 0, 0]], [0.5, [-9, 7.4, 10.5], [0, 0.6, 0]], [0.86, [5, 11, 11], [0, 0.6, 0]], [1, [6, 10.4, 11.2], [0, 0.6, 0]]],
  filters: [[0, [4.5, 9, 9.5], [0, -0.4, 0.2]], [1, [4.5, 9, 9.5], [0, -0.4, 0.2]]],
  surfaces: [[0, [8, 8, 12.8], [0.4, -0.3, 0]], [1, [8, 8, 12.8], [0.4, -0.3, 0]]],
}
/** Deep, layered color behind each world. Every topic has its own mix. */
export const DEEP: Record<string, { bg: string; base: string; dust: string }> = {
  'neural-network': { base: '18 11 51', dust: '#A89BFF', bg: 'radial-gradient(in oklab 55% 65% at 78% 38%, #6D3BD6cc, transparent 76%), radial-gradient(in oklab 60% 60% at 0% 100%, #1C6FE0b0, transparent 74%), radial-gradient(in oklab 45% 50% at 100% 100%, #E0479Aa0, transparent 76%), linear-gradient(155deg, #120B33, #24125A 58%, #1B0F45)' },
  surfaces: { base: '5 22 58', dust: '#7FD8FF', bg: 'radial-gradient(in oklab 60% 70% at 72% 45%, #1670D8b8, transparent 74%), radial-gradient(in oklab 50% 60% at 0% 100%, #6A35D8a8, transparent 76%), radial-gradient(in oklab 40% 50% at 100% 0%, #1FC7C080, transparent 78%), linear-gradient(160deg, #05163A, #0A2A6B 60%, #0B1C52)' },
  backpropagation: { base: '35 12 22', dust: '#FFB48A', bg: 'radial-gradient(in oklab 55% 65% at 90% 40%, #E0502Fb0, transparent 74%), radial-gradient(in oklab 60% 70% at 8% 80%, #2A56D8a8, transparent 76%), linear-gradient(105deg, #14123C, #35143B 52%, #4D1722)' },
  cnn: { base: '2 32 30', dust: '#8CFFD2', bg: 'radial-gradient(in oklab 50% 60% at 74% 44%, #12A37Ab0, transparent 74%), radial-gradient(in oklab 45% 55% at 100% 100%, #B7E04A78, transparent 76%), radial-gradient(in oklab 55% 60% at 0% 90%, #0C6FA8a0, transparent 76%), linear-gradient(150deg, #02201E, #04433A 58%, #052B36)' },
  attention: { base: '42 10 46', dust: '#FFA9D0', bg: 'radial-gradient(in oklab 60% 65% at 74% 46%, #C23A86a8, transparent 74%), radial-gradient(in oklab 50% 60% at 0% 100%, #4C3BE0a8, transparent 76%), radial-gradient(in oklab 40% 45% at 100% 0%, #FF9A5A70, transparent 78%), linear-gradient(140deg, #240A33, #4C1450 58%, #2C0F48)' },
  'reinforcement-learning': { base: '30 18 48', dust: '#FFDC9A', bg: 'radial-gradient(in oklab 60% 60% at 78% 60%, #D9822Fb0, transparent 74%), radial-gradient(in oklab 55% 65% at 0% 100%, #15757Fb0, transparent 76%), radial-gradient(in oklab 45% 50% at 60% 0%, #7A3DB890, transparent 76%), linear-gradient(165deg, #1A1236, #43204A 60%, #4A2A22)' },
}
DEEP['gradient-descent'] = DEEP.surfaces; DEEP.filters = DEEP.cnn; DEEP.transformer = DEEP.attention
