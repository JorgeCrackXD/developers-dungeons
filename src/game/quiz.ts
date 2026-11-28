export interface QuizQuestion {
  id: number;
  topic: string;
  prompt: string;
  options: [string, string, string];
  correctIndex: 0 | 1 | 2;
}

export const QUIZ_CATALOG: QuizQuestion[] = [
  {
    id: 1,
    topic: 'OOP Pillars',
    prompt: 'What are the 4 fundamental pillars of Object-Oriented Programming (OOP)?',
    options: [
      'Encapsulation, Abstraction, Inheritance, Polymorphism',
      'Loops, Arrays, Pointers, Recursion',
      'HTML, CSS, JavaScript, SQL',
    ],
    correctIndex: 0,
  },
  {
    id: 2,
    topic: 'OOP',
    prompt: 'Which OOP pillar lets a child class inherit properties and methods from a parent class?',
    options: ['Encapsulation', 'Inheritance', 'Compilation'],
    correctIndex: 1,
  },
  {
    id: 3,
    topic: 'OOP',
    prompt: 'Which OOP concept hides internal object state and exposes only controlled methods?',
    options: ['Encapsulation', 'Overloading', 'Recursion'],
    correctIndex: 0,
  },
  {
    id: 4,
    topic: 'OOP',
    prompt: 'Which OOP pillar allows the same method name to behave differently across subclasses?',
    options: ['Polymorphism', 'Instantiation', 'Serialization'],
    correctIndex: 0,
  },
  {
    id: 5,
    topic: 'OOP',
    prompt: 'What is Abstraction in OOP?',
    options: [
      'Repeating a function until a condition breaks',
      'Exposing essential features while hiding complex implementation details',
      'Storing variables inside a global array',
    ],
    correctIndex: 1,
  },
  {
    id: 6,
    topic: 'Data Structures',
    prompt: 'A Stack data structure follows which access order?',
    options: ['FIFO (First-In, First-Out)', 'LIFO (Last-In, First-Out)', 'Random Access Only'],
    correctIndex: 1,
  },
  {
    id: 7,
    topic: 'Data Structures',
    prompt: 'A Queue data structure follows which access order?',
    options: ['FIFO (First-In, First-Out)', 'LIFO (Last-In, First-Out)', 'Sorted Binary Order'],
    correctIndex: 0,
  },
  {
    id: 8,
    topic: 'HTTP',
    prompt: 'What does HTTP status code 404 indicate?',
    options: ['Internal Server Error', 'Resource Not Found', 'Request Succeeded'],
    correctIndex: 1,
  },
  {
    id: 9,
    topic: 'HTTP',
    prompt: 'What does HTTP status code 200 indicate?',
    options: ['OK (Request Succeeded)', 'Unauthorized Access', 'Gateway Timeout'],
    correctIndex: 0,
  },
  {
    id: 10,
    topic: 'HTTP',
    prompt: 'Which HTTP status code range represents server-side errors?',
    options: ['2xx', '3xx', '5xx'],
    correctIndex: 2,
  },
  {
    id: 11,
    topic: 'Algorithms',
    prompt: 'What is the time complexity of Binary Search on a sorted array?',
    options: ['O(1)', 'O(log n)', 'O(n^2)'],
    correctIndex: 1,
  },
  {
    id: 12,
    topic: 'Algorithms',
    prompt: 'What stops a recursive function from calling itself infinitely?',
    options: ['A base case', 'A switch statement', 'A constructor'],
    correctIndex: 0,
  },
  {
    id: 13,
    topic: 'Git',
    prompt: 'Which Git command records staged changes into the repository history?',
    options: ['git clone', 'git commit', 'git status'],
    correctIndex: 1,
  },
  {
    id: 14,
    topic: 'Git',
    prompt: 'Which Git command uploads local commits to a remote repository?',
    options: ['git push', 'git fetch', 'git merge'],
    correctIndex: 0,
  },
  {
    id: 15,
    topic: 'TypeScript',
    prompt: 'In TypeScript, which keyword defines a reusable object shape contract?',
    options: ['interface', 'return', 'switch'],
    correctIndex: 0,
  },
  {
    id: 16,
    topic: 'JavaScript',
    prompt: 'Which keyword declares a block-scoped variable whose binding cannot be reassigned?',
    options: ['var', 'const', 'let'],
    correctIndex: 1,
  },
  {
    id: 17,
    topic: 'Databases',
    prompt: 'In SQL, which clause filters rows returned by a SELECT query?',
    options: ['WHERE', 'INSERT', 'CREATE'],
    correctIndex: 0,
  },
  {
    id: 18,
    topic: 'Logic',
    prompt: 'What is the result of the boolean expression: (true && false) || true?',
    options: ['false', 'true', 'undefined'],
    correctIndex: 1,
  },
  {
    id: 19,
    topic: 'Data Structures',
    prompt: 'Which data structure stores unique values with fast average O(1) membership lookup?',
    options: ['Set', 'Linked List', 'Binary Tree'],
    correctIndex: 0,
  },
  {
    id: 20,
    topic: 'Clean Code',
    prompt: 'What does the programming acronym DRY stand for?',
    options: [
      'Debug Rapidly Yearly',
      "Don't Repeat Yourself",
      'Deploy Releases Yesterday',
    ],
    correctIndex: 1,
  },
];

export function pickRandomQuestion(excludeId?: number): QuizQuestion {
  const pool =
    excludeId !== undefined && QUIZ_CATALOG.length > 1
      ? QUIZ_CATALOG.filter((q) => q.id !== excludeId)
      : QUIZ_CATALOG;
  const idx = Math.floor(Math.random() * pool.length);
  return pool[idx];
}
