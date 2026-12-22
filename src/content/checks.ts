/** Two questions per lesson, asked before reading and again after, to show what changed. */
export interface Check { q: string; options: string[]; answer: number }
export const CHECKS: Record<string, Check[]> = {
  'neural-networks': [
    { q: 'What can a single neuron with two inputs draw between two groups of points?', options: ['A circle', 'One straight line', 'Any shape'], answer: 1 },
    { q: 'How does a network get good weights?', options: ['A person types them in', 'They start random and are adjusted to match examples', 'They are copied from the input'], answer: 1 },
  ],
  'gradient-descent': [
    { q: 'What does a high loss mean?', options: ['The model is making bigger mistakes', 'The model is very sure', 'Training is finished'], answer: 0 },
    { q: 'The step size (learning rate) is far too large. What is likely to happen?', options: ['It learns perfectly in one step', 'Nothing changes', 'It jumps past the bottom and may get worse'], answer: 2 },
  ],
  backpropagation: [
    { q: 'What does backpropagation work out?', options: ['How much each weight affected the mistake', 'Which examples to delete', 'How many layers to add'], answer: 0 },
    { q: 'Which way does backpropagation pass information?', options: ['From the input to the output', 'From the mistake back toward the input', 'Only between weights in the same layer'], answer: 1 },
  ],
  'computer-vision': [
    { q: 'What does a small filter in an image network do?', options: ['Memorizes the whole picture', 'Looks for one pattern at every position', 'Only shrinks the picture'], answer: 1 },
    { q: 'What do the later layers of an image network respond to?', options: ['Combinations of earlier patterns, such as shapes', 'Single pixels only', 'The name of the image file'], answer: 0 },
  ],
  transformers: [
    { q: 'What does attention let a word do?', options: ['Look only at the word right before it', 'Check its own spelling', 'Take information from the other words that matter to it'], answer: 2 },
    { q: 'The attention one word gives out, added together, comes to what?', options: ['100%', 'The number of words', 'There is no limit'], answer: 0 },
  ],
  'reinforcement-learning': [
    { q: 'How does the agent in reinforcement learning learn?', options: ['From examples with the correct move marked', 'From rewards it gets by trying moves', 'From a map given in advance'], answer: 1 },
    { q: 'Why should an agent sometimes try a random move?', options: ['To forget what it learned', 'To make rewards smaller', 'To find better routes it has not tried'], answer: 2 },
  ],
}
