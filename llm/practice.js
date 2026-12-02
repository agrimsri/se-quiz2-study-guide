const MODULE_META = {
  'mod-1': { title: 'Module 1: Tokenization & Embeddings', desc: 'BPE merges, WordPiece scoring, Unigram segmentation, and subword vocabularies.' },
  'mod-2': { title: 'Module 2: Transformer, Attention & LayerNorm', desc: 'Scaled dot-product attention, causal masking before softmax, multi-head shapes, and LayerNorm.' },
  'mod-3': { title: 'Module 3: Pre-Training (BERT, GPT, T5, BART)', desc: 'BERT MLM 80/10/10, GPT causal LM, T5 span corruption, and BART denoising.' },
  'mod-4': { title: 'Module 4: Fine-Tuning, Adapters & Transfer', desc: 'Zero-shot/few-shot transfer, decoder classification, and parameter-efficient adapters.' },
  'mod-5': { title: 'Module 5: Decoding, Sampling & Data', desc: 'Temperature scaling, Top-k, Nucleus (Top-p), and temperature task sampling.' },
  'mod-6': { title: 'Module 6: Visual & Mixed PYQ Bank', desc: 'Image-based Transformer, attention matrix, and tokenization PYQs.' }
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
    SA: questions.filter(q => q.qtype === 'SA').length
  };

  const filtersWrap = document.getElementById('mpFilters');
  filtersWrap.innerHTML = `
    <button class="filter-pill ${activeFilter === 'ALL' ? 'active' : ''}" data-f="ALL">All (${counts.ALL})</button>
    ${counts.MCQ ? `<button class="filter-pill ${activeFilter === 'MCQ' ? 'active' : ''}" data-f="MCQ">MCQ (${counts.MCQ})</button>` : ''}
    ${counts.MSQ ? `<button class="filter-pill ${activeFilter === 'MSQ' ? 'active' : ''}" data-f="MSQ">MSQ (${counts.MSQ})</button>` : ''}
    ${counts.SA ? `<button class="filter-pill ${activeFilter === 'SA' ? 'active' : ''}" data-f="SA">SA Numerical (${counts.SA})</button>` : ''}
  `;
  filtersWrap.querySelectorAll('.filter-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      activeFilter = pill.dataset.f;
      page = 0;
      renderPracticeView();
    });
  });

  const filtered = activeFilter === 'ALL' ? questions : questions.filter(q => q.qtype === activeFilter);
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
