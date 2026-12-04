const MODULE_META = {
  'mod-1': { title: 'Module 1: Requirements & Testing Basics', desc: 'Functional/Non-Functional/Regulatory requirements, coupling, stubs & drivers.' },
  'mod-2': { title: 'Module 2: Input Space Partitioning & BVA', desc: 'Equivalence classes, All Combinations, Each Choice, Base Choice, and BVA.' },
  'mod-3': { title: 'Module 3: Logic Coverage & Truth Tables', desc: 'CNF/DNF, clause determination, PC, CC, CoC, GACC, CACC, RACC, and RICC.' },
  'mod-4': { title: 'Module 4: Control Flow Graph (CFG) Coverage', desc: 'Node, Edge, Edge-Pair, Prime Path coverage, and Cyclomatic Complexity.' },
  'mod-5': { title: 'Module 5: Data Flow Coverage', desc: 'Definitions, c-use, p-use, def-clear paths, du-paths, All-Defs & All-Uses.' },
  'mod-6': { title: 'Module 6: Symbolic Execution & DART', desc: 'Symbolic states, path constraints, branch flipping, and concolic execution.' },
  'mod-7': { title: 'Module 7: Visual & Mixed PYQ Bank', desc: 'Image-based CFG, truth table, and code questions from 2022–2024 papers.' }
};

const PAGE_SIZE = 10;
let bank = {};
let activeMod = 'mod-1';
let activeFilter = 'ALL';
let page = 0;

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

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderQuestionCard(q, idx) {
  const card = document.createElement('div');
  card.className = 'pyq-card';

  const sol = q.solution || {};
  const hasPdfSol = Boolean(sol.st_id);

  const meta = document.createElement('div');
  meta.className = 'pyq-meta';
  meta.innerHTML = `
    <span class="badge badge-type">#${idx + 1} • ${q.qtype}</span>
    <span class="badge badge-mark">${q.mark} Marks</span>
    <span class="badge badge-freq">Appeared ${q.count}×</span>
    ${hasPdfSol ? `<span class="badge" style="background:var(--mint-soft);color:var(--mint);">✓ ${escapeHtml(sol.st_id)} Step-by-Step</span>` : ''}
  `;
  card.appendChild(meta);

  if (q.parent_html || (q.parent_images && q.parent_images.length)) {
    const pbox = document.createElement('div');
    pbox.className = 'pyq-parent';
    pbox.innerHTML = '<strong>Passage / Scenario Context:</strong><br/>' + (q.parent_html || '');
    (q.parent_images || []).forEach(src => {
      const img = document.createElement('img');
      img.className = 'pyq-img';
      img.loading = 'lazy';
      img.src = src;
      pbox.appendChild(img);
    });
    card.appendChild(pbox);
  }

  if (q.html) {
    const qt = document.createElement('div');
    qt.style.color = 'var(--text-primary)';
    qt.style.fontWeight = '600';
    qt.style.marginBottom = '10px';
    qt.innerHTML = q.html;
    card.appendChild(qt);
  }

  (q.images || []).forEach(src => {
    const img = document.createElement('img');
    img.className = 'pyq-img';
    img.loading = 'lazy';
    img.src = src;
    card.appendChild(img);
  });

  if (q.qtype === 'MCQ' && q.options && q.options.length) {
    const optsWrap = document.createElement('div');
    optsWrap.className = 'pyq-opts';
    let done = false;
    q.options.forEach(opt => {
      const btn = document.createElement('button');
      btn.className = 'pyq-opt-btn';
      if (opt.html) {
        const sp = document.createElement('span');
        sp.innerHTML = opt.html;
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
      if (opt.html) {
        const sp = document.createElement('span');
        sp.innerHTML = opt.html;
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
  }

  // Hidden Explained Solution Toggle
  const solActions = document.createElement('div');
  solActions.className = 'sol-actions';
  const solBtn = document.createElement('button');
  solBtn.className = 'btn btn-ghost';
  solBtn.textContent = hasPdfSol ? 'Show Explained Solution (CS3002 Book)' : 'Show Answer & Hint';

  const solBox = document.createElement('div');
  solBox.className = 'sol-box';
  solBox.hidden = true;
  solBox.style.display = 'none';

  let solHtml = '';
  if (sol.concepts) {
    solHtml += `<div class="sol-section"><div class="sol-label">Formulas / Concepts</div><div>${escapeHtml(sol.concepts)}</div></div>`;
  }
  if (sol.thinking) {
    solHtml += `<div class="sol-section"><div class="sol-label think">How to Start Thinking</div><div>${escapeHtml(sol.thinking)}</div></div>`;
  }
  if (sol.steps) {
    solHtml += `<div class="sol-section"><div class="sol-label">Step-by-Step Solution</div><div>${escapeHtml(sol.steps)}</div></div>`;
  }
  if (sol.final_answer) {
    solHtml += `<div class="sol-section"><div class="sol-label ans">Verified Answer</div><div><strong>${escapeHtml(sol.final_answer)}</strong></div></div>`;
  }
  if (sol.tip) {
    solHtml += `<div class="sol-section"><div class="sol-label tip">Memory Trick / Exam Tip</div><div>${escapeHtml(sol.tip)}</div></div>`;
  }
  solBox.innerHTML = solHtml;

  solBtn.addEventListener('click', () => {
    const isOpen = solBox.classList.toggle('open');
    solBox.hidden = !isOpen;
    solBox.style.display = isOpen ? 'block' : 'none';
    solBtn.textContent = isOpen
      ? 'Hide Solution'
      : (hasPdfSol ? 'Show Explained Solution (CS3002 Book)' : 'Show Answer & Hint');
    if (isOpen) renderMathIn(solBox);
  });

  solActions.appendChild(solBtn);
  card.appendChild(solActions);
  card.appendChild(solBox);

  return card;
}

function renderPracticeView() {
  const questions = bank[activeMod] || [];
  const meta = MODULE_META[activeMod] || { title: activeMod, desc: '' };

  document.getElementById('modTitle').textContent = meta.title;
  document.getElementById('modDesc').textContent = meta.desc;
  document.getElementById('backToModule').href = `index.html#${activeMod}`;

  document.querySelectorAll('.practice-tab').forEach(t => {
    t.classList.toggle('active', t.dataset.mod === activeMod);
  });

  const counts = {
    ALL: questions.length,
    MCQ: questions.filter(q => q.qtype === 'MCQ').length,
    MSQ: questions.filter(q => q.qtype === 'MSQ').length,
    SOL: questions.filter(q => q.solution && q.solution.st_id).length
  };

  const filtersWrap = document.getElementById('mpFilters');
  filtersWrap.innerHTML = `
    <button class="filter-pill ${activeFilter === 'ALL' ? 'active' : ''}" data-f="ALL">All (${counts.ALL})</button>
    ${counts.MCQ ? `<button class="filter-pill ${activeFilter === 'MCQ' ? 'active' : ''}" data-f="MCQ">MCQ (${counts.MCQ})</button>` : ''}
    ${counts.MSQ ? `<button class="filter-pill ${activeFilter === 'MSQ' ? 'active' : ''}" data-f="MSQ">MSQ (${counts.MSQ})</button>` : ''}
    ${counts.SOL ? `<button class="filter-pill ${activeFilter === 'SOL' ? 'active' : ''}" data-f="SOL">With PDF Solution (${counts.SOL})</button>` : ''}
  `;
  filtersWrap.querySelectorAll('.filter-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      activeFilter = pill.dataset.f;
      page = 0;
      renderPracticeView();
    });
  });

  const filtered = activeFilter === 'ALL'
    ? questions
    : activeFilter === 'SOL'
      ? questions.filter(q => q.solution && q.solution.st_id)
      : questions.filter(q => q.qtype === activeFilter);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (page >= totalPages) page = totalPages - 1;
  const start = page * PAGE_SIZE;
  const slice = filtered.slice(start, start + PAGE_SIZE);

  const list = document.getElementById('mpList');
  list.innerHTML = '';
  slice.forEach((q, i) => list.appendChild(renderQuestionCard(q, start + i)));

  document.getElementById('mpPageInfo').textContent = `Showing ${filtered.length ? start + 1 : 0}–${start + slice.length} of ${filtered.length}`;
  document.getElementById('mpPrev').disabled = page === 0;
  document.getElementById('mpNext').disabled = page >= totalPages - 1;

  renderMathIn(list);
}

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const reqMod = params.get('module');
  if (reqMod && MODULE_META[reqMod]) activeMod = reqMod;

  try {
    const res = await fetch('questions_by_module.json');
    bank = await res.json();

    const tabsWrap = document.getElementById('practiceTabs');
    Object.keys(MODULE_META).forEach(mod => {
      const cnt = (bank[mod] || []).length;
      const btn = document.createElement('button');
      btn.className = 'practice-tab';
      btn.dataset.mod = mod;
      btn.textContent = `${mod.toUpperCase()} (${cnt})`;
      btn.addEventListener('click', () => {
        activeMod = mod;
        activeFilter = 'ALL';
        page = 0;
        history.replaceState(null, '', `?module=${mod}`);
        renderPracticeView();
      });
      tabsWrap.appendChild(btn);
    });

    document.getElementById('mpPrev').addEventListener('click', () => {
      if (page > 0) { page--; renderPracticeView(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    });
    document.getElementById('mpNext').addEventListener('click', () => {
      page++; renderPracticeView(); window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    renderPracticeView();
  } catch (e) {
    document.getElementById('mpList').innerHTML = '<p>Failed to load questions_by_module.json.</p>';
  }
});
