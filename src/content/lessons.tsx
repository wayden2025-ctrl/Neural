import { lazy, Suspense, type ComponentType, type ReactNode } from 'react'
import { Tex } from '../ui/Tex'

type Figs = typeof import('../labs/figures')
const fig = (k: keyof Figs) => { const F = lazy(() => import('../labs/figures').then((m) => ({ default: m[k] as ComponentType }))); return () => <Suspense fallback={<div style={{ minHeight: 360 }} />}><F /></Suspense> }
const ChainFig = fig('ChainFig'), CorridorFig = fig('CorridorFig'), NeuronFig = fig('NeuronFig'), QueryFig = fig('QueryFig'), SlideFig = fig('SlideFig'), SlopeFig = fig('SlopeFig')

export interface Quiz { q: string; options: string[]; answer: number; why: string }
export interface Lesson {
  id: string; title: string; lead: string; needs: string
  intro: ReactNode; intuition: ReactNode; visual: { lead: ReactNode; fig: ReactNode; caption: string }
  labId: string; labLead: ReactNode; extraLab?: string
  math: ReactNode; deeper: { title: string; body: ReactNode }[]
  codeLead: string; code: string; apps: [string, string][]; quiz: Quiz[]; reading: string[]
  /** A guess to make before running the lab. tests/teaching.test.ts checks each answer against the engine. */
  predict: Quiz; recap: string[]
}
const T = Tex
export const LESSONS: Lesson[] = [
  {
    id: 'neural-networks', title: 'Neural networks', lead: 'How simple units that only add and bend can, together, draw almost any boundary.', needs: 'No prerequisites',
    predict: { q: 'Rings puts one class inside the other. With one hidden layer of Tanh neurons, how few can separate them perfectly?', options: ['One', 'Two', 'Three'], answer: 2, why: 'Each neuron adds one line, and two lines cannot close around a center. Three can form a triangle. Set the lab to one hidden layer and compare two neurons with three.' },
    recap: ['A neuron adds up weighted inputs and bends the result.', 'Each hidden neuron contributes one boundary. Combined, they can outline almost any shape.', 'The bend is essential. Without it, any number of layers acts like one.'],
    intro: <><p>A neural network is a function with adjustable numbers inside. Feed it an input, such as the pixels of a photo, and it returns an output, such as the chance that the photo shows a cat.</p><p>What makes it useful is that nobody chooses the inner numbers by hand. They start random and are adjusted, a little at a time, until the outputs match examples. This lesson is about the function itself. The next two cover how the adjusting works.</p></>,
    intuition: <><p>Picture a panel of judges scoring a dish. Each judge cares about different things: one weighs salt heavily, another barely notices it. Each adds up a personal weighted score and gives a verdict.</p><p>A second panel never tastes the food. It only hears the verdicts of the first, and weighs those. A third panel hears only the second. No single judge is sophisticated, but later panels can respond to combinations that no first-row judge could express alone.</p><p>A neuron is one judge. Its <b>weights</b> say what it cares about, its <b>bias</b> says how easily it is impressed, and its <b>activation function</b> turns the total into a verdict.</p></>,
    visual: { lead: <p>With two inputs, a neuron can be drawn completely. Every point on this plane is a possible input, and the color shows the neuron's response. Notice that however you set the sliders, the boundary is always a straight line.</p>, fig: <NeuronFig />, caption: 'One neuron with a sigmoid output. Blue means above zero before the sigmoid, orange below.' },
    labId: 'neural-network', labLead: <p>Now combine several. Each hidden neuron contributes one line, and the output neuron blends them. Start with Rings: a single line cannot separate them, but three or four working together can fence off the middle.</p>,
    math: <><p>Each neuron computes a weighted sum of its inputs, adds a bias, and applies an activation function.</p><T block>{'\\s{a}=f\\Big(\\sum_i \\w{w_i}\\,\\s{x_i}+\\w{b}\\Big)'}</T><p>Purple marks what the network learns. Blue marks what flows through it. Writing a whole layer at once turns the sum into a matrix product, with one row of <T>{'\\w{W}'}</T> per neuron.</p><T block>{'\\s{a^{(l)}}=f\\big(\\w{W^{(l)}}\\,\\s{a^{(l-1)}}+\\w{b^{(l)}}\\big)'}</T></>,
    deeper: [
      { title: 'Why the activation function matters', body: <><p>Suppose we leave it out. Two layers then give</p><T block>{'\\w{W_2}(\\w{W_1}\\s{x}+\\w{b_1})+\\w{b_2}=\\underbrace{\\w{W_2W_1}}_{\\text{one matrix}}\\s{x}+\\underbrace{\\w{W_2b_1+b_2}}_{\\text{one bias}}'}</T><p>That is a single linear layer again. Depth adds nothing unless something nonlinear sits between the layers.</p></> },
      { title: 'How much can a network represent?', body: <p>With one hidden layer, enough neurons, and a suitable activation, a network can approximate any continuous function on a bounded region as closely as you like. This is the universal approximation theorem. It promises that good weights exist, not that training will find them, and the number of neurons needed can be enormous. In practice, depth often reaches the same quality with far fewer.</p> },
    ],
    codeLead: 'A complete forward pass for any number of layers takes a few lines of NumPy.',
    code: `
import numpy as np

def init(sizes, seed=0):
    rng = np.random.default_rng(seed)
    return [(rng.normal(size=(n, m)) / np.sqrt(m), np.zeros(n))
            for m, n in zip(sizes[:-1], sizes[1:])]

def forward(layers, x):
    for i, (W, b) in enumerate(layers):
        z = W @ x + b                          # weighted sums, one per neuron
        last = i == len(layers) - 1
        x = 1 / (1 + np.exp(-z)) if last else np.tanh(z)
    return x

net = init([2, 4, 3, 1])                       # 2 inputs, two hidden layers, 1 output
print(forward(net, np.array([0.2, 0.1])))`,
    apps: [['Fraud detection', 'Transaction amount, time, and location go in, and a risk score comes out. The useful signals are combinations, which is what hidden layers find.'], ['Demand forecasting', 'Weather, season, and past sales predict tomorrow\u2019s orders, even when the relationships are not straight lines.'], ['Part of larger models', 'The feed-forward half of every transformer block is this same small network, applied to each token.']],
    quiz: [
      { q: 'You train a ten-layer network with no activation functions on the Rings dataset. What boundary can it draw?', options: ['A circle, given enough training', 'Only a straight line', 'Any shape, because it is deep'], answer: 1, why: 'Without activations the ten layers multiply into one linear layer, and a linear layer can only draw a straight line.' },
      { q: 'What does changing only the bias of a neuron do to its boundary?', options: ['Slides it without turning it', 'Rotates it', 'Makes it curve'], answer: 0, why: 'The weights set the direction the boundary faces. The bias sets how far it sits from the origin.' },
      { q: 'How many learnable numbers are in a layer with 4 inputs and 3 neurons?', options: ['7', '12', '15'], answer: 2, why: 'Each of the 3 neurons has 4 weights and 1 bias, so 3 \u00d7 5 = 15.' },
    ], reading: ['universal', 'backprop'],
  },
  {
    id: 'gradient-descent', title: 'Gradient descent', lead: 'How a network improves by always taking a small step downhill.', needs: 'Helpful first: Neural networks',
    predict: { q: 'Plain descent and momentum start at the same point on the rippled bowl, at the lab\u2019s default settings. Where do they finish?', options: ['Both at the lowest point', 'Only momentum at the lowest point', 'Both stuck in the same dip'], answer: 2, why: 'At these rates neither has enough speed to climb out. Now choose Momentum and raise its learning rate to about 0.05. It carries through to the lowest point. Plain descent stays stuck at that same rate.' },
    recap: ['The gradient points uphill, so each step goes the opposite way.', 'The learning rate sets the step size. Too small is slow, and too large overshoots.', 'Descent only sees the slope under its feet, so it can settle in a dip that is not the lowest.'],
    intro: <><p>Training needs a target, so we condense all of a model's mistakes into one number called the <b>loss</b>. High means wrong, low means right. Learning then becomes a search: find the weights that make the loss small.</p><p>A network may have millions of weights, far too many to try combinations. Gradient descent avoids the search. It asks which direction reduces the loss from where we stand, takes a small step, and asks again.</p></>,
    intuition: <><p>You are on a hillside in thick fog and want to reach the valley. You cannot see it, but you can feel the ground under your feet. So you find the direction that slopes down most steeply, take a step, and feel again.</p><p>That is the entire algorithm. The hillside is the loss, your position is the current weights, and the slope is the gradient. The fog matters too: the method never sees the whole landscape, so it can settle in a small dip and never know a deeper valley was nearby.</p></>,
    visual: { lead: <p>Here is a landscape with a single weight. The orange line is the slope at the current point. Where the ground is steep, steps are long. As it flattens they shrink, even though the learning rate stays the same. Drag the point to the left valley, then the right one.</p>, fig: <SlopeFig />, caption: 'Each step subtracts the learning rate times the slope. Try a learning rate near 0.6 from the far right.' },
    labId: 'gradient-descent', labLead: <p>With two weights the landscape becomes a surface. Two optimizers start at the same place so you can compare their paths. Begin with the rippled bowl.</p>, extraLab: 'surfaces',
    math: <><p>Let <T>{'\\w{\\theta}'}</T> stand for all the weights. The gradient collects the slope along each one.</p><T block>{'\\g{\\nabla L}=\\left(\\g{\\frac{\\partial L}{\\partial \\theta_1}},\\dots,\\g{\\frac{\\partial L}{\\partial \\theta_n}}\\right)'}</T><p>It points uphill, so we step the opposite way. The learning rate <T>{'\\eta'}</T> sets how far.</p><T block>{'\\w{\\theta}\\leftarrow\\w{\\theta}-\\eta\\,\\g{\\nabla L(\\theta)}'}</T></>,
    deeper: [
      { title: 'Why the negative gradient is the steepest way down', body: <><p>For a tiny step <T>{'d'}</T>, the loss changes by approximately a dot product:</p><T block>{'L(\\theta+d)-L(\\theta)\\approx\\g{\\nabla L}\\cdot d=\\lVert\\nabla L\\rVert\\,\\lVert d\\rVert\\cos\\phi'}</T><p>For a fixed step length this is most negative when <T>{'\\cos\\phi=-1'}</T>, which means stepping exactly opposite the gradient.</p></> },
      { title: 'How large can the learning rate be?', body: <><p>Take the loss <T>{'L=\\tfrac12 k\\theta^2'}</T>. One step gives</p><T block>{'\\theta\\leftarrow\\theta-\\eta k\\theta=(1-\\eta k)\\,\\theta'}</T><p>This shrinks only if <T>{'|1-\\eta k|<1'}</T>, so <T>{'\\eta<2/k'}</T>. The steepest direction sets the limit for all directions. In the lab's ravine, <T>{'k=1'}</T> across and <T>{'k=0.1'}</T> along, so you must stay below 2.0 even though the long axis would tolerate 20. That mismatch is what momentum and Adam help with.</p></> },
      { title: 'Stochastic gradient descent', body: <p>Computing the loss over all the data for every step is slow. In practice each step uses a small random batch. The gradient becomes noisy but is correct on average, and thousands of cheap, slightly wrong steps beat a few perfect ones. The neural network playground trains this way, in batches of ten.</p> },
    ],
    codeLead: 'Gradient descent and Adam on the ravine from the lab, written out in full.',
    code: `
import numpy as np

loss = lambda p: 0.05 * p[0]**2 + 0.5 * p[1]**2
grad = lambda p: np.array([0.1 * p[0], 1.0 * p[1]])

def sgd(p, lr=0.9, steps=60):
    for _ in range(steps):
        p = p - lr * grad(p)
    return p

def adam(p, lr=0.05, b1=0.9, b2=0.999, steps=60):
    m = v = np.zeros(2)
    for t in range(1, steps + 1):
        g = grad(p)
        m = b1 * m + (1 - b1) * g              # running mean of gradients
        v = b2 * v + (1 - b2) * g**2           # running mean of squares
        m_hat, v_hat = m / (1 - b1**t), v / (1 - b2**t)
        p = p - lr * m_hat / (np.sqrt(v_hat) + 1e-8)
    return p

start = np.array([-1.8, 0.9])
print(loss(sgd(start)), loss(adam(start)))`,
    apps: [['Training every modern network', 'Language models, image generators, and speech recognizers are all fitted with variants of this loop.'], ['Fitting scientific models', 'If you can compute how a prediction changes with a parameter, you can fit it to data, from orbits to chemical reactions.'], ['Designing objects', 'Engineers descend on the shape of a wing or lens itself, treating drag or blur as the loss.']],
    quiz: [
      { q: 'The loss jumps higher after every step. What is the most likely fix?', options: ['Train for longer', 'Lower the learning rate', 'Add more layers'], answer: 1, why: 'Growing loss means each step overshoots the valley by more than the last. Smaller steps let it settle.' },
      { q: 'The gradient at a point is exactly zero. What do you know?', options: ['It is the best possible point', 'It is a local minimum', 'It is flat there, which could also be a saddle or a maximum'], answer: 2, why: 'Zero slope only means the ground is level. The Saddle landscape in the lab has a level point that is not a minimum.' },
      { q: 'Why does momentum help in a narrow ravine?', options: ['Sideways steps cancel while steps along the floor add up', 'It finds the global minimum', 'It removes the need for a learning rate'], answer: 0, why: 'Gradients across the ravine keep switching sign and average out. Gradients along it agree, so speed builds in the useful direction.' },
    ], reading: ['adam', 'landscape'],
  },
  {
    id: 'backpropagation', title: 'Backpropagation', lead: 'How a network works out which of its weights to blame.', needs: 'Helpful first: Gradient descent',
    predict: { q: 'A weight has a gradient of \u22120.4. When you apply the update, which way will that weight move?', options: ['Up', 'Down', 'It depends on the loss'], answer: 0, why: 'The update subtracts the gradient, and subtracting a negative number adds. Find a weight with a negative gradient in the lab, apply the update, and check.' },
    recap: ['The forward pass computes the answer and keeps every value along the way.', 'The backward pass multiplies local slopes, from the loss to each weight.', 'One backward pass gives every gradient, however many weights there are.'],
    intro: <><p>Gradient descent needs the slope of the loss with respect to every weight. You could measure each one by nudging that weight and running the network again. With a million weights, that is a million runs for a single step.</p><p>Backpropagation gets all of them from one run forward and one run backward. It is not a different kind of learning. It is an efficient way to apply a rule from calculus, and it is what made training large networks practical.</p></>,
    intuition: <><p>A delivery arrives late. The customer complains to the courier. The courier says that some of the delay was theirs, but most came from the warehouse, and passes that share along. The warehouse does the same with the supplier.</p><p>Nobody needs to understand the entire chain. Each link needs to know only two things: how much blame arrived from ahead, and how strongly its own input affected its output. Multiply them and pass the result back.</p></>,
    visual: { lead: <p>In this chain, each circle is computed from the one before by a single multiplication. Blue moves forward and carries values. Orange moves backward and carries sensitivities: how much L would change per unit change at that point.</p>, fig: <ChainFig />, caption: 'The sensitivities do not change as you move w, because multiplying by a constant has the same slope everywhere. With a sigmoid in the chain, they would.' },
    labId: 'backpropagation', labLead: <p>Now a real network with nine learnable numbers. Step through one forward pass and one backward pass, then apply the update and watch the loss fall. Select any weight to check its gradient against a direct measurement.</p>,
    math: <><p>If <T>{'L'}</T> depends on <T>{'a'}</T>, which depends on <T>{'z'}</T>, which depends on <T>{'w'}</T>, the chain rule multiplies the local rates.</p><T block>{'\\g{\\frac{\\partial L}{\\partial w}}=\\frac{\\partial L}{\\partial a}\\cdot\\frac{\\partial a}{\\partial z}\\cdot\\frac{\\partial z}{\\partial w}'}</T><p>Give the first two factors a name, the error signal <T>{'\\g{\\delta}=\\partial L/\\partial z'}</T>. Then two rules cover the whole network: how error moves back a layer, and how it becomes a weight gradient.</p><T block>{'\\g{\\delta^{(l)}}=\\big(\\w{W^{(l+1)}}\\big)^{\\!\\top}\\g{\\delta^{(l+1)}}\\odot f\'(z^{(l)})\\qquad\\g{\\frac{\\partial L}{\\partial W^{(l)}}}=\\g{\\delta^{(l)}}\\,\\big(\\s{a^{(l-1)}}\\big)^{\\!\\top}'}</T></>,
    deeper: [
      { title: 'Why the weights appear transposed', body: <p>Going forward, neuron <T>{'j'}</T> gathers from every <T>{'i'}</T> behind it, using row <T>{'j'}</T> of the matrix. Going backward, neuron <T>{'i'}</T> gathers blame from every <T>{'j'}</T> ahead of it, which uses column <T>{'i'}</T>. Swapping rows and columns is the transpose: the same wires, read in the other direction.</p> },
      { title: 'Vanishing gradients', body: <><p>Each layer multiplies the error by <T>{'f\'(z)'}</T>. For a sigmoid this is at most one quarter:</p><T block>{'\\sigma\'(z)=\\sigma(z)\\big(1-\\sigma(z)\\big)\\le\\tfrac14'}</T><p>Ignoring the weights, ten sigmoid layers shrink the signal by at least <T>{'4^{10}'}</T>, about a million, so early layers barely learn. ReLU, whose slope is 1 when active, and residual connections, which add a path that skips the multiplication, are the common remedies.</p></> },
    ],
    codeLead: 'Manual backpropagation for a two-layer network, with the same gradient check as the lab.',
    code: `
import numpy as np
rng = np.random.default_rng(0)
sig = lambda z: 1 / (1 + np.exp(-z))

W1, W2 = rng.normal(size=(2, 2)), rng.normal(size=(1, 2))
x, y = np.array([0.8, 0.3]), 1.0

def loss_of(W1, W2):
    return 0.5 * float((sig(W2 @ sig(W1 @ x)) - y) @ (sig(W2 @ sig(W1 @ x)) - y))

# forward: keep every intermediate value
h = sig(W1 @ x)
o = sig(W2 @ h)

# backward: one error signal per layer
d2 = (o - y) * o * (1 - o)
d1 = (W2.T @ d2) * h * (1 - h)
g2, g1 = np.outer(d2, h), np.outer(d1, x)

# check one entry by nudging
e = 1e-5
up, dn = W1.copy(), W1.copy()
up[0, 0] += e
dn[0, 0] -= e
print(g1[0, 0], (loss_of(up, W2) - loss_of(dn, W2)) / (2 * e))`,
    apps: [['Automatic differentiation', 'PyTorch, TensorFlow, and JAX record each operation and run this backward pass for you, for any program you write.'], ['Explaining predictions', 'Carry the gradient all the way to the input and it shows which pixels or words the output is most sensitive to.'], ['Physics and robotics', 'Differentiable simulators send gradients through a simulated motion to improve a controller directly.']],
    quiz: [
      { q: 'What must a neuron know to compute the gradient of one of its incoming weights?', options: ['The full structure of the network', 'Its own error signal and the value that came in on that weight', 'The loss on every training example'], answer: 1, why: 'The gradient is the error signal times the incoming value. Everything else is already folded into the error signal.' },
      { q: 'A hidden neuron outputs exactly 0 for some input. What gradient do its outgoing weights get for that input?', options: ['Zero', 'The error signal itself', 'It cannot be determined'], answer: 0, why: 'The gradient is the error ahead times the value behind. The value is 0, so changing those weights would change nothing.' },
      { q: 'Compared with nudging each weight, the main benefit of backpropagation is:', options: ['More accurate predictions', 'It avoids local minima', 'All gradients for roughly the cost of a couple of forward passes'], answer: 2, why: 'Both give the same gradients. Backpropagation reuses shared work, so its cost does not multiply with the number of weights.' },
    ], reading: ['backprop', 'resnet'],
  },
  {
    id: 'computer-vision', title: 'Computer vision', lead: 'How sliding small filters over an image turns pixels into recognition.', needs: 'Helpful first: Neural networks',
    predict: { q: 'This network was trained only on digits. What will it do if you draw the letter A?', options: ['Say that it is not a digit', 'Give all ten digits an equal chance', 'Name a digit anyway'], answer: 2, why: 'Its last step shares 100% between ten digits, and there is no eleventh option for \u201cnone of these\u201d. It can even be confident. Draw a letter and see which digit it picks.' },
    recap: ['A filter is a small grid of weights that responds to one pattern.', 'Sliding the same filter everywhere finds that pattern wherever it appears.', 'Stacked layers build from strokes to shapes to whole digits.'],
    intro: <><p>To a computer, an image is a grid of brightness values. Move a cat ten pixels to the left and nearly every number changes, although nothing about the cat has.</p><p>An ordinary network would have to learn the cat again in every position. A <b>convolutional network</b> avoids this by learning small pattern detectors and applying each one everywhere.</p></>,
    intuition: <><p>Imagine searching a large photo through a small cardboard window. You look for one thing only, say a dark-to-light edge, and mark on a separate sheet every place you find one. The sheet is now a map of edges.</p><p>Give the sheets to someone else with their own window. They look for arrangements of marks: two edges meeting is a corner. The next person arranges corners into shapes. Nobody ever sees more than a small window, yet by the end someone is marking faces.</p></>,
    visual: { lead: <p>The window here is a 3 by 3 filter that subtracts left from right. At each stop it multiplies, adds, and writes one number into the map beside it. Press Slide and watch the vertical strokes of the 7 appear.</p>, fig: <SlideFig />, caption: 'Left: a real handwritten digit from the MNIST test set. Right: the filter\u2019s response so far, after ReLU.' },
    labId: 'cnn', labLead: <p>This network learned its own filters from 9,000 digits. Draw a number and follow it from left to right. The orange lines show exactly which patch of the previous stage feeds the strongest unit in the map you select.</p>, extraLab: 'filters',
    math: <><p>Place the filter <T>{'\\w{K}'}</T> at a position, multiply cell by cell, and add. Repeat at every position.</p><T block>{'\\s{M}[r,c]=\\sum_{i}\\sum_{j}\\w{K}[i,j]\\;\\s{X}[r+i,\\,c+j]'}</T><p>The same small <T>{'\\w{K}'}</T> is reused everywhere, which is called weight sharing. A 5 by 5 filter has 25 weights whether the image is tiny or huge.</p></>,
    deeper: [
      { title: 'How the sizes work out', body: <><p>For an input of width <T>{'n'}</T>, filter width <T>{'k'}</T>, padding <T>{'p'}</T>, and stride <T>{'s'}</T>:</p><T block>{'n_{\\text{out}}=\\left\\lfloor\\frac{n+2p-k}{s}\\right\\rfloor+1'}</T><p>The network in the lab uses no padding: 28 with a 5-wide filter gives 24, pooling halves it to 12, the next filter gives 8, and pooling gives 4.</p></> },
      { title: 'Convolution or cross-correlation?', body: <p>In mathematics, convolution flips the filter before sliding it. The formula above does not, so strictly speaking it is cross-correlation. Deep learning libraries use the unflipped version and call it convolution. Since the weights are learned, a flipped filter would simply be learned flipped, and nothing is lost.</p> },
      { title: 'Multiple input maps', body: <p>After the first layer the input is a stack of maps, so each filter gets depth. In the lab, every filter in layer 2 is 8 deep: it has 8 \u00d7 5 \u00d7 5 weights plus a bias, and sums its response across all eight maps. That is how it can respond to one kind of stroke meeting another.</p> },
    ],
    codeLead: 'The network in the lab, as defined for training in PyTorch.',
    code: `
import torch.nn as nn
import torch.nn.functional as F

class DigitCNN(nn.Module):
    def __init__(self):
        super().__init__()
        self.c1 = nn.Conv2d(1, 8, 5)           # 28x28 -> 8 maps of 24x24
        self.c2 = nn.Conv2d(8, 16, 5)          # 12x12 -> 16 maps of 8x8
        self.fc = nn.Linear(16 * 4 * 4, 10)

    def forward(self, x):
        x = F.max_pool2d(F.relu(self.c1(x)), 2)
        x = F.max_pool2d(F.relu(self.c2(x)), 2)
        return self.fc(x.flatten(1))           # ten scores, softmax comes later

print(sum(p.numel() for p in DigitCNN().parameters()))   # 5994`,
    apps: [['Medical imaging', 'Networks flag suspicious regions in scans for a radiologist to review. Changes in scanner or patient group can reduce accuracy, so validation matters.'], ['Reading documents', 'Postal codes, checks, and forms were the first large-scale use of convolutional networks.'], ['Driver assistance', 'Lane markings, signs, and pedestrians are located in camera frames many times per second.']],
    quiz: [
      { q: 'A filter\u2019s weights add up to zero. What does it output over a perfectly even gray wall?', options: ['Gray', 'Zero', 'It depends on the shade'], answer: 1, why: 'Every pixel has the same value, so the output is that value times the sum of the weights, which is zero. Such filters respond only to change.' },
      { q: 'Why does a convolutional layer need far fewer weights than a fully connected one?', options: ['The same small filter is reused at every position', 'It works on smaller images', 'It has no biases'], answer: 0, why: 'Weight sharing means the filter is learned once and applied everywhere.' },
      { q: 'You draw a smiley face in the digit reader and it answers 0 with high confidence. Why?', options: ['The network has recognized a face', 'It is broken', 'It can only choose among ten digits, and softmax must add up to one'], answer: 2, why: 'High confidence means more like a 0 than like the other nine digits. It has no way to say that something is not a digit.' },
    ], reading: ['lenet', 'alexnet', 'zeiler'],
  },
  {
    id: 'transformers', title: 'Transformers', lead: 'How words look at each other to work out what comes next.', needs: 'Helpful first: Neural networks',
    predict: { q: 'The model reads \u201cthe keys near the cat\u201d. What kind of word will it choose next?', options: ['A singular verb, because cat is closer', 'A plural verb, because of keys', 'A noun'], answer: 1, why: 'It gives \u201cwere\u201d and \u201care\u201d about 99% between them. Attention can reach past the nearer word to the one that matters. Choose this sentence in the lab to see the link to \u201ckeys\u201d.' },
    recap: ['Each word asks a question with its query, and other words answer with their keys.', 'Softmax turns the matches into weights that add up to one.', 'The output is a weighted mix of values, so distance does not matter.'],
    intro: <><p>Read this: <i>Mary has a red ball and a blue hat. The hat is</i>. You know the next word is <i>blue</i>. To get there you connected "the hat" to its earlier mention and picked up the color attached to it.</p><p>A transformer does this with a mechanism called <b>attention</b>. It is the architecture behind modern language models, and its core fits in one line of algebra. In this lesson you will watch a small one answer exactly that question.</p></>,
    intuition: <><p>Think of a room where everyone holds up a card. On the front is a <b>key</b>: what I can tell you about. In their hand is a <b>value</b>: the information itself. You walk in with a <b>query</b>: what I am looking for.</p><p>You compare your query with every key. Where they match well you listen closely, and elsewhere you barely listen. You leave with a blend of values, mostly from the people who matched.</p><p>In a transformer, every word is both the visitor and one of the people in the room, and nobody writes the cards by hand. The network learns what to ask, what to advertise, and what to say.</p></>,
    visual: { lead: <p>Queries and keys are vectors, and the match between them is a dot product. Here they are drawn in two dimensions. Turn the query and see attention move from word to word.</p>, fig: <QueryFig />, caption: 'Thicker blue lines receive more attention. Real models do the same in dozens of dimensions. These four keys are placed by hand to keep the picture simple.' },
    labId: 'attention', labLead: <p>This is a real transformer, small enough to see whole. Start with the colored objects and press <b>Bind</b>, then <b>Look up</b>. The model solves the puzzle in two moves, using one attention head in each layer. No one designed that. It emerged from training.</p>, extraLab: 'transformer',
    math: <><p>Each token vector is multiplied by three learned matrices to make its query, key, and value. Then one formula does the rest.</p><T block>{'\\text{Attention}(\\s{Q},\\s{K},\\s{V})=\\text{softmax}\\!\\left(\\frac{\\s{Q}\\s{K}^{\\top}}{\\sqrt{d_k}}\\right)\\s{V},\\qquad \\s{Q}=X\\w{W_Q},\\;\\s{K}=X\\w{W_K},\\;\\s{V}=X\\w{W_V}'}</T><p>Read it from the inside out. <T>{'\\s{QK}^\\top'}</T> scores every pair of words. Softmax turns each row into percentages. Multiplying by <T>{'\\s{V}'}</T> takes the weighted average.</p></>,
    deeper: [
      { title: 'Why divide by the square root of d?', body: <><p>If the entries of a query and key are independent with mean 0 and variance 1, their dot product has variance <T>{'d_k'}</T>:</p><T block>{'\\operatorname{Var}\\Big(\\sum_{i=1}^{d_k}q_ik_i\\Big)=d_k'}</T><p>Large scores push softmax toward a single winner, where its gradient almost vanishes. Dividing by <T>{'\\sqrt{d_k}'}</T> brings the variance back to 1.</p></> },
      { title: 'The causal mask', body: <><p>During training the model predicts every next word at once, so it must not see the answers. Scores for later positions are set to negative infinity before softmax, which makes their weight exactly zero.</p><T block>{'\\text{score}_{ij}=-\\infty\\quad\\text{for } j>i'}</T><p>This is why the heatmap in the lab is a triangle.</p></> },
      { title: 'What surrounds attention', body: <><p>A block adds the result of attention to its input, then adds the result of a feed-forward network applied to each token separately.</p><T block>{"x' = x+\\text{Attn}(\\text{LN}(x)),\\qquad x''=x'+\\text{MLP}(\\text{LN}(x'))"}</T><p>LN is layer normalization, which keeps each vector at a steady scale. Several attention heads run side by side and their outputs are joined. Position vectors are added at the start, because attention by itself treats the sentence as an unordered set.</p></> },
    ],
    codeLead: 'Single-head causal self-attention, the heart of every GPT-style model.',
    code: `
import numpy as np

def softmax(s):
    e = np.exp(s - s.max(axis=-1, keepdims=True))
    return e / e.sum(axis=-1, keepdims=True)

def self_attention(X, Wq, Wk, Wv):
    Q, K, V = X @ Wq, X @ Wk, X @ Wv           # one row per token
    scores = Q @ K.T / np.sqrt(K.shape[-1])    # every query against every key
    T = len(X)
    scores[np.triu_indices(T, k=1)] = -np.inf  # no looking ahead
    A = softmax(scores)                        # each row sums to 1
    return A @ V, A

rng = np.random.default_rng(0)
X = rng.normal(size=(5, 16))                   # 5 tokens, 16 dimensions
W = [rng.normal(size=(16, 8)) for _ in range(3)]
out, A = self_attention(X, *W)
print(A.round(2))                              # lower-triangular`,
    apps: [['Language models', 'Chat assistants and writing tools predict one token at a time, with the same steps as the lab but billions of parameters.'], ['Translation', 'The original transformer was built for translation, where attention aligns words across languages.'], ['Beyond text', 'Cut an image into patches or a protein into amino acids, treat each piece as a token, and the same architecture applies.']],
    quiz: [
      { q: 'What does one row of the attention heatmap tell you?', options: ['How one token spreads its attention over the tokens it can see', 'How important a token is overall', 'The probability of the next word'], answer: 0, why: 'Each row is one query after softmax, so it adds up to 100%.' },
      { q: 'If position information were removed and there were no mask, what would happen to "dog bites man" and "man bites dog"?', options: ['Nothing changes', 'Each word would get the same output vector in both', 'The model would run slower'], answer: 1, why: 'Attention compares contents only. The same set of words gives the same blends whatever the order, so the order must be supplied separately.' },
      { q: 'Why does the lookup in the lab need two layers?', options: ['Two layers are always more accurate', 'One layer is needed for each color', 'The color must first be attached to the hat before a later step can find it there'], answer: 2, why: 'Layer 1 writes "blue" onto the first "hat". Layer 2 then searches for "hat" and reads what was written. The second step depends on the first.' },
    ], reading: ['attention', 'bpe', 'induction', 'scaling'],
  },
  {
    id: 'reinforcement-learning', title: 'Reinforcement learning', lead: 'How an agent learns what to do when nobody tells it the right answer.', needs: 'No prerequisites',
    predict: { q: 'The agent has just started reaching the goal. Which squares will gain a high value first?', options: ['The squares near the start', 'The squares near the goal', 'The whole route at once'], answer: 1, why: 'Each square learns from the value of the square after it, so value spreads backward from the goal. Reset the lab, train for a few episodes, and watch the color creep back toward the start.' },
    recap: ['The agent learns from rewards, not from correct answers.', 'Each value moves toward the reward plus the best value of the next square.', 'Without some exploring, an agent can settle for the first route that works.'],
    intro: <><p>In the earlier lessons every example came with a correct answer. Often there is none. A chess move is not labeled right or wrong. You find out forty moves later, when you win or lose.</p><p>Reinforcement learning handles this case. An <b>agent</b> acts, the world responds, and now and then a <b>reward</b> arrives. From that alone the agent must work out which of its earlier choices deserve the credit.</p></>,
    intuition: <><p>You move to a new city and look for a good way to work. The first day you wander and arrive late. But you notice that one corner led to the office, so that corner is now worth something. The next day you find a street that leads to that corner, so the street becomes worth something too.</p><p>Value spreads backward from the goal, one step at a time, until every corner has a rough score and you simply walk toward higher ones. You also need to take a wrong turn now and then, or you will never find the shortcut.</p></>,
    visual: { lead: <p>Here is that spreading in a corridor with a reward at the right end. With no sweeps, nothing is known. Each sweep lets a square learn from its neighbor, so knowledge travels one square at a time.</p>, fig: <CorridorFig />, caption: 'Each value is the discount times the best neighboring value. Entering the goal is worth 1. For simplicity, this corridor has no cost per step.' },
    labId: 'reinforcement-learning', labLead: <p>The agent in this grid knows nothing: not the map, not the goal, not even what its actions do. Each square holds four numbers, one per move, with its best guess of the total reward to come. Watch a few episodes, then run 100 and see the route appear. Then build your own maze.</p>,
    math: <><p>The quantity being learned is <T>{'\\w{Q}(s,a)'}</T>: the total reward to expect after taking action <T>{'a'}</T> in state <T>{'s'}</T> and acting well from then on. After each move, nudge the old estimate toward what was just observed.</p><T block>{'\\w{Q}(s,a)\\leftarrow \\w{Q}(s,a)+\\alpha\\,\\big[\\underbrace{r+\\gamma\\max_{a\'}\\w{Q}(s\',a\')}_{\\text{new evidence}}-\\underbrace{\\w{Q}(s,a)}_{\\text{old estimate}}\\big]'}</T><p>The discount <T>{'\\gamma'}</T> makes a reward one step later worth slightly less, and <T>{'\\alpha'}</T> is the learning rate.</p></>,
    deeper: [
      { title: 'Where the target comes from', body: <><p>For the true optimal values, the value of a move equals its reward plus the discounted value of the best next move. This is the Bellman optimality equation:</p><T block>{'Q^*(s,a)=\\mathbb{E}\\big[r+\\gamma\\max_{a\'}Q^*(s\',a\')\\big]'}</T><p>Q-learning takes one sampled move and shrinks the gap between the two sides. The part in brackets in the update is called the temporal difference error.</p></> },
      { title: 'Learning about one policy while following another', body: <p>The agent sometimes explores at random, but the target uses the maximum, as if it would act perfectly from the next step on. So it learns the value of the best policy while behaving imperfectly. This is called off-policy learning. In the cliff walk it leads to a bold route along the edge, even though exploration makes the agent fall in now and then.</p> },
      { title: 'From tables to deep networks', body: <p>A table works for 48 squares, but not for the possible frames of a video game. Deep Q-networks replace the table with a neural network that takes the state and returns one value per action, and train it by gradient descent on the squared temporal difference error.</p> },
    ],
    codeLead: 'Complete tabular Q-learning on a small corridor.',
    code: `
import numpy as np
rng = np.random.default_rng(0)

N, GOAL = 9, 8                                 # a corridor of 9 squares
Q = np.zeros((N, 2))                           # actions: 0 = left, 1 = right
alpha, gamma, eps = 0.3, 0.9, 0.2

def step(s, a):
    s2 = max(0, s - 1) if a == 0 else s + 1
    return s2, float(s2 == GOAL), s2 == GOAL   # next state, reward, finished

for episode in range(300):
    s, done = 0, False
    while not done:
        explore = rng.random() < eps or Q[s, 0] == Q[s, 1]
        a = rng.integers(2) if explore else Q[s].argmax()
        s2, r, done = step(s, a)
        target = r + (0 if done else gamma * Q[s2].max())
        Q[s, a] += alpha * (target - Q[s, a])
        s = s2

print(Q.max(axis=1).round(2))                  # rises toward the goal`,
    apps: [['Games', 'Programs that learned largely by playing themselves have beaten the best human players at Go and chess.'], ['Robotics', 'Walking and grasping policies are often trained in simulation, then transferred to a physical robot.'], ['Aligning language models', 'Human preferences between answers are turned into a reward, and the model is tuned to earn more of it.']],
    quiz: [
      { q: 'An agent that never explores finds a poor route and keeps repeating it. Why?', options: ['The learning rate is too high', 'It never tries the actions that would show it something better', 'The discount is too low'], answer: 1, why: 'It always picks the best known action, so a better but untested one is never discovered. The lab softens this: each step has a small cost, which makes untried moves look attractive.' },
      { q: 'In the corridor, the discount is 0.9 and entering the goal gives 1. What is the square two moves from the goal worth?', options: ['0.9', '0.81', '1.8'], answer: 0, why: 'The square next to the goal is worth 1, because one move earns the reward. One square further back is worth 0.9 \u00d7 1.' },
      { q: 'What does the agent need to know in advance to use Q-learning?', options: ['A map of the environment', 'The correct action for each state', 'Neither. Only the actions available to it'], answer: 2, why: 'It learns from experienced states, actions, and rewards. That is why it is called model-free.' },
    ], reading: ['qlearning', 'dqn'],
  },
]
export const lesson = (id: string) => LESSONS.find((l) => l.id === id)
export const PATHS: { name: string; line: string; steps: { id: string; why: string }[] }[] = [
  { name: 'How machines learn', line: 'Start here if you are new. By the end you will have followed every number in a training step.', steps: [{ id: 'neural-networks', why: 'What is being trained' }, { id: 'gradient-descent', why: 'How it improves' }, { id: 'backpropagation', why: 'Where the slopes come from' }] },
  { name: 'How machines see', line: 'From nine numbers in a filter to a network that reads your handwriting.', steps: [{ id: 'neural-networks', why: 'The building block' }, { id: 'computer-vision', why: 'Filters, maps, and recognition' }] },
  { name: 'How machines read and act', line: 'Attention, language, and learning from reward.', steps: [{ id: 'transformers', why: 'Words that look at words' }, { id: 'reinforcement-learning', why: 'Learning by trial and error' }] },
]
/** The lesson each lesson builds on. Two of them need nothing first. */
export { AFTER } from './order'
