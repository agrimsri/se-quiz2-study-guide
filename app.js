// Reading progress bar
window.addEventListener('scroll', () => {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  const bar = document.getElementById('progressBar');
  if (bar) bar.style.width = `${Math.min(100, Math.max(0, pct))}%`;
});

// Mobile TOC toggle
const menuToggle = document.getElementById('menuToggle');
const sidebar = document.getElementById('sidebar');
if (menuToggle && sidebar) {
  menuToggle.addEventListener('click', () => {
    sidebar.classList.toggle('open');
  });
  sidebar.querySelectorAll('.toc-link').forEach(link => {
    link.addEventListener('click', () => sidebar.classList.remove('open'));
  });
}

// Active TOC highlighting
const sections = document.querySelectorAll('section[id]');
const tocLinks = document.querySelectorAll('.toc-link');
const observer = new IntersectionObserver(
  entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        tocLinks.forEach(l => {
          l.classList.toggle('active', l.getAttribute('href') === `#${id}`);
        });
      }
    });
  },
  { rootMargin: '-20% 0px -70% 0px' }
);
sections.forEach(sec => observer.observe(sec));

// High-Yield Practice Quiz (sourced from actual 44-paper patterns)
const quizData = [
  {
    tag: "Metrics & COCOMO • Appears across multiple 2024–2026 papers",
    q: "A project is Organic with an estimated size of $50\\text{ KLOC}$ ($a = 2.4,\\; b = 1.05$). Using Basic COCOMO, what is the approximate initial effort?",
    options: [
      "$120\\text{ person-months}$",
      "$146\\text{ person-months}$",
      "$185\\text{ person-months}$",
      "$240\\text{ person-months}$"
    ],
    answer: 1,
    explain: "Using $\\text{Effort} = a \\times (\\text{KLOC})^b = 2.4 \\times 50^{1.05}$. Since $50^{1.05} \\approx 60.8$, $2.4 \\times 60.8 \\approx 146\\text{ PM}$. Always check the category constants $(a, b)$ carefully!"
  },
  {
    tag: "Agile & Scrum • Repeated 21x in Aug 2025 & Aug 2026",
    q: "A Scrum team completed $18, 22, 20,$ and $24$ story points over their last four sprints. What is their average velocity?",
    options: [
      "$20\\text{ story points/sprint}$",
      "$21\\text{ story points/sprint}$",
      "$22\\text{ story points/sprint}$",
      "$84\\text{ story points/sprint}$"
    ],
    answer: 1,
    explain: "Average velocity is $\\bar{v} = \\frac{18 + 22 + 20 + 24}{4} = \\frac{84}{4} = 21$ story points per sprint."
  },
  {
    tag: "Coupling & Design • Repeated 21x in Aug 2025",
    q: "In an e-commerce system, `SellerModule` calls a function in `InventoryModule` passing a boolean/integer `operationFlag` that dictates which internal branch `InventoryModule` executes. What type of coupling is this?",
    options: [
      "Data coupling",
      "Stamp coupling",
      "Control coupling",
      "Content coupling"
    ],
    answer: 2,
    explain: "When one module passes a control flag/switch that tells another module *how* to execute its internal logic, that is **Control Coupling**. Data coupling only passes raw data; Stamp coupling passes a whole composite data structure when only part is needed."
  },
  {
    tag: "Testing & Quality • Repeated 21x",
    q: "While coding an interest calculator, a developer writes $I = P \\times R \\times T$ instead of $I = \\frac{P \\times R \\times T}{100}$. What is that incorrect line of source code called?",
    options: [
      "Error",
      "Fault",
      "Failure",
      "Incident"
    ],
    answer: 1,
    explain: "Remember the chain: **Error** (human mistake while thinking/typing) $\\rightarrow$ **Fault** (the defect sitting in the source code) $\\rightarrow$ **Failure** (wrong output observed when the code runs)."
  },
  {
    tag: "SOLID Principles • High-Frequency Pattern",
    q: "An online store sells physical laptops (requiring delivery addresses) and digital software licenses (no physical delivery). Forcing `SoftwareLicense` to implement `getDeliveryAddress()` violates which SOLID principle?",
    options: [
      "Single Responsibility Principle (SRP)",
      "Liskov Substitution Principle (LSP)",
      "Interface Segregation Principle (ISP)",
      "Dependency Inversion Principle (DIP)"
    ],
    answer: 2,
    explain: "**Interface Segregation Principle (ISP)**: Clients should not be forced to depend on interfaces (methods) they do not use. Split `Deliverable` and `Licensable` into smaller, role-specific interfaces."
  },
  {
    tag: "Cyclomatic Complexity • Core Formula",
    q: "A single connected Python function contains 2 `if` statements and 1 `for` loop (no compound boolean conditions). What is its Cyclomatic Complexity $V(G)$?",
    options: [
      "$3$",
      "$4$",
      "$5$",
      "$2$"
    ],
    answer: 1,
    explain: "For a single connected component ($P = 1$), $V(G) = \\text{Decision Points} + 1$. With 2 `if`s + 1 `for` loop = 3 decision points, $V(G) = 3 + 1 = 4$."
  },
  {
    tag: "Architecture • Repeated 21x",
    q: "A file-sharing system lets users upload and download files directly with other users without relying on any central server. Which architectural style is this?",
    options: [
      "Client-Server architecture",
      "Layered architecture",
      "Peer-to-Peer (P2P) architecture",
      "Pipe-and-Filter architecture"
    ],
    answer: 2,
    explain: "Decentralized nodes acting as both consumers and providers with no central coordinator define **Peer-to-Peer (P2P)** architecture."
  },
  {
    tag: "Requirements & Clients • Repeated 21x",
    q: "In an online education platform: Professors upload materials, Students access content, and an Accreditation Body audits compliance reports. Classify these users.",
    options: [
      "Professors – Primary; Students – Secondary; Accreditation body – Tertiary",
      "Professors – Primary; Students – Primary; Accreditation body – Tertiary",
      "Professors – Secondary; Students – Primary; Accreditation body – Tertiary",
      "Professors – Internal; Students – External; Accreditation body – Software Client"
    ],
    answer: 1,
    explain: "Both Professors and Students directly interact with the core system regularly (**Primary users**). The Accreditation Body is affected by/evaluates the system's outputs without daily hands-on use (**Tertiary user**)."
  }
];

let currentIdx = 0;
let score = 0;
let answered = false;

const qMeta = document.getElementById('quizMeta');
const qText = document.getElementById('quizQuestion');
const qOpts = document.getElementById('quizOptions');
const qFeed = document.getElementById('quizFeedback');
const qScore = document.getElementById('quizScore');
const nextBtn = document.getElementById('nextQuizBtn');
const resetBtn = document.getElementById('resetQuizBtn');

function renderMathIn(el) {
  if (window.renderMathInElement && el) {
    window.renderMathInElement(el, {
      delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '$', right: '$', display: false }
      ],
      throwOnError: false
    });
  }
}

function loadQuestion() {
  if (!qText) return;
  answered = false;
  const item = quizData[currentIdx];
  qMeta.textContent = `Question ${currentIdx + 1} of ${quizData.length} • ${item.tag}`;
  qText.innerHTML = item.q;
  qFeed.style.display = 'none';
  qFeed.innerHTML = '';
  qOpts.innerHTML = '';

  item.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-opt';
    btn.innerHTML = opt;
    btn.addEventListener('click', () => selectOption(idx, btn));
    qOpts.appendChild(btn);
  });

  qScore.textContent = `Score: ${score} / ${quizData.length}`;
  renderMathIn(qText);
  renderMathIn(qOpts);
}

function selectOption(idx, btn) {
  if (answered) return;
  answered = true;
  const item = quizData[currentIdx];
  const allBtns = qOpts.querySelectorAll('.quiz-opt');
  allBtns.forEach(b => (b.disabled = true));

  if (idx === item.answer) {
    btn.classList.add('correct');
    score++;
  } else {
    btn.classList.add('wrong');
    allBtns[item.answer].classList.add('correct');
  }

  qFeed.innerHTML = `<strong>Explanation:</strong> ${item.explain}`;
  qFeed.style.display = 'block';
  qScore.textContent = `Score: ${score} / ${quizData.length}`;
  renderMathIn(qFeed);
}

if (nextBtn) {
  nextBtn.addEventListener('click', () => {
    currentIdx = (currentIdx + 1) % quizData.length;
    loadQuestion();
  });
}

if (resetBtn) {
  resetBtn.addEventListener('click', () => {
    currentIdx = 0;
    score = 0;
    loadQuestion();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderMathIn(document.body);
  loadQuestion();
});
