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

const llmQuizData = [
  {
    tag: "Causal Masking • 16 Aug 26",
    q: "Why must the causal attention mask be added ($-\\infty$) **before** applying $\\operatorname{softmax}$ rather than multiplying by $M \\in \\{0, 1\\}$ **after** $\\operatorname{softmax}$?",
    options: [
      "Masking after softmax causes vanishing gradients in the encoder",
      "Masking after softmax lets future logits still affect the softmax denominator, leaking future information and making weights sum to $< 1$",
      "Masking before softmax doubles the number of attention heads",
      "There is no difference; both give identical normalized attention weights"
    ],
    answer: 1,
    explain: "In $\\operatorname{softmax}(A) \\odot M$, future logits still appear in $\\sum_j e^{A_{ij}}$ (the denominator), so earlier outputs depend on future tokens and rows no longer sum to $1$. Adding $-\\infty$ **before** softmax sets $e^{-\\infty}=0$ cleanly."
  },
  {
    tag: "Multi-Head Attention • 07 Apr 26",
    q: "In a Transformer with $d_{\\text{model}} = 512$ and $h = 8$ attention heads under the standard equal-head setup, what is $d_k$ per head and the shape of the concatenated output for sequence length $T$?",
    options: [
      "$d_k = 512$, shape $T \\times 4096$",
      "$d_k = 64$, shape $T \\times 512$",
      "$d_k = 64$, shape $T \\times 64$",
      "$d_k = 8$, shape $T \\times 512$"
    ],
    answer: 1,
    explain: "$d_k = d_v = \\frac{d_{\\text{model}}}{h} = \\frac{512}{8} = 64$. Concatenating $8$ heads of dimension $64$ restores the shape $T \\times 512$."
  },
  {
    tag: "Layer Normalization • 07 Apr 26",
    q: "For a single sample vector $x = (1, 3, 5, 7)$ in LayerNorm (with $\\gamma = 1, \\beta = 0, \\epsilon \\to 0$), what is $\\max_i \\hat{x}_i$?",
    options: [
      "$\\frac{3}{\\sqrt{5}} \\approx 1.34$",
      "$\\frac{3}{5} = 0.60$",
      "$\\frac{7}{4} = 1.75$",
      "$1.00$"
    ],
    answer: 0,
    explain: "Mean $\\mu = \\frac{1+3+5+7}{4} = 4$. Variance $\\sigma^2 = \\frac{(-3)^2 + (-1)^2 + 1^2 + 3^2}{4} = \\frac{20}{4} = 5$. Thus $\\max_i \\hat{x}_i = \\frac{7-4}{\\sqrt{5}} = \\frac{3}{\\sqrt{5}} \\approx 1.34$."
  },
  {
    tag: "BERT MLM • 07 Apr 26",
    q: "In BERT's original Masked Language Modeling (MLM), $15\\%$ of tokens are selected. Among those selected, what is the $80\\% / 10\\% / 10\\%$ split, and why are $10\\%$ left unchanged?",
    options: [
      "$80\\%$ `[MASK]`, $10\\%$ random, $10\\%$ unchanged — to reduce pre-training vs. fine-tuning mismatch",
      "$80\\%$ random, $10\\%$ `[MASK]`, $10\\%$ unchanged — to speed up decoding",
      "$80\\%$ `[MASK]`, $10\\%$ deleted, $10\\%$ duplicated — for span corruption",
      "$80\\%$ unchanged, $10\\%$ `[MASK]`, $10\\%$ random — for causal attention"
    ],
    answer: 0,
    explain: "Keeping $10\\%$ unchanged forces the encoder to maintain a contextual representation for every token and reduces the mismatch with fine-tuning where `[MASK]` never appears."
  },
  {
    tag: "Tokenization • 16 Aug 26",
    q: "How does **WordPiece** differ from standard **Byte Pair Encoding (BPE)** when choosing which adjacent pair $(a, b)$ to merge next?",
    options: [
      "WordPiece merges the pair with the highest absolute frequency $\\operatorname{freq}(ab)$",
      "WordPiece favors pairs with high mutual occurrence relative to individual frequencies: $\\frac{\\operatorname{freq}(ab)}{\\operatorname{freq}(a)\\operatorname{freq}(b)}$",
      "WordPiece deletes constituent characters from the vocabulary after every merge",
      "WordPiece only works on decoder-only GPT models"
    ],
    answer: 1,
    explain: "BPE picks the highest raw $\\operatorname{freq}(ab)$, whereas WordPiece scores $\\frac{\\operatorname{freq}(ab)}{\\operatorname{freq}(a)\\operatorname{freq}(b)}$ (maximizing corpus likelihood under a unigram assumption)."
  },
  {
    tag: "Temperature Task Sampling • 07 Apr 26",
    q: "In multi-task training with temperature-adjusted task sampling $r_m = \\frac{p_m^{1/T}}{\\sum_j p_j^{1/T}}$, what happens as $T \\to \\infty$?",
    options: [
      "Sampling collapses to only the single largest task",
      "Sampling stays identical to original proportions $p_m$",
      "Sampling approaches a uniform distribution over all tasks with $p_m > 0$",
      "Low-resource tasks are dropped to zero probability"
    ],
    answer: 2,
    explain: "At $T=1$, $r_m = p_m$. For $T > 1$, the distribution flattens; as $T \\to \\infty$, $p_m^{1/T} \\to 1$ for every $p_m > 0$, yielding **uniform** task sampling."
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

function loadQuestion() {
  if (!qText) return;
  answered = false;
  const item = llmQuizData[currentIdx];
  qMeta.textContent = `Question ${currentIdx + 1} of ${llmQuizData.length} • ${item.tag}`;
  qText.innerHTML = item.q;
  qFeed.style.display = 'none';
  qFeed.innerHTML = '';
  qOpts.innerHTML = '';

  item.options.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-opt';
    btn.innerHTML = opt;
    btn.addEventListener('click', () => {
      if (answered) return;
      answered = true;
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
      qScore.textContent = `Score: ${score} / ${llmQuizData.length}`;
      renderMathIn(qFeed);
    });
    qOpts.appendChild(btn);
  });

  qScore.textContent = `Score: ${score} / ${llmQuizData.length}`;
  renderMathIn(qText);
  renderMathIn(qOpts);
}

if (nextBtn) nextBtn.addEventListener('click', () => { currentIdx = (currentIdx + 1) % llmQuizData.length; loadQuestion(); });
if (resetBtn) resetBtn.addEventListener('click', () => { currentIdx = 0; score = 0; loadQuestion(); });

document.addEventListener('DOMContentLoaded', () => {
  renderMathIn(document.body);
  loadQuestion();
});
