/** The lessons in order, and which one each builds on. Kept apart from the lesson text so 3D code can use it alone. */
export const LESSONS = ['neural-networks', 'gradient-descent', 'backpropagation', 'computer-vision', 'transformers', 'reinforcement-learning']
export const AFTER: Record<string, string | undefined> = { 'gradient-descent': 'neural-networks', backpropagation: 'gradient-descent', 'computer-vision': 'neural-networks', transformers: 'neural-networks' }
