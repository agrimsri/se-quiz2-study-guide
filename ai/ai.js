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
    q: "For $N$ cities in an undirected TSP, what is the leaf count of the **edge-inclusion/exclusion** binary refinement tree vs. the number of **distinct symmetric tours**?",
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
    q: "Which statement about **Consistency (Monotonicity)** $h(m) \\le k(m,n) + h(n)$ in A* graph search is **TRUE**?",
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
    q: "How does **Smart Memory Graph Search (SMGS)** reduce the quadratic growth of the `CLOSED` list while preventing search from leaking back?",
    options: [
      "It deletes `OPEN` entirely and uses random restarts",
      "It partitions `CLOSED = Kernel + Boundary`, keeping only `Boundary` (and relay) nodes when memory runs out",
      "It converts the graph into a tree by duplicating states",
      "It uses a fixed beam width $w$ at every depth"
    ],
    answer: 1,
    explain: "In SMGS (Zhou & Hansen 2003), `Boundary` nodes in `CLOSED` are sufficient to block search from leaking back into the explored `Kernel`. When memory fills, `Kernel` is pruned and `Boundary` becomes a `Relay` layer."
  },
  {
    tag: "Week 6 • Beam Search vs. Beam Stack Search",
    q: "Why is **Beam Stack Search** (Zhou & Hansen 2005) admissible whereas standard **Beam Search** is not?",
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
    q: "When does **Alpha-Beta pruning** prune the remaining children of a node during left-to-right DFS?",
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
    q: "In **Algorithm SSS*** (Stockman 1979), what does it mean when the **root** node pops from the priority queue with status `SOLVED`?",
    options: [
      "The search failed and must restart with a deeper ply",
      "The optimal minimax value of the game tree has been found and SSS* terminates",
      "Only the leftmost leaf was evaluated",
      "A horizon effect occurred"
    ],
    answer: 1,
    explain: "SSS* performs best-first search over strategy clusters (`LIVE` and `SOLVED` nodes). When `(root, SOLVED, h)` is popped from the head of `OPEN`, its bound $h$ is the exact minimax value."
  },
  {
    tag: "Week 8 • Goal Stack Planning & Sussman Anomaly",
    q: "Why does **Goal Stack Planning (GSP)** struggle with the **Sussman Anomaly** (`on(A,B) ∧ on(B,C)`) unless it interleaves subgoals?",
    options: [
      "Because STRIPS has no delete list",
      "Because achieving one subgoal (`on(A,B)` or `on(B,C)`) clobbers the preconditions needed for the other if solved linearly without interleaving",
      "Because GSP cannot use `Unstack`",
      "Because Blocks World has infinite states"
    ],
    answer: 1,
    explain: "The Sussman Anomaly is a classic **non-serializable** goal interaction: solving `on(A,B)` first blocks `B` or `C`, and solving `on(B,C)` first covers `B` before `A` is cleared/placed. Interleaving actions resolves it."
  },
  {
    tag: "Week 8 • Partial-Order Planning (PSP)",
    q: "In **Plan-Space Planning (PSP)** $\\pi = \\langle A, O, L, B \\rangle$, when an action $C$ threatens a causal link $A \\xrightarrow{p} B$ (by deleting $p$), how can the threat be resolved?",
    options: [
      "Only by deleting action $A$",
      "By **Promotion** ($C$ ordered after $B$: $B \\prec C$) or **Demotion** ($C$ ordered before $A$: $C \\prec A$)",
      "By converting the plan to Breadth-First Search",
      "By adding a No-op action"
    ],
    answer: 1,
    explain: "A threat $C$ to causal link $A \\xrightarrow{p} B$ is resolved by constraining $C$ outside the interval $(A, B)$: either **Demotion** ($C \\prec A$) or **Promotion** ($B \\prec C$)."
  },
  {
    tag: "Week 8 • Graphplan Mutex Rules",
    q: "Which of the following is **NOT** one of the three action-level **Mutex** conditions in Graphplan?",
    options: [
      "Inconsistent Effects (one action negates an effect of the other)",
      "Interference (one action deletes a precondition of the other)",
      "Competing Needs (their preconditions are mutex in the previous proposition layer)",
      "Identical Preconditions (both actions share the same precondition)"
    ],
    answer: 3,
    explain: "Two actions in $A_i$ are mutex iff: (1) **Inconsistent Effects**, (2) **Interference**, or (3) **Competing Needs**. Sharing a precondition does NOT make actions mutex (e.g., two No-ops or compatible actions)."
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

document.addEventListener('DOMContentLoaded', () => {
  renderMathIn(document.body);
  loadQuestion();

  // Subjective answer toggles
  document.querySelectorAll('.subj-toggle-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const box = btn.nextElementSibling;
      if (!box) return;
      const isOpen = box.classList.toggle('open');
      box.hidden = !isOpen;
      box.style.display = isOpen ? 'block' : 'none';
      btn.textContent = isOpen ? 'Hide Model Answer' : 'Show Model Answer & Rubric';
      if (isOpen) renderMathIn(box);
    });
  });
});
