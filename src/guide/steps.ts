export type Kind = 'neural' | 'descent' | 'gears' | 'vision' | 'words' | 'robot'
export type Dial = 'sun' | 'care' | 'rate' | 'gear' | 'window'
/** One slide: a heading, one short thought, something to try, and at most one new word. */
export interface Step { h: string; p: string; try?: string; word?: [term: string, means: string]; slide?: [Dial, string] }
export interface Guide { kind: Kind; title: string; steps: Step[] }

export const GUIDES: Record<string, Guide> = {
  'neural-networks': { kind: 'neural', title: 'Neural networks from zero', steps: [
    { h: 'Should you go to the park?', p: 'Each glass is one fact. Fuller means more true.', try: 'Make it sunnier.', slide: ['sun', 'Sunny'] },
    { h: 'Some facts matter more', p: 'Each glass has its own gate. Friends get the widest one, because you care about them most.', word: ['Weight', 'how much a fact counts'], slide: ['sun', 'Sunny'] },
    { h: 'Add it all up', p: 'Every marble lands in one cup. More marbles, higher score.', try: 'Watch the yellow marbles pile up.', slide: ['sun', 'Sunny'] },
    { h: 'Heavy enough? Go!', p: 'When the cup outweighs the brass weight, the lamp turns on.', try: 'Find the spot where it switches.', word: ['Neuron', 'one cup with its gates and lamp'], slide: ['sun', 'Sunny'] },
    { h: 'Wrong answer? Change a gate', p: 'Learning never changes the facts. It only changes how wide the gates are.', try: 'Switch the lamp with the friends gate.', word: ['Training', 'adjusting weights until answers are right'], slide: ['care', 'Friends gate'] },
    { h: 'Now connect thousands', p: 'Each balance here feeds the next row. That is a neural network.' },
  ] },
  'gradient-descent': { kind: 'descent', title: 'Gradient descent from zero', steps: [
    { h: 'Mistakes make mountains', p: 'Every spot is one way to set up a model. High means very wrong. The cabin is the best spot.', word: ['Loss', 'how wrong the model is'] },
    { h: 'You land there at night', p: 'You cannot see the cabin. You can only feel which way the ground tilts.', word: ['Gradient', 'the direction of the slope'] },
    { h: 'So step downhill', p: 'Feel the slope. Take a step. Repeat.', try: 'Press the button a few times.' },
    { h: 'How big is a step?', p: 'Small steps take forever. Giant steps jump right over the valley.', try: 'Try both ends of the slider. Click the land to move.', word: ['Learning rate', 'the size of each step'], slide: ['rate', 'Step size'] },
    { h: 'Let it walk alone', p: 'A computer repeats this until the ground is flat.', try: 'Start over, then let it walk.', slide: ['rate', 'Step size'] },
    { h: 'That is how AI learns', p: 'Start anywhere and the slope leads home. Big models do this with billions of directions.' },
  ] },
  backpropagation: { kind: 'gears', title: 'Backpropagation from zero', steps: [
    { h: 'One thing moves the next', p: 'Turn the first gear and the last one turns too. Numbers in a network are linked the same way.', try: 'Turn the first gear.', slide: ['gear', 'First gear'] },
    { h: 'Go forward for an answer', p: 'The signal runs left to right. The needle shows the answer.', word: ['Forward pass', 'working out the answer'], slide: ['gear', 'First gear'] },
    { h: 'How wrong is it?', p: 'Gold is where the needle should point. The gap is the mistake.', try: 'Close the gap by hand.', word: ['Error', 'the gap from the right answer'], slide: ['gear', 'First gear'] },
    { h: 'Go backward for the blame', p: 'Start at the mistake and ask each gear: how much do you move the needle?', word: ['Backpropagation', 'sharing out the blame, back to front'] },
    { h: 'Nudge, check, repeat', p: 'The blame says which way to turn, and how far.', try: 'Press the button until the gap closes.' },
    { h: 'Every weight, all at once', p: 'One trip back tells millions of weights how to improve. That made modern AI possible.' },
  ] },
  'computer-vision': { kind: 'vision', title: 'Computer vision from zero', steps: [
    { h: 'A picture is only numbers', p: 'Each square is one dot of the picture. Bright is 1. Dark is 0.', word: ['Pixel', 'one dot of a picture'] },
    { h: 'Draw something', p: 'New picture, new numbers. That is all a computer gets.', try: 'Draw on the pins.' },
    { h: 'Look through a small window', p: 'It sees 9 squares and asks: is my right side brighter than my left?', try: 'Slide the window.', word: ['Filter', 'a small window with one question'], slide: ['window', 'Window'] },
    { h: 'Ask it everywhere', p: 'The answers make a new picture: a map of edges.', try: 'Draw, and watch the map change.' },
    { h: 'Then combine the clues', p: 'Two kinds of edges meeting make a corner. Clues build on clues.', word: ['Layer', 'one round of clues'] },
    { h: 'Clues become an answer', p: 'A trained network finds its own windows, then names what it sees.', try: 'Draw a different digit.' },
  ] },
  transformers: { kind: 'words', title: 'Transformers from zero', steps: [
    { h: 'The hat is… what color?', p: 'You knew, because you looked back. AI has to learn to do that.' },
    { h: 'It reads in pieces', p: 'Each word on the board is one piece of the sentence.', try: 'Click a word.', word: ['Token', 'one piece of text'] },
    { h: 'Words look back', p: 'Threads show where a word is looking. More threads means a longer look.', try: 'Follow the threads from “is”.', word: ['Attention', 'which words a word looks at'] },
    { h: 'Each word looks differently', p: 'These threads come from a real, tiny AI that is running on this page.', try: 'Click “hat”, then “ball”.' },
    { h: 'Then it guesses', p: 'It picks the most likely next word.', word: ['Prediction', 'the best guess for what comes next'] },
    { h: 'Chatbots do this, bigger', p: 'One word at a time, again and again. It guesses well, but it does not check facts.' },
  ] },
  'reinforcement-learning': { kind: 'robot', title: 'Learning by trying, from zero', steps: [
    { h: 'A mouse with no map', p: 'It wants the cheese. It does not even know what a wall is.', word: ['Agent', 'the one that makes the choices'] },
    { h: 'You try first', p: 'You can see the whole board. The mouse sees one square.', try: 'Drive it to the cheese.' },
    { h: 'Nobody gives it directions', p: 'Reaching the cheese feels good. Every extra step feels a little bad. That is all it gets.', word: ['Reward', 'a score for what just happened'] },
    { h: 'So it tries, and tries', p: 'Squares that led to the cheese light up. Their needles learn where to point.', try: 'Practice a few times.', word: ['Value', 'how promising a square is'] },
    { h: 'Follow the needles', p: 'Now it goes where each needle points, every time.', try: 'Let it show you.' },
    { h: 'The same idea beats champions', p: 'Computers learned Go and video games by trying, scoring, and trying again.' },
  ] },
}
/** Which walkthrough each lab uses, and the first thing to do in the lab. */
export const LAB_GUIDE: Record<string, { of: string; here: string }> = {
  'neural-network': { of: 'neural-networks', here: 'Press play. Then add a neuron.' },
  'gradient-descent': { of: 'gradient-descent', here: 'Press play and watch the ball roll.' },
  surfaces: { of: 'gradient-descent', here: 'Pick a shape. Then move the point.' },
  backpropagation: { of: 'backpropagation', here: 'Press Next and follow the numbers.' },
  cnn: { of: 'computer-vision', here: 'Draw a digit.' },
  filters: { of: 'computer-vision', here: 'Choose a filter. Then change a number.' },
  attention: { of: 'transformers', here: 'Pick a word and follow its lines.' },
  transformer: { of: 'transformers', here: 'Pull the layers apart.' },
  'reinforcement-learning': { of: 'reinforcement-learning', here: 'Press play. Then paint a wall.' },
}
