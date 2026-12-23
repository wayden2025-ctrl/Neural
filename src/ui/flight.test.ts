import { expect, it } from 'vitest'
import { turn } from './flight'
it('Start flies in, Back flies out, and other links slide', () => {
  expect(turn('/labs/cnn', '/labs/cnn/play')).toBe('dive'); expect(turn('/labs/cnn', '/learn/computer-vision/start')).toBe('dive')
  expect(turn('/labs/cnn/play', '/labs/cnn')).toBe('rise'); expect(turn('/labs/cnn/play', '/labs/attention')).toBe('next')
  expect(turn('/labs/cnn', '/labs')).toBe('back'); expect(turn('/', '/labs')).toBe('next')
})
