import mlpFile from '../models/mlp.json'
import cnnFile from '../models/cnn.json'
import sampleFile from '../models/samples.json'
import { DigitCnn, DigitMlp } from './digits'

export const digitMlp = new DigitMlp(mlpFile)
export const digitCnn = new DigitCnn(cnnFile)
/** Held-out MNIST test images, three per digit, scaled to 0..1. */
export const SAMPLES: Float32Array[][] = Object.values(sampleFile as Record<string, number[][]>).map((l) => l.map((v) => Float32Array.from(v, (x) => x / 255)))
