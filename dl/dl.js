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
  menuToggle.addEventListener('click', () => sidebar.classList.toggle('open'));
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
        tocLinks.forEach(l => l.classList.toggle('active', l.getAttribute('href') === `#${id}`));
      }
    });
  },
  { rootMargin: '-20% 0px -70% 0px' }
);
sections.forEach(sec => observer.observe(sec));

// Deep Learning High-Yield Practice Drill (sourced from 50-paper PYQ analysis)
const dlQuizData = [
  {
    tag: "Bias–Variance • 16 Aug 26 & 07 Apr 26",
    q: "With a fixed model architecture and hyperparameters, what is the primary effect of adding more training examples?",
    options: [
      "Reduces bias significantly while increasing variance",
      "Reduces variance while leaving bias approximately unchanged",
      "Eliminates irreducible observation noise $\\sigma^2$",
      "Increases both bias and irreducible error"
    ],
    answer: 1,
    explain: "Adding more training data stabilizes the estimator across samples, which **reduces variance** while keeping model **bias** (determined by model capacity) roughly unchanged. Irreducible noise $\\sigma^2$ cannot be reduced."
  },
  {
    tag: "Adaptive Optimizers • 16 Aug 26",
    q: "In AdaGrad, with $\\eta_0 = 0.01$, $\\epsilon = 0$, and gradients $g_1 = 10, g_2 = 0, g_3 = 0$, what happens to the effective learning rate $\\frac{\\eta_0}{\\sqrt{v_t}}$ across the 3 steps?",
    options: [
      "It increases at step 2 and step 3",
      "It stays constant at $0.001$ across all 3 steps",
      "It drops to $0$ at step 2",
      "It decays exponentially like RMSProp"
    ],
    answer: 1,
    explain: "AdaGrad accumulates $v_t = v_{t-1} + g_t^2$. Thus $v_1 = 100, v_2 = 100, v_3 = 100$, so $\\frac{0.01}{\\sqrt{100}} = 0.001$ at every step. Unlike RMSProp, AdaGrad's effective LR is **non-increasing**."
  },
  {
    tag: "Cyclical Learning Rate • 16 Aug 26",
    q: "A cyclical triangular learning rate schedule has a half-cycle length (step size) of $\\mu = 500$. At which iterations $t$ do the **minima** occur?",
    options: [
      "$t = 500, 1500, 2500, \\ldots$",
      "$t = 0, 500, 1000, \\ldots$",
      "$t = 0, 1000, 2000, \\ldots$",
      "$t = 250, 750, 1250, \\ldots$"
    ],
    answer: 2,
    explain: "A full cycle is $2\\mu = 1000$. Minima occur at $t = 0, 2\\mu, 4\\mu, \\ldots = 0, 1000, 2000, \\ldots$, while maxima occur at odd multiples of $\\mu$: $t = 500, 1500, \\ldots$"
  },
  {
    tag: "Bagging & Ensemble Variance • 16 Aug 26",
    q: "An ensemble averages $k$ models each with error variance $V$ and common pairwise error covariance $C = C_0 > 0$. As $k \\to \\infty$, what does the ensemble error variance $\\operatorname{Var}(\\bar e)$ approach?",
    options: [
      "$0$",
      "$V$",
      "$C_0$",
      "$V - C_0$"
    ],
    answer: 2,
    explain: "Using $\\operatorname{Var}(\\bar e) = \\frac{V}{k} + \\frac{k-1}{k}C_0$, as $k \\to \\infty$, $\\frac{V}{k} \\to 0$ and $\\frac{k-1}{k} \\to 1$, so $\\operatorname{Var}(\\bar e) \\to C_0$."
  },
  {
    tag: "Dropout • 16 Aug 26 & 07 Apr 26",
    q: "A hidden layer has $n = 10$ units and dropout retains each unit independently with probability $p = 0.7$. How many possible retention masks exist, and what is the expected number of active units?",
    options: [
      "$100$ masks; $3$ active units",
      "$1024$ masks; $7$ active units",
      "$700$ masks; $7$ active units",
      "$1024$ masks; $3$ active units"
    ],
    answer: 1,
    explain: "Each of the $n=10$ units is kept or dropped, giving $2^{10} = 1024$ masks. Active count $R \\sim \\operatorname{Binomial}(10, 0.7)$, so $\\mathbb{E}[R] = np = 10 \\times 0.7 = 7$."
  },
  {
    tag: "Activations & Gradients • 16 Aug 26",
    q: "For the standard sigmoid $\\sigma(a) = \\frac{1}{1+e^{-a}}$, at what value of $a$ is its derivative $\\sigma'(a)$ maximized, and what is that maximum value?",
    options: [
      "$a = 1$, max derivative $= 0.5$",
      "$a = 0$, max derivative $= 0.25$",
      "$a = 0$, max derivative $= 1.0$",
      "$a = -1$, max derivative $= 0.25$"
    ],
    answer: 1,
    explain: "$\\sigma'(a) = \\sigma(a)(1 - \\sigma(a))$. This is maximized at $\\sigma(0) = 0.5$, giving $0.5 \\times 0.5 = 0.25$. Because $\\sigma'(a) \\le 0.25$ everywhere, deep sigmoid networks suffer from **vanishing gradients**."
  },
  {
    tag: "CNN Dimensions & Parameters • 16 Aug 26",
    q: "An input volume of size $48 \\times 48 \\times 3$ is passed through a convolutional layer with $4$ filters of size $7 \\times 7$, stride $S = 1$, and padding $P = 0$. What is the output size and total parameter count (including bias)?",
    options: [
      "Output $42 \\times 42 \\times 4$; $592$ parameters",
      "Output $42 \\times 42 \\times 3$; $588$ parameters",
      "Output $48 \\times 48 \\times 4$; $592$ parameters",
      "Output $41 \\times 41 \\times 4$; $196$ parameters"
    ],
    answer: 0,
    explain: "Spatial size: $\\lfloor \\frac{48 - 7 + 2(0)}{1} \\rfloor + 1 = 42$, depth $= K = 4 \\implies 42 \\times 42 \\times 4$. Parameters: $(F^2 D_{\\text{in}} + 1)K = (7^2 \\cdot 3 + 1) \\cdot 4 = (147 + 1) \\cdot 4 = 592$."
  },
  {
    tag: "Multiclass Cross-Entropy • 07 Apr 26",
    q: "A classifier outputs logits $\\mathbf{z} = [1, 2, -1]^T$ and the true label is class $2$ (1-indexed, i.e., logit $2$). What is the Softmax cross-entropy loss?",
    options: [
      "$-\\log\\left(\\frac{e^1}{e^1 + e^2 + e^{-1}}\\right)$",
      "$-\\log\\left(\\frac{e^2}{e^1 + e^2 + e^{-1}}\\right) \\approx 0.35$",
      "$-\\log(2)$",
      "$\\frac{1}{2}(2 - 1)^2 = 0.5$"
    ],
    answer: 1,
    explain: "For one-hot target class $c$, cross-entropy loss is $\\ell = -\\log(\\hat y_c) = -\\log\\left(\\frac{e^{z_c}}{\\sum_j e^{z_j}}\\right) = -\\log\\left(\\frac{e^2}{e^1 + e^2 + e^{-1}}\\right) \\approx 0.35$."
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
  const item = dlQuizData[currentIdx];
  qMeta.textContent = `Question ${currentIdx + 1} of ${dlQuizData.length} • ${item.tag}`;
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

  qScore.textContent = `Score: ${score} / ${dlQuizData.length}`;
  renderMathIn(qText);
  renderMathIn(qOpts);
}

function selectOption(idx, btn) {
  if (answered) return;
  answered = true;
  const item = dlQuizData[currentIdx];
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
  qScore.textContent = `Score: ${score} / ${dlQuizData.length}`;
  renderMathIn(qFeed);
}

if (nextBtn) {
  nextBtn.addEventListener('click', () => {
    currentIdx = (currentIdx + 1) % dlQuizData.length;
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
