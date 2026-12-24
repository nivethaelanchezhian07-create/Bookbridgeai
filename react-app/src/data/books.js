export const BOOKS = [
  {
    id: 0,
    title: 'Practical Python',
    author: 'Arvind Krishnan',
    topic: 'Programming',
    pages: [
      { title: 'Variables and types', text: 'In Python, variables hold references to objects. Strings, integers, floats, and booleans form the building blocks of every script.', summary: 'Python variables store references to core data types.' },
      { title: 'Lists and dictionaries', text: 'Lists keep ordered sequences, while dictionaries map unique keys to values for instant O(1) lookups.', summary: 'Lists store ordered items and dictionaries provide fast key-value lookups.' },
      { title: 'Functions and scope', text: 'A clean function does one job well. Passing arguments explicitly and returning values keeps code predictable and testable.', summary: 'Single-purpose functions make Python code maintainable.' },
      { title: 'List comprehensions', text: 'Comprehensions let you transform and filter sequences in a single readable expression: [x * 2 for x in nums if x > 0].', summary: 'List comprehensions express filtering and mapping concisely.' },
      { title: 'Error handling', text: 'Wrap risky I/O or network calls in try/except blocks so your program recovers gracefully instead of crashing.', summary: 'Use try/except blocks to handle runtime errors gracefully.' }
    ]
  },
  {
    id: 1,
    title: 'Neural Networks 101',
    author: 'Dr. Meera Iyer',
    topic: 'AI / ML',
    pages: [
      { title: 'The artificial neuron', text: 'Each neuron multiplies its inputs by learned weights, adds a bias, and passes the result through an activation function like ReLU.', summary: 'A neuron computes a weighted sum plus bias followed by an activation function.' },
      { title: 'Forward propagation', text: 'Data flows layer by layer from input to output, transforming raw pixels or text into class probabilities.', summary: 'Forward propagation passes inputs through layers to produce predictions.' },
      { title: 'Loss and backpropagation', text: 'A loss function measures prediction error. Backpropagation computes gradients so each weight can be nudged to reduce error.', summary: 'Backpropagation computes gradients to minimize the loss function.' },
      { title: 'Gradient descent', text: 'Optimizers like Adam and SGD update weights iteratively in the opposite direction of the gradient.', summary: 'Optimizers update weights step by step using gradients.' },
      { title: 'Overfitting and regularization', text: 'Dropout, weight decay, and validation splits ensure a model generalizes to unseen data instead of memorizing training examples.', summary: 'Regularization prevents overfitting so models generalize to new data.' }
    ]
  },
  {
    id: 2,
    title: 'Clean JavaScript',
    author: 'Rohan Deshmukh',
    topic: 'Programming',
    pages: [
      { title: 'Const, let, and closures', text: 'Prefer const by default and let when reassigning. Closures allow inner functions to remember their outer lexical scope.', summary: 'Use const by default and understand how closures capture scope.' },
      { title: 'Async and await', text: 'Promises and async/await flatten asynchronous chains, making API calls and timers read like synchronous code.', summary: 'Async/await makes asynchronous JavaScript clean and readable.' },
      { title: 'Array methods', text: 'Map, filter, and reduce replace verbose loops with expressive, immutable data transformations.', summary: 'Map, filter, and reduce enable clean functional transformations.' },
      { title: 'DOM and events', text: 'Event delegation attaches a single listener to a parent element, keeping large lists fast and memory-light.', summary: 'Event delegation improves performance for dynamic lists.' },
      { title: 'Modules and testing', text: 'Splitting code into small ES modules makes unit testing and tree-shaking straightforward.', summary: 'Modular JavaScript is easier to test and bundle.' }
    ]
  },
  {
    id: 3,
    title: 'Prompt Engineering',
    author: 'Ananya Sharma',
    topic: 'AI / ML',
    pages: [
      { title: 'Be specific and structured', text: 'Clear instructions, role framing, and explicit output formats dramatically improve LLM accuracy.', summary: 'Specific instructions and output formats improve model responses.' },
      { title: 'Few-shot examples', text: 'Providing two or three input-output examples teaches the model the exact style and edge-case rules you want.', summary: 'Few-shot examples guide the model on tone and formatting.' },
      { title: 'Chain of thought', text: 'Asking a model to reason step by step reduces arithmetic and logic mistakes on complex tasks.', summary: 'Step-by-step reasoning improves accuracy on complex tasks.' },
      { title: 'Grounding with context', text: 'Supplying retrieved documents or facts in the prompt prevents hallucinations and keeps answers verifiable.', summary: 'Grounding prompts in source documents reduces hallucinations.' },
      { title: 'Evaluating outputs', text: 'Test prompts against a diverse set of edge cases rather than a single happy-path example.', summary: 'Evaluate prompts across diverse edge cases for reliability.' }
    ]
  }
];
