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

const aiQuizData = [
  {
    tag: "Week 5 • Branch & Bound TSP",
    q: "For $N$ cities in an undirected TSP, what is the leaf count of the <strong>edge-inclusion/exclusion</strong> binary refinement tree vs. the number of <strong>distinct symmetric tours</strong>?",
    options: [
      "Refinement tree: $2^N$; Distinct tours: $N!$",
      "Refinement tree: $2^{\\binom{N}{2}}$; Distinct tours: $\\frac{(N-1)!}{2}$",
      "Refinement tree: $N!$; Distinct tours: $2^{\\binom{N}{2}}$",
      "Refinement tree: $\\binom{N}{2}$; Distinct tours: $(N-1)!$"
    ],
    answer: 1,
    explain: "There are $\\binom{N}{2} = \\frac{N(N-1)}{2}$ undirected edges, each independently included or excluded ($2^{\\binom{N}{2}}$ leaves). Fixing a start city and identifying reversals gives $\\frac{(N-1)!}{2}$ distinct symmetric tours."
  },
  {
    tag: "Week 5 • A* Admissibility & Consistency",
    q: "Which statement about <strong>Consistency (Monotonicity)</strong> $h(m) \\le k(m,n) + h(n)$ in A* graph search is <strong>TRUE</strong>?",
    options: [
      "Consistent heuristics are admissible, and when A* expands $n$, $g(n) = g^*(n)$ so CLOSED nodes never need re-opening",
      "Admissible heuristics are always consistent",
      "Consistent heuristics can have decreasing $f$-values along a path",
      "Consistency guarantees $O(d)$ space complexity"
    ],
    answer: 0,
    explain: "Monotonicity ($h(m) \\le k(m,n) + h(n)$ with $h(G)=0$) implies $f$-values are non-decreasing along any path, so the first time A* picks $n$ from OPEN, $g(n) = g^*(n)$ ('CLOSED is closed'). Note: Admissible does NOT imply consistent."
  },
  {
    tag: "Week 6 • f(n) = g(n) + w·h(n)",
    q: "In the parameterized evaluation function $f(n) = g(n) + w \\cdot h(n)$, what algorithm corresponds to $w = 0$ vs. $w > 1$?",
    options: [
      "$w=0$: Best-First Search; $w>1$: A*",
      "$w=0$: Branch & Bound (Dijkstra); $w>1$: Weighted A* (inadmissible, faster)",
      "$w=0$: IDA*; $w>1$: RBFS",
      "$w=0$: Hill Climbing; $w>1$: Branch & Bound"
    ],
    answer: 1,
    explain: "$w=0$ ignores $h(n)$ ($f=g$, Dijkstra / BnB). $w=1$ is standard A*. $w>1$ is Weighted A* (pulls greedily toward goal, trading optimality for speed; cost $\\le w \\cdot C^*$ if $h$ is admissible)."
  },
  {
    tag: "Week 6 • Space-Saving A*",
    q: "How does <strong>Smart Memory Graph Search (SMGS)</strong> reduce the quadratic growth of the <code>CLOSED</code> list while preventing search from leaking back?",
    options: [
      "It deletes <code>OPEN</code> entirely and uses random restarts",
      "It partitions <code>CLOSED = Kernel + Boundary</code>, keeping only <code>Boundary</code> (and relay) nodes when memory runs out",
      "It converts the graph into a tree by duplicating states",
      "It uses a fixed beam width $w$ at every depth"
    ],
    answer: 1,
    explain: "In SMGS (Zhou & Hansen 2003), <code>Boundary</code> nodes in <code>CLOSED</code> are sufficient to block search from leaking back into the explored <code>Kernel</code>. When memory fills, <code>Kernel</code> is pruned and <code>Boundary</code> becomes a <code>Relay</code> layer."
  },
  {
    tag: "Week 6 • Beam Search vs. Beam Stack Search",
    q: "Why is <strong>Beam Stack Search</strong> (Zhou & Hansen 2005) admissible whereas standard <strong>Beam Search</strong> is not?",
    options: [
      "Beam Stack Search uses $w = \\infty$",
      "Beam Stack Search maintains a stack of $[f_{\\min}, f_{\\max})$ intervals to backtrack and explore pruned layers",
      "Beam Stack Search never prunes any node",
      "Beam Stack Search runs Minimax on the beam"
    ],
    answer: 1,
    explain: "Standard Beam Search permanently discards nodes outside the top-$w$ beam, risking suboptimality. Beam Stack Search records $f_{\\min}$ bounds on a stack so it can systematically backtrack and recover pruned nodes."
  },
  {
    tag: "Week 7 • Alpha-Beta Pruning",
    q: "When does <strong>Alpha-Beta pruning</strong> prune the remaining children of a node during left-to-right DFS?",
    options: [
      "Only when $\\alpha < \\beta$",
      "When $\\alpha \\ge \\beta$ (an $\\alpha$-cut below a MIN node or a $\\beta$-cut below a MAX node)",
      "Only at terminal leaf nodes",
      "Whenever $h(n) = 0$"
    ],
    answer: 1,
    explain: "$\\alpha$ is MAX's best guaranteed lower bound and $\\beta$ is MIN's best guaranteed upper bound. Whenever $\\alpha \\ge \\beta$, the current branch cannot influence the rational outcome at an ancestor, so remaining siblings are pruned."
  },
  {
    tag: "Week 7 • Algorithm SSS*",
    q: "In <strong>Algorithm SSS</strong>* (Stockman 1979), what does it mean when the <strong>root</strong> node pops from the priority queue with status <code>SOLVED</code>?",
    options: [
      "The search failed and must restart with a deeper ply",
      "The optimal minimax value of the game tree has been found and SSS* terminates",
      "Only the leftmost leaf was evaluated",
      "A horizon effect occurred"
    ],
    answer: 1,
    explain: "SSS* performs best-first search over strategy clusters (<code>LIVE</code> and <code>SOLVED</code> nodes). When <code>(root, SOLVED, h)</code> is popped from the head of <code>OPEN</code>, its bound $h$ is the exact minimax value."
  },
  {
    tag: "Week 8 • Goal Stack Planning & Sussman Anomaly",
    q: "Why does <strong>Goal Stack Planning (GSP)</strong> struggle with the <strong>Sussman Anomaly</strong> (<code>on(A,B) ∧ on(B,C)</code>) unless it interleaves subgoals?",
    options: [
      "Because STRIPS has no delete list",
      "Because achieving one subgoal (<code>on(A,B)</code> or <code>on(B,C)</code>) clobbers the preconditions needed for the other if solved linearly without interleaving",
      "Because GSP cannot use <code>Unstack</code>",
      "Because Blocks World has infinite states"
    ],
    answer: 1,
    explain: "The Sussman Anomaly is a classic <strong>non-serializable</strong> goal interaction: solving <code>on(A,B)</code> first blocks <code>B</code> or <code>C</code>, and solving <code>on(B,C)</code> first covers <code>B</code> before <code>A</code> is cleared/placed. Interleaving actions resolves it."
  },
  {
    tag: "Week 8 • Partial-Order Planning (PSP)",
    q: "In <strong>Plan-Space Planning (PSP)</strong> $\\pi = \\langle A, O, L, B \\rangle$, when an action $C$ threatens a causal link $A \\xrightarrow{p} B$ (by deleting $p$), how can the threat be resolved?",
    options: [
      "Only by deleting action $A$",
      "By <strong>Promotion</strong> ($C$ ordered after $B$: $B \\prec C$) or <strong>Demotion</strong> ($C$ ordered before $A$: $C \\prec A$)",
      "By converting the plan to Breadth-First Search",
      "By adding a No-op action"
    ],
    answer: 1,
    explain: "A threat $C$ to causal link $A \\xrightarrow{p} B$ is resolved by constraining $C$ outside the interval $(A, B)$: either <strong>Demotion</strong> ($C \\prec A$) or <strong>Promotion</strong> ($B \\prec C$)."
  },
  {
    tag: "Week 8 • Graphplan Mutex Rules",
    q: "Which of the following is <strong>NOT</strong> one of the three action-level <strong>Mutex</strong> conditions in Graphplan?",
    options: [
      "Inconsistent Effects (one action negates an effect of the other)",
      "Interference (one action deletes a precondition of the other)",
      "Competing Needs (their preconditions are mutex in the previous proposition layer)",
      "Identical Preconditions (both actions share the same precondition)"
    ],
    answer: 3,
    explain: "Two actions in $A_i$ are mutex iff: (1) <strong>Inconsistent Effects</strong>, (2) <strong>Interference</strong>, or (3) <strong>Competing Needs</strong>. Sharing a precondition does NOT make actions mutex (e.g., two No-ops or compatible actions)."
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
  const item = aiQuizData[currentIdx];
  qMeta.textContent = `Question ${currentIdx + 1} of ${aiQuizData.length} • ${item.tag}`;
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
      qScore.textContent = `Score: ${score} / ${aiQuizData.length}`;
      renderMathIn(qFeed);
    });
    qOpts.appendChild(btn);
  });

  qScore.textContent = `Score: ${score} / ${aiQuizData.length}`;
  renderMathIn(qText);
  renderMathIn(qOpts);
}

if (nextBtn) nextBtn.addEventListener('click', () => { currentIdx = (currentIdx + 1) % aiQuizData.length; loadQuestion(); });
if (resetBtn) resetBtn.addEventListener('click', () => { currentIdx = 0; score = 0; loadQuestion(); });

let subjData = [];
let activeSubjWeek = 'w5';

function renderSubjList() {
  const list = document.getElementById('subjList');
  if (!list) return;
  const filtered = activeSubjWeek === 'all'
    ? subjData
    : subjData.filter(item => item.week === activeSubjWeek);

  list.innerHTML = '';
  filtered.forEach((item, idx) => {
    const card = document.createElement('div');
    card.className = 'pyq-card';
    card.innerHTML = `
      <div class="pyq-meta">
        <span class="badge badge-type">#${idx + 1} • ${item.tag}</span>
        <span class="badge badge-mark">${item.limit}</span>
      </div>
      <p><strong>Q:</strong> ${item.q}</p>
      <button class="btn btn-ghost subj-toggle-btn">Show Model Answer &amp; Rubric</button>
      <div class="sol-box" hidden style="display:none;">
        <div class="sol-section"><div class="sol-label ans">Model Answer (${item.limit})</div><div>${item.ans}</div></div>
        ${item.keywords ? `<div class="sol-section"><div class="sol-label tip">Grading Keywords</div><div>${item.keywords}</div></div>` : ''}
      </div>
    `;
    const btn = card.querySelector('.subj-toggle-btn');
    const box = card.querySelector('.sol-box');
    btn.addEventListener('click', () => {
      const isOpen = box.classList.toggle('open');
      box.hidden = !isOpen;
      box.style.display = isOpen ? 'block' : 'none';
      btn.textContent = isOpen ? 'Hide Model Answer' : 'Show Model Answer & Rubric';
      if (isOpen) renderMathIn(box);
    });
    list.appendChild(card);
  });
  renderMathIn(list);
}

document.addEventListener('DOMContentLoaded', async () => {
  renderMathIn(document.body);
  loadQuestion();

  const subjTabs = document.getElementById('subjTabs');
  if (subjTabs) {
    subjTabs.querySelectorAll('.practice-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        subjTabs.querySelectorAll('.practice-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        activeSubjWeek = tab.dataset.week;
        renderSubjList();
      });
    });
    try {
      const res = await fetch('subjective_questions.json?v=1');
      if (res.ok) {
        subjData = await res.json();
        renderSubjList();
      }
    } catch (e) {
      console.error('Failed to load subjective_questions.json:', e);
    }
  }
});
