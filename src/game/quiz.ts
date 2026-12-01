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
  // Kubernetes (21–30)
  {
    id: 21,
    topic: 'Kubernetes',
    prompt: 'What is the smallest deployable computing unit you can create and manage in Kubernetes?',
    options: ['A Pod', 'A Cluster Node', 'A Dockerfile'],
    correctIndex: 0,
  },
  {
    id: 22,
    topic: 'Kubernetes',
    prompt: 'Which CLI tool is used to run commands against a Kubernetes cluster?',
    options: ['npm', 'kubectl', 'docker-compose'],
    correctIndex: 1,
  },
  {
    id: 23,
    topic: 'Kubernetes',
    prompt: 'Which Kubernetes resource ensures a specified number of identical Pod replicas keep running?',
    options: ['ConfigMap', 'Ingress', 'Deployment'],
    correctIndex: 2,
  },
  {
    id: 24,
    topic: 'Kubernetes',
    prompt: 'What is a Kubernetes Service primarily used for?',
    options: [
      'Exposing a set of Pods behind a stable network address',
      'Building container images from source code',
      'Encrypting local Git repositories',
    ],
    correctIndex: 0,
  },
  {
    id: 25,
    topic: 'Kubernetes',
    prompt: 'In Kubernetes, what is a Namespace used for?',
    options: [
      'Compressing container logs into ZIP files',
      'Dividing cluster resources into isolated virtual groups',
      'Installing Linux kernels on worker machines',
    ],
    correctIndex: 1,
  },
  {
    id: 26,
    topic: 'Kubernetes',
    prompt: 'Which Kubernetes object stores non-confidential configuration data as key-value pairs?',
    options: ['Ingress', 'DaemonSet', 'ConfigMap'],
    correctIndex: 2,
  },
  {
    id: 27,
    topic: 'Kubernetes',
    prompt: 'Which Kubernetes object is designed to hold sensitive data like passwords or API tokens?',
    options: ['Secret', 'ServiceAccount', 'ReplicaSet'],
    correctIndex: 0,
  },
  {
    id: 28,
    topic: 'Kubernetes',
    prompt: 'In a Kubernetes cluster, what is a Node?',
    options: [
      'A CSS selector inside a web template',
      'A worker machine (VM or physical) that runs Pods',
      'A temporary browser cookie',
    ],
    correctIndex: 1,
  },
  {
    id: 29,
    topic: 'Kubernetes',
    prompt: 'What does a Kubernetes Ingress primarily manage?',
    options: [
      'Database table migrations',
      'Local CPU overclocking',
      'External HTTP and HTTPS routing to cluster Services',
    ],
    correctIndex: 2,
  },
  {
    id: 30,
    topic: 'Kubernetes',
    prompt: 'Which command lists all running Pods in the current Kubernetes namespace?',
    options: ['kubectl get pods', 'kubectl build pods', 'kubectl commit pods'],
    correctIndex: 0,
  },
  // Angular (31–40)
  {
    id: 31,
    topic: 'Angular',
    prompt: 'Which Angular CLI command generates a new Angular component?',
    options: ['ng generate component', 'ng compile html', 'ng install module'],
    correctIndex: 0,
  },
  {
    id: 32,
    topic: 'Angular',
    prompt: 'In an Angular template, which syntax is used for text interpolation from component data?',
    options: ['[[ value ]]', '{{ value }}', '<< value >>'],
    correctIndex: 1,
  },
  {
    id: 33,
    topic: 'Angular',
    prompt: 'Which Angular decorator marks a TypeScript class as a UI component with a template?',
    options: ['@Injectable()', '@NgPipe()', '@Component()'],
    correctIndex: 2,
  },
  {
    id: 34,
    topic: 'Angular',
    prompt: 'In Angular, which decorator lets a child component receive data from its parent component?',
    options: ['@Input()', '@Output()', '@Host()'],
    correctIndex: 0,
  },
  {
    id: 35,
    topic: 'Angular',
    prompt: 'In Angular, which decorator lets a child component emit custom events to its parent component?',
    options: ['@Injectable()', '@Output()', '@ViewChild()'],
    correctIndex: 1,
  },
  {
    id: 36,
    topic: 'Angular',
    prompt: 'Which Angular syntax binds a DOM event like a click to a component method?',
    options: ['[click]="onSave()"', '{click}="onSave()"', '(click)="onSave()"'],
    correctIndex: 2,
  },
  {
    id: 37,
    topic: 'Angular',
    prompt: 'Which Angular banana-in-a-box syntax enables two-way data binding with FormsModule?',
    options: ['[(ngModel)]', '((ngModel))', '[[ngModel]]'],
    correctIndex: 0,
  },
  {
    id: 38,
    topic: 'Angular',
    prompt: 'Which Angular decorator marks a service class so it can be provided via Dependency Injection?',
    options: ['@Component()', '@Injectable()', '@Directive()'],
    correctIndex: 1,
  },
  {
    id: 39,
    topic: 'Angular',
    prompt: 'What is an Angular Pipe (such as | uppercase or | date) used for in templates?',
    options: [
      'Opening WebSocket connections to Kubernetes',
      'Deploying static assets to a CDN',
      'Transforming displayed values directly inside a template',
    ],
    correctIndex: 2,
  },
  {
    id: 40,
    topic: 'Angular',
    prompt: 'Which Angular service handles navigation between views in a Single Page Application?',
    options: ['Router', 'HttpClient', 'FormBuilder'],
    correctIndex: 0,
  },
  // Databases (41–50)
  {
    id: 41,
    topic: 'Databases',
    prompt: 'What is the main purpose of a Primary Key in a relational database table?',
    options: [
      'To uniquely identify each row in the table',
      'To encrypt the database password',
      'To sort columns alphabetically',
    ],
    correctIndex: 0,
  },
  {
    id: 42,
    topic: 'Databases',
    prompt: 'What does a Foreign Key establish in a relational database?',
    options: [
      'A full backup copy on an external disk',
      'A relationship link between rows in two tables',
      'A faster Wi-Fi connection to the server',
    ],
    correctIndex: 1,
  },
  {
    id: 43,
    topic: 'Databases',
    prompt: 'Which SQL keyword combines rows from two or more tables based on a related column?',
    options: ['DROP', 'TRUNCATE', 'JOIN'],
    correctIndex: 2,
  },
  {
    id: 44,
    topic: 'Databases',
    prompt: 'Why are indexes created on database columns?',
    options: [
      'To speed up data lookup and query searches',
      'To automatically delete duplicate tables',
      'To convert SQL into HTML',
    ],
    correctIndex: 0,
  },
  {
    id: 45,
    topic: 'Databases',
    prompt: 'Which SQL statement adds a new row of data into a table?',
    options: ['SELECT', 'INSERT INTO', 'ALTER TABLE'],
    correctIndex: 1,
  },
  {
    id: 46,
    topic: 'Databases',
    prompt: 'Which SQL statement modifies existing records in a database table?',
    options: ['CREATE', 'SELECT', 'UPDATE'],
    correctIndex: 2,
  },
  {
    id: 47,
    topic: 'Databases',
    prompt: 'Which SQL clause groups rows sharing a value for aggregate functions like COUNT()?',
    options: ['GROUP BY', 'ORDER BY', 'DELETE FROM'],
    correctIndex: 0,
  },
  {
    id: 48,
    topic: 'Databases',
    prompt: 'Which SQL keyword sorts query results in ascending or descending order?',
    options: ['HAVING', 'ORDER BY', 'VALUES'],
    correctIndex: 1,
  },
  {
    id: 49,
    topic: 'Databases',
    prompt: 'Which database type stores flexible JSON-like documents instead of fixed relational tables?',
    options: [
      'Relational SQL database',
      'Spreadsheet CSV store',
      'NoSQL document database',
    ],
    correctIndex: 2,
  },
  {
    id: 50,
    topic: 'Databases',
    prompt: 'In ACID database transactions, what does Atomicity guarantee?',
    options: [
      'Either all operations in the transaction succeed, or none are applied',
      'Data is stored only in browser memory',
      'Tables can never contain more than 100 rows',
    ],
    correctIndex: 0,
  },
];

let shuffledDeck: number[] = [];
let lastPickedId: number | undefined;

function buildShuffledDeck(avoidFirstId?: number): number[] {
  const ids = QUIZ_CATALOG.map((q) => q.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  if (avoidFirstId !== undefined && ids.length > 1 && ids[ids.length - 1] === avoidFirstId) {
    const swapIdx = Math.floor(Math.random() * (ids.length - 1));
    [ids[ids.length - 1], ids[swapIdx]] = [ids[swapIdx], ids[ids.length - 1]];
  }
  return ids;
}

export function pickRandomQuestion(excludeId?: number): QuizQuestion {
  const blockedId = excludeId ?? lastPickedId;
  if (shuffledDeck.length === 0) {
    shuffledDeck = buildShuffledDeck(blockedId);
  }

  let nextId = shuffledDeck.pop()!;
  if (blockedId !== undefined && nextId === blockedId && shuffledDeck.length > 0) {
    const altId = shuffledDeck.pop()!;
    shuffledDeck.unshift(nextId);
    nextId = altId;
  }

  lastPickedId = nextId;
  return QUIZ_CATALOG.find((q) => q.id === nextId) ?? QUIZ_CATALOG[0];
}
