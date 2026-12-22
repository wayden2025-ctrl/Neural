# NEURAL

High school students use AI every day, but most cannot see how it works. NEURAL lets them change real models and watch what happens.

**Live site:** https://neural-web-alpha.vercel.app

## What is inside

- Six lessons: neural networks, gradient descent, backpropagation, computer vision, transformers and reinforcement learning
- Interactive labs, including one where you draw a digit and follow how a network reads it
- A guess to make before each lab, and two questions asked before and after each lesson
- Every model runs in your browser. No account, and your answers stay on your device

## Run it

```bash
npm install
npm run dev
```

```bash
npm test
```

## Built with

React, TypeScript, Vite, three.js (React Three Fiber), Motion and KaTeX. The models were trained with the scripts in `training/`; the digit data is MNIST.

## How AI was used

Built with Claude Code, an AI coding assistant, for writing and revising the code, design and lesson text.
