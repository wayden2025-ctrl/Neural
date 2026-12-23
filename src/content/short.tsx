/** The plain version of each lesson section. The full text sits underneath, one press away. */
export interface Short { intro: string; intuition: string; visual: string; lab: string; math: string }
export const SHORT: Record<string, Short> = {
  'neural-networks': {
    intro: 'Some rules are too hard to write down. A neural network learns them from examples instead.',
    intuition: 'One neuron adds up its inputs and draws one straight line. Many neurons together can draw any shape.',
    visual: 'This is one neuron. Move the sliders. Can you ever make the border bend?',
    lab: 'Now use several at once. One color sits inside a ring of the other. Fence it off.',
    math: 'Multiply each input by its weight. Add them up. Bend the result a little.',
  },
  'gradient-descent': {
    intro: 'One number says how wrong a model is. Learning means making that number small.',
    intuition: 'You are on a hill in fog. Feel which way is down, take a step, and feel again.',
    visual: 'Drag the point. The orange line is the slope. Steep ground gives long steps.',
    lab: 'Two walkers start at the same spot. Which one gets lower?',
    math: 'New weight = old weight − step size × slope.',
  },
  backpropagation: {
    intro: 'The answer was wrong. But which of the thousands of weights should change?',
    intuition: 'Start at the mistake and walk backward. Each part gets blame for what it did.',
    visual: 'Blue goes forward and carries numbers. Orange comes back and carries blame.',
    lab: 'Here are nine weights. Follow one mistake all the way back, then fix it.',
    math: 'To get the blame for a chain of steps, multiply the slope of every step.',
  },
  'computer-vision': {
    intro: 'A photo is only a grid of numbers. So how can a computer find a face in it?',
    intuition: 'Slide a small window over the picture and look for one pattern. Then combine what you found.',
    visual: 'Press Slide. The window finds the standing strokes of the 7.',
    lab: 'Draw a digit and follow it through a network that really reads it.',
    math: 'At each stop: multiply 9 pixels by 9 weights and add them up.',
  },
  transformers: {
    intro: 'The meaning of a word depends on the words around it. Transformers learn where to look.',
    intuition: 'Each word asks a question. Other words answer. The best match gets the most attention.',
    visual: 'Turn the arrow. Watch attention move from word to word.',
    lab: 'This tiny AI is real. Press Bind, then Look up, and watch it find the color.',
    math: 'Score every pair of words. Turn the scores into shares. Mix the words by share.',
  },
  'reinforcement-learning': {
    intro: 'Nobody shows the answer. The only hint is a reward, and it often comes late.',
    intuition: 'Remember which squares led to a reward. Next time, head for those.',
    visual: 'The reward is on the right. Each sweep passes the good news back one square.',
    lab: 'This robot knows nothing yet. Let it try 100 times. Then build your own maze.',
    math: 'Move your guess a little toward: reward now + the best you expect next.',
  },
}
