export interface Concept { id: string; name: string; group: Group; def: string; needs: string[]; to: string }
export type Group = 'Foundations' | 'Learning' | 'Vision' | 'Language' | 'Decisions'
export const GROUPS: Group[] = ['Foundations', 'Learning', 'Vision', 'Language', 'Decisions']
const c = (id: string, name: string, group: Group, needs: string[], to: string, def: string): Concept => ({ id, name, group, needs, to, def })
export const CONCEPTS: Concept[] = [
  c('vector', 'Vectors', 'Foundations', [], '/labs/attention', 'An ordered list of numbers. Networks represent everything, from pixels to words, as vectors.'),
  c('dot', 'Dot product', 'Foundations', ['vector'], '/learn/transformers#visual', 'Multiply matching entries and add. It is large when two vectors point the same way.'),
  c('derivative', 'Derivative', 'Foundations', [], '/learn/gradient-descent#visual', 'How fast an output changes when you nudge an input. The slope of the curve at one point.'),
  c('gradient', 'Gradient', 'Foundations', ['derivative', 'vector'], '/labs/surfaces', 'All the partial derivatives collected into a vector. It points in the direction of steepest increase.'),
  c('chain', 'Chain rule', 'Foundations', ['derivative'], '/learn/backpropagation#visual', 'Rates of change multiply along a chain of steps.'),
  c('softmax', 'Softmax', 'Foundations', ['vector'], '/labs/attention', 'Turns any list of scores into positive numbers that add up to one, keeping their order.'),
  c('neuron', 'Neuron', 'Learning', ['dot'], '/learn/neural-networks#visual', 'A weighted sum plus a bias, passed through a nonlinear function.'),
  c('activation', 'Activation function', 'Learning', ['neuron'], '/labs/neural-network', 'The bend after each weighted sum. Without it, any stack of layers collapses into one linear layer.'),
  c('network', 'Neural network', 'Learning', ['neuron', 'activation'], '/learn/neural-networks', 'Layers of neurons, each reading the outputs of the layer before.'),
  c('loss', 'Loss function', 'Learning', ['network'], '/labs/gradient-descent', 'One number that says how wrong the model is. Training means making it smaller.'),
  c('descent', 'Gradient descent', 'Learning', ['gradient', 'loss'], '/learn/gradient-descent', 'Repeatedly step against the gradient so that the loss goes down.'),
  c('rate', 'Learning rate', 'Learning', ['descent'], '/labs/gradient-descent', 'The size of each step. Too small is slow, too large overshoots.'),
  c('momentum', 'Momentum', 'Learning', ['descent'], '/labs/gradient-descent', 'Remembering recent steps, so that consistent directions speed up and zigzags cancel.'),
  c('adam', 'Adam', 'Learning', ['momentum', 'rate'], '/labs/gradient-descent', 'Momentum with a separate step size for each parameter.'),
  c('backprop', 'Backpropagation', 'Learning', ['chain', 'network', 'loss'], '/learn/backpropagation', 'The chain rule applied backward through a network, giving every gradient in one pass.'),
  c('residual', 'Residual connection', 'Learning', ['backprop'], '/labs/transformer', 'Adding a layer\u2019s input to its output, so gradients have a direct route back.'),
  c('kernel', 'Convolution', 'Vision', ['dot'], '/labs/filters', 'Sliding one small filter across an image and recording the dot product at every position.'),
  c('featuremap', 'Feature map', 'Vision', ['kernel', 'activation'], '/labs/cnn', 'The grid of responses a filter leaves behind: a picture of where its pattern was found.'),
  c('pooling', 'Pooling', 'Vision', ['featuremap'], '/labs/cnn', 'Shrinking a map by keeping the strongest response in each block.'),
  c('cnn', 'Convolutional network', 'Vision', ['pooling', 'backprop'], '/learn/computer-vision', 'A network whose early layers are learned filters shared across the whole image.'),
  c('token', 'Tokenization', 'Language', [], '/labs/attention', 'Splitting text into units from a fixed vocabulary, each with its own id.'),
  c('embedding', 'Embedding', 'Language', ['token', 'vector'], '/labs/attention', 'A learned vector for each token. Words used alike end up close together.'),
  c('position', 'Positional encoding', 'Language', ['embedding'], '/labs/attention', 'Information about word order, added because attention alone ignores it.'),
  c('attention', 'Attention', 'Language', ['softmax', 'dot', 'embedding'], '/learn/transformers', 'Each token gathers information from the others, weighted by how well its query matches their keys.'),
  c('multihead', 'Multi-head attention', 'Language', ['attention'], '/labs/transformer', 'Several attention patterns side by side, each free to track a different relationship.'),
  c('transformer', 'Transformer', 'Language', ['multihead', 'position', 'residual'], '/learn/transformers', 'Alternating attention and feed-forward layers around a residual stream.'),
  c('reward', 'Reward', 'Decisions', [], '/labs/reinforcement-learning', 'The only feedback an agent receives: a number after each action.'),
  c('value', 'Value function', 'Decisions', ['reward'], '/learn/reinforcement-learning#visual', 'The total future reward to expect from a state, with later rewards discounted.'),
  c('explore', 'Exploration', 'Decisions', ['reward'], '/labs/reinforcement-learning', 'Trying actions that do not look best yet, in case they turn out to be.'),
  c('qlearning', 'Q-learning', 'Decisions', ['value', 'explore'], '/learn/reinforcement-learning', 'Learning the value of every action from experience, one small correction at a time.'),
]
export const concept = (id: string) => CONCEPTS.find((c) => c.id === id)!
