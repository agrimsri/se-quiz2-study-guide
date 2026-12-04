const MODULE_META = {
  "mod-1": {
    title: "Module 1: Optimal Solutions, Branch-and-Bound & TSP",
    desc: "British Museum, BnB in State/Refinement Space, TSP Lower Bounds, Subtour Elimination & Inference.",
  },
  "mod-2": {
    title: "Module 2: Algorithm A*, Weighted A* & Space-Saving Variants",
    desc: "Admissibility, Consistency (Monotone), Dominance, wA*, IDA*, RBFS, Frontier/SMGS, Beam Stack Search.",
  },
  "mod-3": {
    title: "Module 3: Adversarial Game Playing (Minimax, α-β, SSS*)",
    desc: "Minimax backup, Alpha/Beta cutoffs, Move Ordering, SSS* (LIVE/SOLVED), Horizon Effect & Quiescence.",
  },
  "mod-4": {
    title: "Module 4: Automated Planning (STRIPS, GSP, PSP, Graphplan)",
    desc: "STRIPS operators, Forward/Backward planning, Goal Stack & Sussman Anomaly, Partial-Order Planning, Mutex & Graphplan.",
  },
  "mod-5": {
    title: "Module 5: State-Space Search & Mixed PYQ Bank",
    desc: "BFS, DFS, Best-First, Hill Climbing, MoveGen/RemoveSeen, and mixed conceptual/visual PYQs.",
  },
};

const PAGE_SIZE = 10;
let bank = {};
let activeMod = "mod-1";
let activeFilter = "ALL";
let page = 0;

function renderMathIn(el) {
  if (window.renderMathInElement && el) {
    window.renderMathInElement(el, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "$", right: "$", display: false },
      ],
      throwOnError: false,
    });
  }
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function normalizeAlnum(str) {
  return String(str || "")
    .trim()
    .replace(/\s+/g, "")
    .toUpperCase();
}

function renderQuestionCard(q, idx) {
  const card = document.createElement("div");
  card.className = "pyq-card";

  const meta = document.createElement("div");
  meta.className = "pyq-meta";
  meta.innerHTML = `
    <span class="badge badge-type">#${idx + 1} • ${escapeHtml(q.qtype)}</span>
    <span class="badge badge-mark">${q.mark} Marks</span>
    <span class="badge badge-freq">Appeared ${q.count}×</span>
  `;
  card.appendChild(meta);

  if (q.parent_html || (q.parent_images && q.parent_images.length)) {
    const pbox = document.createElement("div");
    pbox.className = "pyq-parent";
    pbox.innerHTML =
      "<strong>Passage / Scenario Context:</strong><br/>" +
      (q.parent_html || "");
    (q.parent_images || []).forEach((src) => {
      const img = document.createElement("img");
      img.className = "pyq-img";
      img.loading = "lazy";
      img.src = src;
      pbox.appendChild(img);
    });
    card.appendChild(pbox);
  }

  if (q.html) {
    const qt = document.createElement("div");
    qt.style.color = "var(--text-primary)";
    qt.style.fontWeight = "600";
    qt.style.marginBottom = "10px";
    qt.innerHTML = q.html;
    card.appendChild(qt);
  }

  (q.images || []).forEach((src) => {
    const img = document.createElement("img");
    img.className = "pyq-img";
    img.loading = "lazy";
    img.src = src;
    card.appendChild(img);
  });

  if (q.qtype === "MCQ" && q.options && q.options.length) {
    const optsWrap = document.createElement("div");
    optsWrap.className = "pyq-opts";
    let done = false;
    q.options.forEach((opt) => {
      const btn = document.createElement("button");
      btn.className = "pyq-opt-btn";
      if (opt.html) {
        const sp = document.createElement("span");
        sp.innerHTML = opt.html;
        btn.appendChild(sp);
      }
      if (opt.image) {
        const oimg = document.createElement("img");
        oimg.className = "pyq-img";
        oimg.loading = "lazy";
        oimg.style.maxHeight = "120px";
        oimg.src = opt.image;
        btn.appendChild(oimg);
      }
      btn.addEventListener("click", () => {
        if (done) return;
        done = true;
        const btns = optsWrap.querySelectorAll(".pyq-opt-btn");
        btns.forEach((b, bi) => {
          b.disabled = true;
          if (q.options[bi].is_correct) b.classList.add("correct");
        });
        if (!opt.is_correct) btn.classList.add("wrong");
      });
      optsWrap.appendChild(btn);
    });
    card.appendChild(optsWrap);
  } else if (q.qtype === "MSQ" && q.options && q.options.length) {
    const optsWrap = document.createElement("div");
    optsWrap.className = "pyq-opts";
    const checks = [];
    q.options.forEach((opt) => {
      const label = document.createElement("label");
      label.className = "pyq-opt-btn";
      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.style.marginTop = "4px";
      checks.push({ cb, label, opt });
      label.appendChild(cb);
      if (opt.html) {
        const sp = document.createElement("span");
        sp.innerHTML = opt.html;
        label.appendChild(sp);
      }
      if (opt.image) {
        const oimg = document.createElement("img");
        oimg.className = "pyq-img";
        oimg.loading = "lazy";
        oimg.style.maxHeight = "120px";
        oimg.src = opt.image;
        label.appendChild(oimg);
      }
      optsWrap.appendChild(label);
    });
    const checkBtn = document.createElement("button");
    checkBtn.className = "btn btn-primary";
    checkBtn.style.marginTop = "10px";
    checkBtn.textContent = "Check MSQ Answer";
    checkBtn.addEventListener("click", () => {
      checks.forEach(({ cb, label, opt }) => {
        cb.disabled = true;
        if (opt.is_correct) label.classList.add("correct");
        else if (cb.checked && !opt.is_correct) label.classList.add("wrong");
      });
      checkBtn.disabled = true;
    });
    card.appendChild(optsWrap);
    card.appendChild(checkBtn);
  } else if (q.qtype === "SA") {
    const row = document.createElement("div");
    row.className = "sa-row";
    const inp = document.createElement("input");
    inp.className = "sa-input";
    inp.type = "text";
    const isAlnum = q.response_type === "Alphanumeric";
    inp.placeholder = isAlnum
      ? "Enter answer (e.g. S,B,D,G)..."
      : "Enter numeric answer...";

    const chk = document.createElement("button");
    chk.className = "btn btn-primary";
    chk.textContent = "Check";
    const rev = document.createElement("button");
    rev.className = "btn btn-ghost";
    rev.textContent = "Reveal";
    const res = document.createElement("span");
    res.className = "sa-result";

    const rawStart = q.val_start !== null && q.val_start !== undefined ? String(q.val_start).trim() : "";
    const rawEnd = q.val_end !== null && q.val_end !== undefined ? String(q.val_end).trim() : "";

    let setOptions = null;
    if (rawStart.startsWith("[") && rawStart.endsWith("]")) {
      try {
        const parsed = JSON.parse(rawStart);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setOptions = parsed.map((v) => String(v).trim());
        }
      } catch (_) {}
    }

    const numStart = !isAlnum && !setOptions && rawStart !== "" ? parseFloat(rawStart) : NaN;
    const numEnd = !isAlnum && !setOptions && rawEnd !== "" ? parseFloat(rawEnd) : numStart;
    const isNumeric = !isAlnum && !setOptions && !isNaN(numStart);

    const acceptedDisplay = setOptions
      ? setOptions.join(" or ")
      : isNumeric
        ? (numStart === numEnd ? `${numStart}` : `${numStart} to ${numEnd}`)
        : (rawStart || "Open-ended subjective (see Study Guide Subjective Prep)");

    chk.addEventListener("click", () => {
      const userRaw = inp.value.trim();
      if (!userRaw || !rawStart) {
        res.style.color = "var(--peach)";
        res.textContent = `Answer: ${acceptedDisplay}`;
        return;
      }
      if (setOptions) {
        const matched = setOptions.some((opt) => {
          if (!isAlnum) {
            const uNum = parseFloat(userRaw);
            const oNum = parseFloat(opt);
            if (!isNaN(uNum) && !isNaN(oNum)) return Math.abs(uNum - oNum) <= 1e-6;
          }
          return normalizeAlnum(userRaw) === normalizeAlnum(opt);
        });
        if (matched) {
          res.style.color = "var(--mint)";
          res.textContent = `✓ Correct! (Accepted: ${acceptedDisplay})`;
        } else {
          res.style.color = "var(--coral)";
          res.textContent = `✗ Incorrect (Accepted: ${acceptedDisplay})`;
        }
      } else if (isNumeric) {
        const val = parseFloat(userRaw);
        if (isNaN(val)) {
          res.style.color = "var(--peach)";
          res.textContent = `Answer: ${acceptedDisplay}`;
          return;
        }
        if (val >= numStart - 1e-6 && val <= numEnd + 1e-6) {
          res.style.color = "var(--mint)";
          res.textContent = `✓ Correct! (Accepted: ${acceptedDisplay})`;
        } else {
          res.style.color = "var(--coral)";
          res.textContent = `✗ Incorrect (Accepted: ${acceptedDisplay})`;
        }
      } else {
        const normUser = normalizeAlnum(userRaw);
        const normAns = normalizeAlnum(rawStart);
        if (normUser === normAns) {
          res.style.color = "var(--mint)";
          res.textContent = `✓ Correct! (${acceptedDisplay})`;
        } else {
          res.style.color = "var(--coral)";
          res.textContent = `✗ Incorrect (Accepted: ${acceptedDisplay})`;
        }
      }
    });

    inp.addEventListener("keydown", (e) => {
      if (e.key === "Enter") chk.click();
    });

    rev.addEventListener("click", () => {
      res.style.color = "var(--lavender)";
      res.textContent = `Answer: ${acceptedDisplay}`;
    });

    row.append(inp, chk, rev, res);
    card.appendChild(row);
  }

  // Hidden Verified Answer & Exam History Toggle
  const solActions = document.createElement("div");
  solActions.className = "sol-actions";
  const solBtn = document.createElement("button");
  solBtn.className = "btn btn-ghost";
  solBtn.textContent = "Show Verified Answer & Exam Info";

  const solBox = document.createElement("div");
  solBox.className = "sol-box";
  solBox.hidden = true;
  solBox.style.display = "none";

  let ansHtml = "";
  if (q.qtype === "MCQ" || q.qtype === "MSQ") {
    const correctOpts = (q.options || []).filter((o) => o.is_correct);
    if (correctOpts.length) {
      ansHtml = correctOpts
        .map((o) => (o.html ? o.html : o.image ? `<img src="${o.image}" class="inline-eq-img" alt="option" />` : "Option"))
        .join("<br/>");
    } else {
      ansHtml = "No answer key recorded.";
    }
  } else if (q.qtype === "SA") {
    const vs = q.val_start !== null && q.val_start !== undefined ? String(q.val_start).trim() : "";
    let formatted = vs;
    if (vs.startsWith("[") && vs.endsWith("]")) {
      try {
        const parsed = JSON.parse(vs);
        if (Array.isArray(parsed) && parsed.length > 0) formatted = parsed.join(" or ");
      } catch (_) {}
    } else if (vs && q.val_end !== null && q.val_end !== undefined && q.val_end !== q.val_start) {
      formatted = `${vs} to ${q.val_end}`;
    } else if (!vs) {
      formatted = "Open-ended subjective (see Study Guide Subjective Prep)";
    }
    ansHtml = escapeHtml(formatted);
  }

  const bundlesStr = (q.bundles || []).join(", ") || "Past Quiz 2";
  solBox.innerHTML = `
    <div class="sol-section">
      <div class="sol-label ans">Verified Answer</div>
      <div><strong>${ansHtml}</strong></div>
    </div>
    <div class="sol-section">
      <div class="sol-label tip">Exam Appearances (${q.count}×)</div>
      <div>${escapeHtml(bundlesStr)}</div>
    </div>
  `;

  solBtn.addEventListener("click", () => {
    const isOpen = solBox.classList.toggle("open");
    solBox.hidden = !isOpen;
    solBox.style.display = isOpen ? "block" : "none";
    solBtn.textContent = isOpen
      ? "Hide Answer & Exam Info"
      : "Show Verified Answer & Exam Info";
    if (isOpen) renderMathIn(solBox);
  });

  solActions.appendChild(solBtn);
  card.appendChild(solActions);
  card.appendChild(solBox);

  return card;
}

function renderPracticeView() {
  const questions = bank[activeMod] || [];
  const meta = MODULE_META[activeMod] || { title: activeMod, desc: "" };

  document.getElementById("modTitle").textContent = meta.title;
  document.getElementById("modDesc").textContent = meta.desc;
  document.getElementById("backToModule").href = `index.html#${activeMod}`;

  document.querySelectorAll(".practice-tab").forEach((t) => {
    t.classList.toggle("active", t.dataset.mod === activeMod);
  });

  const counts = {
    ALL: questions.length,
    MCQ: questions.filter((q) => q.qtype === "MCQ").length,
    MSQ: questions.filter((q) => q.qtype === "MSQ").length,
    SA: questions.filter((q) => q.qtype === "SA").length,
  };

  const filtersWrap = document.getElementById("mpFilters");
  filtersWrap.innerHTML = `
    <button class="filter-pill ${activeFilter === "ALL" ? "active" : ""}" data-f="ALL">All (${counts.ALL})</button>
    ${counts.MCQ ? `<button class="filter-pill ${activeFilter === "MCQ" ? "active" : ""}" data-f="MCQ">MCQ (${counts.MCQ})</button>` : ""}
    ${counts.MSQ ? `<button class="filter-pill ${activeFilter === "MSQ" ? "active" : ""}" data-f="MSQ">MSQ (${counts.MSQ})</button>` : ""}
    ${counts.SA ? `<button class="filter-pill ${activeFilter === "SA" ? "active" : ""}" data-f="SA">SA (${counts.SA})</button>` : ""}
  `;
  filtersWrap.querySelectorAll(".filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      activeFilter = pill.dataset.f;
      page = 0;
      renderPracticeView();
    });
  });

  const filtered =
    activeFilter === "ALL"
      ? questions
      : questions.filter((q) => q.qtype === activeFilter);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  if (page >= totalPages) page = totalPages - 1;
  const start = page * PAGE_SIZE;
  const slice = filtered.slice(start, start + PAGE_SIZE);

  const list = document.getElementById("mpList");
  list.innerHTML = "";
  slice.forEach((q, i) => list.appendChild(renderQuestionCard(q, start + i)));

  document.getElementById("mpPageInfo").textContent =
    `Showing ${filtered.length ? start + 1 : 0}–${start + slice.length} of ${filtered.length}`;
  document.getElementById("mpPrev").disabled = page === 0;
  document.getElementById("mpNext").disabled = page >= totalPages - 1;

  renderMathIn(list);
}

document.addEventListener("DOMContentLoaded", async () => {
  const params = new URLSearchParams(window.location.search);
  const reqMod = params.get("module");
  if (reqMod && MODULE_META[reqMod]) activeMod = reqMod;

  try {
    const res = await fetch("questions_by_module.json");
    bank = await res.json();

    const tabsWrap = document.getElementById("practiceTabs");
    Object.keys(MODULE_META).forEach((mod) => {
      const cnt = (bank[mod] || []).length;
      const btn = document.createElement("button");
      btn.className = "practice-tab";
      btn.dataset.mod = mod;
      btn.textContent = `${mod.toUpperCase()} (${cnt})`;
      btn.addEventListener("click", () => {
        activeMod = mod;
        activeFilter = "ALL";
        page = 0;
        history.replaceState(null, "", `?module=${mod}`);
        renderPracticeView();
      });
      tabsWrap.appendChild(btn);
    });

    document.getElementById("mpPrev").addEventListener("click", () => {
      if (page > 0) {
        page--;
        renderPracticeView();
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
    document.getElementById("mpNext").addEventListener("click", () => {
      page++;
      renderPracticeView();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    renderPracticeView();
  } catch (e) {
    document.getElementById("mpList").innerHTML =
      "<p>Failed to load questions_by_module.json.</p>";
  }
});
