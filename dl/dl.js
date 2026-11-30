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

// High-Yield Quick Drill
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
    explain: "Adding more training data stabilizes the estimator across samples, which **reduces variance** while keeping model **bias** roughly unchanged. Irreducible noise $\\sigma^2$ cannot be reduced."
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
    explain: "AdaGrad accumulates $v_t = v_{t-1} + g_t^2$. Thus $v_1 = 100, v_2 = 100, v_3 = 100$, so $\\frac{0.01}{\\sqrt{100}} = 0.001$ at every step."
  },
  {
    tag: "Cyclical Learning Rate • 16 Aug 26",
    q: "A cyclical triangular learning rate schedule has a half-cycle length of $\\mu = 500$. At which iterations $t$ do the **minima** occur?",
    options: [
      "$t = 500, 1500, 2500, \\ldots$",
      "$t = 0, 500, 1000, \\ldots$",
      "$t = 0, 1000, 2000, \\ldots$",
      "$t = 250, 750, 1250, \\ldots$"
    ],
    answer: 2,
    explain: "Full cycle $= 2\\mu = 1000$. Minima occur at $t = 0, 2\\mu, 4\\mu, \\ldots = 0, 1000, 2000, \\ldots$"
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
    explain: "Spatial size: $\\lfloor \\frac{48 - 7 + 0}{1} \\rfloor + 1 = 42$, depth $= 4$. Params: $(7^2 \\cdot 3 + 1) \\cdot 4 = 592$."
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
      qScore.textContent = `Score: ${score} / ${dlQuizData.length}`;
      renderMathIn(qFeed);
    });
    qOpts.appendChild(btn);
  });

  qScore.textContent = `Score: ${score} / ${dlQuizData.length}`;
  renderMathIn(qText);
  renderMathIn(qOpts);
}

if (nextBtn) nextBtn.addEventListener('click', () => { currentIdx = (currentIdx + 1) % dlQuizData.length; loadQuestion(); });
if (resetBtn) resetBtn.addEventListener('click', () => { currentIdx = 0; score = 0; loadQuestion(); });

// Per-Module Full PYQ Practice Banks
const PAGE_SIZE = 10;

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderQuestionCard(q, idx) {
  const card = document.createElement('div');
  card.className = 'pyq-card';

  const meta = document.createElement('div');
  meta.className = 'pyq-meta';
  meta.innerHTML = `
    <span class="badge badge-type">#${idx + 1} • ${q.qtype}</span>
    <span class="badge badge-mark">${q.mark} Marks</span>
    <span class="badge badge-freq">Appeared ${q.count}×</span>
  `;
  card.appendChild(meta);

  if (q.parent_text || (q.parent_images && q.parent_images.length)) {
    const pbox = document.createElement('div');
    pbox.className = 'pyq-parent';
    let html = '<strong>Passage / Scenario Context:</strong><br/>';
    if (q.parent_text) html += escapeHtml(q.parent_text);
    pbox.innerHTML = html;
    (q.parent_images || []).forEach(src => {
      const img = document.createElement('img');
      img.className = 'pyq-img';
      img.loading = 'lazy';
      img.src = src;
      pbox.appendChild(img);
    });
    card.appendChild(pbox);
  }

  if (q.text) {
    const qt = document.createElement('p');
    qt.style.color = 'var(--text-primary)';
    qt.style.fontWeight = '600';
    qt.textContent = q.text;
    card.appendChild(qt);
  }

  (q.images || []).forEach(src => {
    const img = document.createElement('img');
    img.className = 'pyq-img';
    img.loading = 'lazy';
    img.src = src;
    card.appendChild(img);
  });

  // Options for MCQ / MSQ
  if (q.qtype === 'MCQ' && q.options && q.options.length) {
    const optsWrap = document.createElement('div');
    optsWrap.className = 'pyq-opts';
    let done = false;
    q.options.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'pyq-opt-btn';
      if (opt.text) {
        const sp = document.createElement('span');
        sp.textContent = opt.text;
        btn.appendChild(sp);
      }
      if (opt.image) {
        const oimg = document.createElement('img');
        oimg.className = 'pyq-img';
        oimg.loading = 'lazy';
        oimg.style.maxHeight = '120px';
        oimg.src = opt.image;
        btn.appendChild(oimg);
      }
      btn.addEventListener('click', () => {
        if (done) return;
        done = true;
        const btns = optsWrap.querySelectorAll('.pyq-opt-btn');
        btns.forEach((b, bi) => {
          b.disabled = true;
          if (q.options[bi].is_correct) b.classList.add('correct');
        });
        if (!opt.is_correct) btn.classList.add('wrong');
      });
      optsWrap.appendChild(btn);
    });
    card.appendChild(optsWrap);
  } else if (q.qtype === 'MSQ' && q.options && q.options.length) {
    const optsWrap = document.createElement('div');
    optsWrap.className = 'pyq-opts';
    const checks = [];
    q.options.forEach(opt => {
      const label = document.createElement('label');
      label.className = 'pyq-opt-btn';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.style.marginTop = '4px';
      checks.push({ cb, label, opt });
      label.appendChild(cb);
      if (opt.text) {
        const sp = document.createElement('span');
        sp.textContent = opt.text;
        label.appendChild(sp);
      }
      if (opt.image) {
        const oimg = document.createElement('img');
        oimg.className = 'pyq-img';
        oimg.loading = 'lazy';
        oimg.style.maxHeight = '120px';
        oimg.src = opt.image;
        label.appendChild(oimg);
      }
      optsWrap.appendChild(label);
    });
    const checkBtn = document.createElement('button');
    checkBtn.className = 'btn btn-primary';
    checkBtn.style.marginTop = '10px';
    checkBtn.textContent = 'Check MSQ Answer';
    checkBtn.addEventListener('click', () => {
      checks.forEach(({ cb, label, opt }) => {
        cb.disabled = true;
        if (opt.is_correct) label.classList.add('correct');
        else if (cb.checked && !opt.is_correct) label.classList.add('wrong');
      });
      checkBtn.disabled = true;
    });
    card.appendChild(optsWrap);
    card.appendChild(checkBtn);
  } else if (q.qtype === 'SA') {
    const row = document.createElement('div');
    row.className = 'sa-row';
    const inp = document.createElement('input');
    inp.className = 'sa-input';
    inp.type = 'text';
    inp.placeholder = 'Enter numeric answer...';
    const chk = document.createElement('button');
    chk.className = 'btn btn-primary';
    chk.textContent = 'Check';
    const rev = document.createElement('button');
    rev.className = 'btn btn-ghost';
    rev.textContent = 'Reveal';
    const res = document.createElement('span');
    res.className = 'sa-result';

    const vs = q.val_start !== null && q.val_start !== undefined ? parseFloat(q.val_start) : null;
    const ve = q.val_end !== null && q.val_end !== undefined ? parseFloat(q.val_end) : vs;
    const rangeStr = vs !== null ? (vs === ve ? `${vs}` : `${vs} to ${ve}`) : 'N/A';

    chk.addEventListener('click', () => {
      const val = parseFloat(inp.value.trim());
      if (isNaN(val) || vs === null) {
        res.style.color = 'var(--peach)';
        res.textContent = `Answer: ${rangeStr}`;
        return;
      }
      if (val >= vs - 1e-6 && val <= ve + 1e-6) {
        res.style.color = 'var(--mint)';
        res.textContent = `✓ Correct! (Accepted: ${rangeStr})`;
      } else {
        res.style.color = 'var(--coral)';
        res.textContent = `✗ Incorrect (Accepted: ${rangeStr})`;
      }
    });

    rev.addEventListener('click', () => {
      res.style.color = 'var(--lavender)';
      res.textContent = `Answer: ${rangeStr}`;
    });

    row.append(inp, chk, rev, res);
    card.appendChild(row);
  }

  return card;
}

function mountModuleBank(container, questions) {
  let filter = 'ALL';
  let page = 0;

  const counts = {
    ALL: questions.length,
    MCQ: questions.filter(q => q.qtype === 'MCQ').length,
    MSQ: questions.filter(q => q.qtype === 'MSQ').length,
    SA: questions.filter(q => q.qtype === 'SA').length
  };

  container.innerHTML = `
    <div class="mp-header">
      <div>
        <span class="mp-title">Module Practice Bank</span>
        <span class="mp-sub">${counts.ALL} PYQs (${counts.MCQ} MCQ • ${counts.MSQ} MSQ • ${counts.SA} SA)</span>
      </div>
      <button class="btn btn-primary mp-toggle">Open Practice Bank (${counts.ALL})</button>
    </div>
    <div class="mp-body">
      <div class="mp-toolbar">
        <div class="mp-filters">
          <button class="filter-pill active" data-f="ALL">All (${counts.ALL})</button>
          ${counts.MCQ ? `<button class="filter-pill" data-f="MCQ">MCQ (${counts.MCQ})</button>` : ''}
          ${counts.MSQ ? `<button class="filter-pill" data-f="MSQ">MSQ (${counts.MSQ})</button>` : ''}
          ${counts.SA ? `<button class="filter-pill" data-f="SA">SA Numerical (${counts.SA})</button>` : ''}
        </div>
        <span class="mp-page-info" style="font-size:0.82rem;color:var(--text-muted);"></span>
      </div>
      <div class="mp-list"></div>
      <div class="mp-pager">
        <button class="btn btn-ghost mp-prev">← Prev 10</button>
        <button class="btn btn-ghost mp-next">Next 10 →</button>
      </div>
    </div>
  `;

  const toggleBtn = container.querySelector('.mp-toggle');
  const body = container.querySelector('.mp-body');
  const list = container.querySelector('.mp-list');
  const pageInfo = container.querySelector('.mp-page-info');
  const prevBtn = container.querySelector('.mp-prev');
  const nextBtnPage = container.querySelector('.mp-next');

  function renderPage() {
    const filtered = filter === 'ALL' ? questions : questions.filter(q => q.qtype === filter);
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    if (page >= totalPages) page = totalPages - 1;
    const start = page * PAGE_SIZE;
    const slice = filtered.slice(start, start + PAGE_SIZE);

    list.innerHTML = '';
    slice.forEach((q, i) => list.appendChild(renderQuestionCard(q, start + i)));
    pageInfo.textContent = `Showing ${filtered.length ? start + 1 : 0}–${start + slice.length} of ${filtered.length}`;
    prevBtn.disabled = page === 0;
    nextBtnPage.disabled = page >= totalPages - 1;
    renderMathIn(list);
  }

  toggleBtn.addEventListener('click', () => {
    const isOpen = body.classList.toggle('open');
    toggleBtn.textContent = isOpen ? 'Hide Practice Bank' : `Open Practice Bank (${counts.ALL})`;
    if (isOpen && !list.children.length) renderPage();
  });

  container.querySelectorAll('.filter-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      container.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
      pill.classList.add('active');
      filter = pill.dataset.f;
      page = 0;
      renderPage();
    });
  });

  prevBtn.addEventListener('click', () => { if (page > 0) { page--; renderPage(); } });
  nextBtnPage.addEventListener('click', () => { page++; renderPage(); });
}

document.addEventListener('DOMContentLoaded', async () => {
  renderMathIn(document.body);
  loadQuestion();

  try {
    const res = await fetch('questions_by_module.json');
    if (res.ok) {
      const bank = await res.json();
      document.querySelectorAll('.module-practice').forEach(el => {
        const mod = el.dataset.module;
        if (bank[mod] && bank[mod].length) {
          mountModuleBank(el, bank[mod]);
        }
      });
    }
  } catch (err) {
    console.error('Failed to load module question bank:', err);
  }
});
