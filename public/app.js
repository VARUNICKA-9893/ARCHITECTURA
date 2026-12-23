(() => {
  const V = window.ARCHITECTURA_VISUALS;

  const STUDIO_CONCEPTS = [
    { tag: "Concept Inspiration", title: "Sculpted Void Courtyards", desc: "Carving quiet negative space inside dense urban plots to introduce sky, rain, and birdsong." },
    { tag: "Residential Design", title: "Threshold Pavilion Homes", desc: "Deep shaded verandas dissolving boundaries between living rooms, gardens, and horizon." },
    { tag: "Commercial Architecture", title: "Daylit Atria Workspaces", desc: "Multi-story timber staircases turning vertical circulation into spontaneous creative plazas." },
    { tag: "Interior Architecture", title: "Tactile Monolith Rooms", desc: "Pairing lime plaster, fluted stone, and concealed grazing light for serene sensory depth." },
    { tag: "Landscape Design", title: "Sponge City Terraces", desc: "Stepped bioswales, native canopies, and permeable basalt paths absorbing seasonal storm surges." },
    { tag: "Small-Space Design", title: "Micro-Loft Choreography", desc: "Modular oak joinery unfolding sleeping, studio, and dining zones within 28 m²." },
    { tag: "Sustainable Concepts", title: "Zero-Carbon Civic Shells", desc: "Passively cooled rammed-earth halls paired with solar roofs and rainwater cisterns." },
  ];

  const FUTURE_TOPICS = [
    ["01", "AI in Architecture", "Machine-learning tools exploring thousands of daylight, acoustics, and massing options in seconds while leaving poetic judgment to humans."],
    ["02", "Generative Design", "Rule-based systems iterating lightweight bone-inspired structural skeletons that slash steel and concrete waste."],
    ["03", "Parametric Architecture", "Responsive double-curved shells whose facade panels adapt automatically to wind loads, solar angles, and robotic assembly."],
    ["04", "3D Printed Buildings", "Large-scale robotic extruders printing low-carbon clay, hempcrete, and earthen habitats rapidly with minimal formwork waste."],
    ["05", "Smart Cities", "Sensor-informed districts optimizing transit corridors, shaded microclimates, clean energy microgrids, and civic equity."],
    ["06", "Sustainable Skyscrapers", "Hybrid mass-timber towers wrapped in double-skin solar facades and wind-sculpted sky gardens."],
    ["07", "Biophilic Architecture", "Weaving living plants, natural water acoustics, circadian light, and organic textures deep inside urban interiors."],
    ["08", "Adaptive Reuse", "Giving retired warehouses, grain silos, and offices luminous second lives to preserve embodied carbon and cultural memory."],
    ["09", "Future Housing", "Flexible, modular, net-positive neighborhoods adapting effortlessly across changing families, climates, and work rhythms."],
  ];

  const state = {
    styles: [],
    modules: [],
    masterpieces: [],
    materials: [],
    journal: [],
    quizQuestions: [],
    showcase: [],
    user: null,
    userState: { enrolled: [], completed: [], favorites: [], quizAttempts: [], badges: [] },
    activeStyleFilter: "all",
    activeModuleId: "mod-01",
    activeRegionId: "Asia",
    activeMaterialId: "concrete",
    activeQuizCategory: "Mixed Challenge",
  };

  const $ = (sel) => document.querySelector(sel);
  const modalBackdrop = $("#modal-backdrop");
  const modalDialog = $("#modal-dialog");
  const modalBody = $("#modal-body");
  const toastEl = $("#toast");
  let toastTimer = null;

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toastEl.hidden = true; }, 2800);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function openModal(html, dark = false) {
    modalDialog.classList.toggle("modal-dark", dark);
    modalBody.innerHTML = html;
    modalBackdrop.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal() {
    modalBackdrop.hidden = true;
    document.body.style.overflow = "";
  }

  $("#modal-close").addEventListener("click", closeModal);
  modalBackdrop.addEventListener("click", (e) => {
    if (e.target === modalBackdrop) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !modalBackdrop.hidden) closeModal();
  });

  async function api(url, opts = {}) {
    const res = await fetch(url, {
      headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
      credentials: "same-origin",
      ...opts,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
    return data;
  }

  function isFavorite(type, id) {
    return state.userState.favorites.some((f) => f.item_type === type && String(f.item_id) === String(id));
  }

  function syncHeaderAuth() {
    const signedIn = Boolean(state.user);
    $("#auth-nav-btn").textContent = signedIn ? "Sign Out" : "Sign In";
    $("#dashboard-nav-btn").hidden = !signedIn;
    $("#admin-nav-btn").hidden = !(signedIn && state.user.role === "admin");
  }

  // ---- RENDERERS ----
  function renderStyles() {
    const filter = state.activeStyleFilter;
    const filtered = state.styles.filter((s) => {
      if (filter === "all") return true;
      if (filter === "historical") return ["gothic", "renaissance", "classical", "vernacular"].includes(s.id);
      if (filter === "modern") return ["modern", "contemporary", "brutalist", "minimalist", "organic"].includes(s.id);
      if (filter === "future") return ["sustainable", "parametric", "futuristic"].includes(s.id);
      return true;
    });

    $("#styles-grid").innerHTML = filtered
      .map(
        (s) => `
        <article class="style-card">
          <div class="card-media">${V.cardMedia(s.visual_key, s.name)}</div>
          <div class="card-body">
            <div class="card-meta">${escapeHtml(s.era)}</div>
            <h3>${escapeHtml(s.name)}</h3>
            <p>${escapeHtml(s.summary)}</p>
            <div class="card-actions">
              <button type="button" class="btn btn-outline-dark btn-sm" data-open-style="${s.id}">Explore More &rarr;</button>
              <button type="button" class="action-chip ${isFavorite("style", s.id) ? "active" : ""}" data-fav-type="style" data-fav-id="${s.id}">
                ${isFavorite("style", s.id) ? "Saved" : "Save"}
              </button>
            </div>
          </div>
        </article>`
      )
      .join("");
  }

  function renderAcademy() {
    const totalLessons = state.modules.reduce((sum, m) => sum + m.lessons.length, 0);
    const doneCount = state.userState.completed.length;
    const pctAll = totalLessons ? Math.round((doneCount / totalLessons) * 100) : 0;
    $("#academy-overall-progress").textContent = `${pctAll}% COMPLETE (${doneCount}/${totalLessons})`;

    $("#module-list").innerHTML = state.modules
      .map((m) => {
        const mDone = m.lessons.filter((l) => state.userState.completed.includes(l.id)).length;
        const pct = m.lessons.length ? Math.round((mDone / m.lessons.length) * 100) : 0;
        return `
          <button type="button" class="module-tab ${m.id === state.activeModuleId ? "active" : ""}" data-module-id="${m.id}">
            <div class="mod-code">${escapeHtml(m.code)} &middot; ${escapeHtml(m.level)}</div>
            <h4>${escapeHtml(m.title)}</h4>
            <div style="font-size:0.78rem;color:var(--concrete);">${mDone}/${m.lessons.length} lessons completed</div>
            <div class="progress-mini"><span style="width:${pct}%"></span></div>
          </button>`;
      })
      .join("");

    const active = state.modules.find((m) => m.id === state.activeModuleId) || state.modules[0];
    if (!active) return;
    const enrolled = state.userState.enrolled.includes(active.id);

    $("#module-detail").innerHTML = `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:1rem;align-items:flex-start;">
        <div>
          <span class="eyebrow">${escapeHtml(active.code)} &middot; ${escapeHtml(active.duration)}</span>
          <h3 class="display-title" style="font-size:2rem;color:var(--white);">${escapeHtml(active.title)}</h3>
          <p style="color:rgba(245,244,240,0.8);max-width:60ch;margin-top:0.4rem;">${escapeHtml(active.summary)}</p>
        </div>
        <button type="button" class="btn ${enrolled ? "btn-ghost-light" : "btn-primary"} btn-sm" id="enroll-mod-btn" data-mod-id="${active.id}">
          ${enrolled ? "Enrolled ✓" : "Enroll in Module"}
        </button>
      </div>
      <div style="margin-top:1.25rem;">
        <strong style="font-size:0.74rem;letter-spacing:0.14em;text-transform:uppercase;color:var(--sand);">Learning Objectives</strong>
        <ul style="margin:0.45rem 0 0;padding-left:1.1rem;font-size:0.9rem;color:rgba(245,244,240,0.84);">
          ${active.objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}
        </ul>
      </div>
      <div class="lesson-list">
        ${active.lessons
          .map((l) => {
            const done = state.userState.completed.includes(l.id);
            return `
              <div class="lesson-item ${done ? "completed" : ""}">
                <div>
                  <h5>${l.order_index}. ${escapeHtml(l.title)} <span style="color:var(--sand);font-size:0.76rem;font-weight:400;">&middot; ${escapeHtml(l.duration)}</span></h5>
                  <p>${escapeHtml(l.overview)}</p>
                  <ul class="lesson-points">
                    ${l.key_points.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}
                  </ul>
                  <p style="margin-top:0.45rem;font-size:0.8rem;color:var(--sand);">Case Example: ${escapeHtml(l.example)}</p>
                </div>
                <button type="button" class="btn ${done ? "btn-ghost-light" : "btn-primary"} btn-sm" data-complete-lesson="${l.id}">
                  ${done ? "Completed ✓" : "Mark Done"}
                </button>
              </div>`;
          })
          .join("")}
      </div>`;
  }

  function renderMasterpieces() {
    $("#masterpieces-track").innerHTML = state.masterpieces
      .map(
        (m) => `
        <article class="master-card">
          <div class="card-media">${V.cardMedia(m.visual_key, m.name)}</div>
          <div class="card-body">
            <div class="card-meta">${escapeHtml(m.year)} &middot; ${escapeHtml(m.region)}</div>
            <h3>${escapeHtml(m.name)}</h3>
            <p style="margin-bottom:0.4rem;"><strong>${escapeHtml(m.architect)}</strong><br/>${escapeHtml(m.location)}</p>
            <div class="card-actions" style="margin-top:1rem;">
              <button type="button" class="btn btn-dark btn-sm" data-open-master="${m.id}">View Dossier</button>
              <button type="button" class="action-chip ${isFavorite("masterpiece", m.id) ? "active" : ""}" data-fav-type="masterpiece" data-fav-id="${m.id}">
                ${isFavorite("masterpiece", m.id) ? "Saved" : "Save"}
              </button>
            </div>
          </div>
        </article>`
      )
      .join("");
  }

  function renderStudio() {
    $("#studio-grid").innerHTML = STUDIO_CONCEPTS.map(
      (c) => `
      <div class="studio-card">
        <span>${escapeHtml(c.tag)}</span>
        <h3>${escapeHtml(c.title)}</h3>
        <p>${escapeHtml(c.desc)}</p>
      </div>`
    ).join("");
  }

  function renderWorld() {
    $("#world-map-frame").innerHTML = V.worldMapSvg(state.activeRegionId);
    const region = V.REGIONS.find((r) => r.id === state.activeRegionId) || V.REGIONS[0];
    const regionIcons = state.masterpieces.filter((m) => m.region === region.id);
    $("#region-panel").innerHTML = `
      <span class="eyebrow">Selected Region</span>
      <h3>${escapeHtml(region.id)}</h3>
      <p style="color:rgba(245,244,240,0.84);">${escapeHtml(region.identity)}</p>
      <p style="font-size:0.86rem;margin-top:1rem;"><strong style="color:var(--sand);">Traditional Identity:</strong> ${escapeHtml(region.traditional)}</p>
      <p style="font-size:0.86rem;"><strong style="color:var(--sand);">Contemporary Expression:</strong> ${escapeHtml(region.contemporary)}</p>
      <strong style="display:block;font-size:0.74rem;letter-spacing:0.14em;text-transform:uppercase;color:var(--sand);margin-top:1.2rem;">Key Landmarks</strong>
      <ul>${region.landmarks.map((l) => `<li>${escapeHtml(l)}</li>`).join("")}</ul>
      ${regionIcons.length ? `<div class="chip-row">${regionIcons.map((m) => `<button type="button" class="chip" style="border:0;cursor:pointer;" data-open-master="${m.id}">${escapeHtml(m.name)}</button>`).join("")}</div>` : ""}`;
  }

  function renderDiagrams() {
    $("#diagrams-grid").innerHTML = V.DIAGRAMS.map(
      (d) => `
      <article class="diagram-card">
        ${d.svg}
        <div class="card-body">
          <div class="card-meta">${escapeHtml(d.tag)}</div>
          <h3>${escapeHtml(d.title)}</h3>
          <p style="margin:0;">${escapeHtml(d.caption)}</p>
        </div>
      </article>`
    ).join("");
  }

  function renderMaterials() {
    $("#material-list").innerHTML = state.materials
      .map(
        (m) => `
        <button type="button" class="mat-btn ${m.id === state.activeMaterialId ? "active" : ""}" data-mat-id="${m.id}">
          <span class="mat-swatch" style="background:${m.swatch}"></span>
          <div>
            <strong style="display:block;font-size:0.92rem;">${escapeHtml(m.name)}</strong>
            <span style="font-size:0.74rem;color:var(--concrete);">${escapeHtml(m.category)}</span>
          </div>
        </button>`
      )
      .join("");

    const m = state.materials.find((x) => x.id === state.activeMaterialId) || state.materials[0];
    if (!m) return;
    $("#material-detail").innerHTML = `
      <span class="eyebrow">${escapeHtml(m.category)}</span>
      <h3 class="display-title" style="font-size:2rem;color:var(--white);">${escapeHtml(m.name)}</h3>
      <p style="color:rgba(245,244,240,0.84);">${escapeHtml(m.summary)}</p>
      <div class="two-col-list">
        <div>
          <strong style="font-size:0.74rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--sand);">Properties</strong>
          <ul>${m.properties.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul>
        </div>
        <div>
          <strong style="font-size:0.74rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--sand);">Applications</strong>
          <ul>${m.applications.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul>
        </div>
        <div>
          <strong style="font-size:0.74rem;letter-spacing:0.12em;text-transform:uppercase;color:#98B888;">Advantages</strong>
          <ul>${m.pros.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul>
        </div>
        <div>
          <strong style="font-size:0.74rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--terracotta);">Trade-offs</strong>
          <ul>${m.cons.map((p) => `<li>${escapeHtml(p)}</li>`).join("")}</ul>
        </div>
      </div>
      <div style="margin-top:1.4rem;">
        <strong style="font-size:0.74rem;letter-spacing:0.12em;text-transform:uppercase;color:var(--sand);">Architectural Examples</strong>
        <div class="chip-row">${m.examples.map((ex) => `<span class="chip" style="background:rgba(216,198,165,0.16);color:var(--sand);">${escapeHtml(ex)}</span>`).join("")}</div>
      </div>`;
  }

  function renderFuture() {
    $("#future-grid").innerHTML = FUTURE_TOPICS.map(
      ([idx, title, desc]) => `
      <article class="future-card">
        <span class="future-index">${idx}</span>
        <h3>${escapeHtml(title)}</h3>
        <p>${escapeHtml(desc)}</p>
      </article>`
    ).join("");
  }

  function renderShowcase() {
    const fallbackKeys = ["modern", "brutalist", "organic", "sustainable", "contemporary", "minimalist"];
    $("#showcase-grid").innerHTML = state.showcase
      .map((p, idx) => {
        const posterKey =
          p.category.toLowerCase().includes("sustain") ? "sustainable" :
          p.category.toLowerCase().includes("resid") ? "organic" :
          p.category.toLowerCase().includes("urban") ? "futuristic" :
          p.category.toLowerCase().includes("civic") ? "modern" :
          fallbackKeys[idx % fallbackKeys.length];
        const media = p.image_url
          ? `<img src="${escapeHtml(p.image_url)}" alt="${escapeHtml(p.title)}" loading="lazy" />`
          : V.posterSvg(posterKey, p.title);
        const canDel = state.user && (state.user.id === p.user_id || state.user.role === "admin");
        return `
          <article class="project-card">
            <div class="card-media">${media}</div>
            <div class="card-body">
              <div class="card-meta">${escapeHtml(p.category)} &middot; ${escapeHtml(p.location)} &middot; ${escapeHtml(p.year)}</div>
              <h3>${escapeHtml(p.title)}</h3>
              <div class="project-author">By ${escapeHtml(p.author_name)}${p.author_studio ? ` &middot; ${escapeHtml(p.author_studio)}` : ""}</div>
              <p>${escapeHtml(p.concept)}</p>
              <div class="project-actions">
                <button type="button" class="action-chip ${p.liked ? "active" : ""}" data-like-proj="${p.id}">♥ ${p.like_count}</button>
                <button type="button" class="action-chip" data-comment-proj="${p.id}">Comments (${p.comment_count})</button>
                <button type="button" class="action-chip ${isFavorite("showcase", p.id) ? "active" : ""}" data-fav-type="showcase" data-fav-id="${p.id}">
                  ${isFavorite("showcase", p.id) ? "Saved" : "Save"}
                </button>
                ${canDel ? `<button type="button" class="action-chip" data-del-proj="${p.id}" style="margin-left:auto;color:#A13E2C;">Delete</button>` : ""}
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  function renderJournal() {
    $("#journal-grid").innerHTML = state.journal
      .map(
        (a) => `
        <article class="style-card">
          <div class="card-media">${V.cardMedia(a.visual_key, a.title)}</div>
          <div class="card-body">
            <div class="card-meta">${escapeHtml(a.category)} &middot; ${escapeHtml(a.read_time)}</div>
            <h3>${escapeHtml(a.title)}</h3>
            <p>${escapeHtml(a.excerpt)}</p>
            <div class="card-actions">
              <span style="font-size:0.78rem;color:var(--olive);">${escapeHtml(a.author)}</span>
              <button type="button" class="btn btn-outline-dark btn-sm" data-open-article="${a.id}">Read Essay &rarr;</button>
            </div>
          </div>
        </article>`
      )
      .join("");
  }

  function renderQuiz() {
    const qs =
      state.activeQuizCategory === "Mixed Challenge"
        ? state.quizQuestions
        : state.quizQuestions.filter((q) => q.category === state.activeQuizCategory);

    if (!qs.length) {
      $("#quiz-box").innerHTML = `<p>No questions available for this category.</p>`;
      return;
    }

    $("#quiz-box").innerHTML = `
      <form id="quiz-form">
        ${qs
          .map(
            (q, i) => `
          <div class="quiz-question" data-qid="${q.id}">
            <span class="mod-code" style="font-size:0.68rem;letter-spacing:0.15em;color:var(--sand);">${escapeHtml(q.category)} &middot; Q${i + 1}</span>
            <h4>${escapeHtml(q.prompt)}</h4>
            <div class="quiz-options">
              ${q.options
                .map(
                  (opt, idx) => `
                <label class="quiz-opt" data-opt-idx="${idx}">
                  <input type="radio" name="${q.id}" value="${idx}" required />
                  <span>${escapeHtml(opt)}</span>
                </label>`
                )
                .join("")}
            </div>
            <p class="quiz-feedback" style="margin:0.6rem 0 0;font-size:0.84rem;color:var(--sand);"></p>
          </div>`
          )
          .join("")}
        <button type="submit" class="btn btn-primary">Submit Challenge for Grading</button>
        <p id="quiz-result" style="margin:1rem 0 0;font-family:var(--font-serif);font-size:1.35rem;color:var(--sand);"></p>
      </form>`;

    $("#quiz-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const answers = {};
      for (const q of qs) {
        const picked = e.target.querySelector(`input[name="${q.id}"]:checked`);
        if (picked) answers[q.id] = Number(picked.value);
      }
      try {
        const res = await api("/api/quizzes/submit", {
          method: "POST",
          body: JSON.stringify({ category: state.activeQuizCategory, answers }),
        });
        if (res.userState) state.userState = res.userState;
        res.review.forEach((r) => {
          const wrap = e.target.querySelector(`[data-qid="${r.id}"]`);
          if (!wrap) return;
          wrap.querySelectorAll(".quiz-opt").forEach((lbl) => {
            const idx = Number(lbl.dataset.optIdx);
            if (idx === r.correct_index) lbl.classList.add("correct");
            else if (idx === r.picked && !r.correct) lbl.classList.add("wrong");
          });
          wrap.querySelector(".quiz-feedback").textContent = `${r.correct ? "✓ Correct — " : "✕ Review — "}${r.explanation}`;
        });
        $("#quiz-result").textContent = `Score: ${res.score} / ${res.total} (${Math.round((res.score / res.total) * 100)}%)${state.user ? " — saved to your profile." : " — sign in to save scores & badges."}`;
      } catch (err) {
        toast(err.message);
      }
    });
  }

  // ---- MODALS ----
  function openStyleModal(id) {
    const s = state.styles.find((x) => x.id === id);
    if (!s) return;
    openModal(`
      <span class="eyebrow">${escapeHtml(s.era)}</span>
      <h2 class="display-title">${escapeHtml(s.name)}</h2>
      <div class="modal-media">${V.cardMedia(s.visual_key, s.name)}</div>
      <p><strong>History:</strong> ${escapeHtml(s.history)}</p>
      <p><strong>Design Philosophy:</strong> ${escapeHtml(s.philosophy)}</p>
      <div class="two-col-list" style="color:var(--obsidian);">
        <div>
          <strong>Key Characteristics</strong>
          <ul style="color:#464A4D;">${s.characteristics.map((c) => `<li>${escapeHtml(c)}</li>`).join("")}</ul>
        </div>
        <div>
          <strong>Notable Architects</strong>
          <ul style="color:#464A4D;">${s.architects.map((a) => `<li>${escapeHtml(a)}</li>`).join("")}</ul>
        </div>
      </div>
      <div style="margin-top:1rem;"><strong>Iconic Examples</strong><div class="chip-row">${s.examples.map((ex) => `<span class="chip">${escapeHtml(ex)}</span>`).join("")}</div></div>
    `);
  }

  function openMasterModal(id) {
    const m = state.masterpieces.find((x) => x.id === id);
    if (!m) return;
    openModal(`
      <span class="eyebrow">${escapeHtml(m.style)} &middot; ${escapeHtml(m.year)}</span>
      <h2 class="display-title">${escapeHtml(m.name)}</h2>
      <p style="color:var(--olive);font-weight:600;">${escapeHtml(m.architect)} &mdash; ${escapeHtml(m.location)}</p>
      <div class="modal-media">${V.cardMedia(m.visual_key, m.name)}</div>
      <p><strong>Design Concept:</strong> ${escapeHtml(m.concept)}</p>
      <p><strong>Structural System:</strong> ${escapeHtml(m.structure)}</p>
      <p><strong>Drawing / Geometry Note:</strong> ${escapeHtml(m.drawing_note)}</p>
      <div><strong>Materials Used</strong><div class="chip-row">${m.materials.map((mat) => `<span class="chip">${escapeHtml(mat)}</span>`).join("")}</div></div>
      <strong>Architectural Facts</strong>
      <ul style="color:#464A4D;">${m.facts.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul>
    `);
  }

  function openArticleModal(id) {
    const a = state.journal.find((x) => Number(x.id) === Number(id));
    if (!a) return;
    openModal(`
      <span class="eyebrow">${escapeHtml(a.category)} &middot; ${escapeHtml(a.read_time)}</span>
      <h2 class="display-title">${escapeHtml(a.title)}</h2>
      <p style="color:var(--olive);font-weight:600;">By ${escapeHtml(a.author)} &middot; ${escapeHtml(a.published_date)}</p>
      <div class="modal-media">${V.cardMedia(a.visual_key, a.title)}</div>
      ${a.body.split("\n\n").map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
    `);
  }

  async function openCommentsModal(projectId) {
    const proj = state.showcase.find((p) => p.id === Number(projectId));
    if (!proj) return;
    const { comments } = await api(`/api/showcase/${projectId}/comments`);
    openModal(`
      <span class="eyebrow">${escapeHtml(proj.category)} &middot; ${escapeHtml(proj.location)}</span>
      <h2 class="display-title" style="font-size:2rem;">${escapeHtml(proj.title)}</h2>
      <p>${escapeHtml(proj.concept)}</p>
      <h4 style="margin-top:1.5rem;">Community Critique (${comments.length})</h4>
      <div id="comments-list" style="display:grid;gap:0.75rem;margin-bottom:1.25rem;">
        ${comments.length ? comments.map((c) => `<div style="padding:0.8rem 1rem;background:#EAE5DB;"><strong>${escapeHtml(c.author_name)}</strong> <span style="font-size:0.78rem;color:var(--olive);">(${escapeHtml(c.author_title)})</span><p style="margin:0.3rem 0 0;">${escapeHtml(c.body)}</p></div>`).join("") : `<p style="color:#555;">No comments yet. Start the critique below.</p>`}
      </div>
      <form id="comment-form" class="form-stack">
        <textarea name="body" rows="3" placeholder="Share constructive feedback on spatial light, structure, or materials..." required></textarea>
        <button type="submit" class="btn btn-dark btn-sm">Post Comment</button>
      </form>
    `);

    $("#comment-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!state.user) {
        toast("Please sign in to post comments.");
        openAuthModal();
        return;
      }
      try {
        const text = e.target.body.value.trim();
        const res = await api(`/api/showcase/${projectId}/comments`, {
          method: "POST",
          body: JSON.stringify({ body: text }),
        });
        state.showcase = res.projects;
        renderShowcase();
        openCommentsModal(projectId);
      } catch (err) {
        toast(err.message);
      }
    });
  }

  function openAuthModal() {
    openModal(`
      <span class="eyebrow">ARCHITECTURA Account</span>
      <h2 class="display-title" style="font-size:2rem;color:var(--white);">Sign In or Create Studio Account</h2>
      <p style="font-size:0.86rem;color:var(--concrete);">Demo Member: <code>maya@architectura.org</code> / <code>Studio2026!</code><br/>Demo Admin: <code>admin@architectura.org</code> / <code>Admin2026!</code></p>
      <div class="tab-bar" style="margin-top:1rem;">
        <button type="button" class="tab-btn active" id="auth-tab-login">Login</button>
        <button type="button" class="tab-btn" id="auth-tab-reg">Register</button>
      </div>
      <form id="auth-login-form" class="form-stack">
        <input type="email" name="email" placeholder="Email address" required />
        <input type="password" name="password" placeholder="Password" required />
        <button type="submit" class="btn btn-primary">Sign In</button>
      </form>
      <form id="auth-reg-form" class="form-stack" hidden>
        <input type="text" name="name" placeholder="Full name" required />
        <input type="text" name="title" placeholder="Role (e.g. Architecture Student)" />
        <input type="email" name="email" placeholder="Email address" required />
        <input type="password" name="password" placeholder="Password (min 6 chars)" required />
        <button type="submit" class="btn btn-primary">Create Account</button>
      </form>
      <p id="auth-error" style="color:var(--terracotta);font-weight:600;margin-top:0.8rem;"></p>
    `, true);

    const loginForm = $("#auth-login-form");
    const regForm = $("#auth-reg-form");
    $("#auth-tab-login").addEventListener("click", (e) => {
      e.target.classList.add("active");
      $("#auth-tab-reg").classList.remove("active");
      loginForm.hidden = false;
      regForm.hidden = true;
    });
    $("#auth-tab-reg").addEventListener("click", (e) => {
      e.target.classList.add("active");
      $("#auth-tab-login").classList.remove("active");
      loginForm.hidden = true;
      regForm.hidden = false;
    });

    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const res = await api("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({ email: e.target.email.value, password: e.target.password.value }),
        });
        state.user = res.user;
        state.userState = res.userState;
        await refreshShowcase();
        syncHeaderAuth();
        renderAll();
        closeModal();
        toast(`Welcome back, ${state.user.name}`);
      } catch (err) {
        $("#auth-error").textContent = err.message;
      }
    });

    regForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const res = await api("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({
            name: e.target.name.value,
            title: e.target.title.value,
            email: e.target.email.value,
            password: e.target.password.value,
          }),
        });
        state.user = res.user;
        state.userState = res.userState;
        syncHeaderAuth();
        renderAll();
        closeModal();
        toast(`Account created — welcome, ${state.user.name}`);
      } catch (err) {
        $("#auth-error").textContent = err.message;
      }
    });
  }

  function openUploadModal() {
    if (!state.user) {
      toast("Sign in first to submit a project.");
      openAuthModal();
      return;
    }
    openModal(`
      <span class="eyebrow">Community Showcase</span>
      <h2 class="display-title" style="font-size:2rem;">Submit Your Architectural Project</h2>
      <form id="upload-form" class="form-stack">
        <input type="text" name="title" placeholder="Project title" required />
        <select name="category">
          <option>Civic &amp; Cultural</option>
          <option>Residential</option>
          <option>Sustainable</option>
          <option>Urban Innovation</option>
          <option>Concept Study</option>
        </select>
        <input type="text" name="location" placeholder="Location (e.g. Copenhagen, Denmark)" required />
        <input type="text" name="year" value="2026" placeholder="Year" />
        <input type="text" name="materials" placeholder="Primary materials (e.g. CLT, lime plaster, glass)" />
        <textarea name="concept" rows="4" placeholder="Describe your spatial concept, daylight strategy, and structure..." required></textarea>
        <label style="font-size:0.84rem;color:#464A4D;">Optional photo / drawing (PNG, JPG, WebP):
          <input type="file" name="image" accept="image/png,image/jpeg,image/webp" />
        </label>
        <button type="submit" class="btn btn-dark">Publish to Showcase</button>
      </form>
    `);

    $("#upload-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      let imageDataUrl = "";
      const file = e.target.image.files[0];
      if (file) {
        imageDataUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.readAsDataURL(file);
        });
      }
      try {
        const res = await api("/api/showcase", {
          method: "POST",
          body: JSON.stringify({
            title: e.target.title.value,
            category: e.target.category.value,
            location: e.target.location.value,
            year: e.target.year.value,
            materials: e.target.materials.value,
            concept: e.target.concept.value,
            image_data_url: imageDataUrl,
          }),
        });
        state.showcase = res.projects;
        renderShowcase();
        closeModal();
        toast("Project published to the Community Showcase!");
      } catch (err) {
        toast(err.message);
      }
    });
  }

  function openDashboardModal() {
    if (!state.user) return;
    const u = state.user;
    const s = state.userState;
    openModal(`
      <span class="eyebrow">Personal Studio</span>
      <h2 class="display-title" style="font-size:2rem;color:var(--white);">${escapeHtml(u.name)}</h2>
      <p style="color:var(--sand);margin:0;">${escapeHtml(u.title)} ${u.studio ? `&middot; ${escapeHtml(u.studio)}` : ""}</p>
      <div class="stat-grid">
        <div class="stat-tile"><strong>${s.enrolled.length}</strong><span>Enrolled Modules</span></div>
        <div class="stat-tile"><strong>${s.completed.length}</strong><span>Lessons Done</span></div>
        <div class="stat-tile"><strong>${s.favorites.length}</strong><span>Saved Items</span></div>
        <div class="stat-tile"><strong>${s.quizAttempts.length}</strong><span>Quiz Attempts</span></div>
      </div>
      <h4 style="color:var(--sand);">Earned Badges</h4>
      <div class="chip-row">
        ${s.badges.length ? s.badges.map((b) => `<span class="chip">${escapeHtml(b.title)} — ${escapeHtml(b.desc)}</span>`).join("") : `<span style="color:var(--concrete);font-size:0.86rem;">Complete a lesson, save 3 landmarks, or ace a quiz to earn badges.</span>`}
      </div>
      <h4 style="color:var(--sand);margin-top:1.25rem;">Update Profile</h4>
      <form id="profile-form" class="form-stack">
        <input type="text" name="name" value="${escapeHtml(u.name)}" required />
        <input type="text" name="title" value="${escapeHtml(u.title)}" placeholder="Role / Title" />
        <input type="text" name="studio" value="${escapeHtml(u.studio)}" placeholder="Studio / University" />
        <textarea name="bio" rows="2" placeholder="Short architectural bio">${escapeHtml(u.bio)}</textarea>
        <button type="submit" class="btn btn-primary btn-sm">Save Profile</button>
      </form>
    `, true);

    $("#profile-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const res = await api("/api/auth/profile", {
          method: "PATCH",
          body: JSON.stringify({
            name: e.target.name.value,
            title: e.target.title.value,
            studio: e.target.studio.value,
            bio: e.target.bio.value,
          }),
        });
        state.user = res.user;
        toast("Profile updated.");
        openDashboardModal();
      } catch (err) {
        toast(err.message);
      }
    });
  }

  async function openAdminModal() {
    try {
      const { stats, messages, subscribers } = await api("/api/admin/overview");
      openModal(`
        <span class="eyebrow">Admin CMS &amp; Analytics</span>
        <h2 class="display-title" style="font-size:2rem;color:var(--white);">ARCHITECTURA Control Desk</h2>
        <div class="stat-grid">
          <div class="stat-tile"><strong>${stats.users}</strong><span>Users</span></div>
          <div class="stat-tile"><strong>${stats.showcase}</strong><span>Projects</span></div>
          <div class="stat-tile"><strong>${stats.journal}</strong><span>Essays</span></div>
          <div class="stat-tile"><strong>${stats.subscribers}</strong><span>Subscribers</span></div>
        </div>
        <h4 style="color:var(--sand);">Publish New Journal Essay</h4>
        <form id="admin-journal-form" class="form-stack" style="margin-bottom:1.5rem;">
          <input type="text" name="title" placeholder="Essay headline" required />
          <select name="category"><option>Design Philosophy</option><option>Sustainability</option><option>Innovation</option><option>Urban Futures</option></select>
          <input type="text" name="excerpt" placeholder="Short summary excerpt" required />
          <textarea name="body" rows="3" placeholder="Full article content..." required></textarea>
          <button type="submit" class="btn btn-primary btn-sm">Publish Essay</button>
        </form>
        <h4 style="color:var(--sand);">Recent Contact Messages (${messages.length})</h4>
        <div style="display:grid;gap:0.5rem;font-size:0.84rem;">
          ${messages.length ? messages.map((m) => `<div style="padding:0.7rem;border:1px solid var(--border-dark);"><strong>${escapeHtml(m.name)}</strong> (${escapeHtml(m.email)}) &middot; ${escapeHtml(m.topic)}<p style="margin:0.25rem 0 0;color:var(--concrete);">${escapeHtml(m.message)}</p></div>`).join("") : `<p style="color:var(--concrete);">No messages yet.</p>`}
        </div>
        <p style="font-size:0.8rem;color:var(--concrete);margin-top:1rem;">Newsletter list size: ${subscribers.length} subscribers · Quiz attempts logged: ${stats.quizAttempts}</p>
      `, true);

      $("#admin-journal-form").addEventListener("submit", async (e) => {
        e.preventDefault();
        try {
          const res = await api("/api/admin/journal", {
            method: "POST",
            body: JSON.stringify({
              title: e.target.title.value,
              category: e.target.category.value,
              excerpt: e.target.excerpt.value,
              body: e.target.body.value,
            }),
          });
          state.journal = res.journal;
          renderJournal();
          toast("Essay published to Knowledge Hub!");
          openAdminModal();
        } catch (err) {
          toast(err.message);
        }
      });
    } catch (err) {
      toast(err.message);
    }
  }

  function openSearchModal() {
    openModal(`
      <span class="eyebrow">Global Discovery</span>
      <h2 class="display-title" style="font-size:1.85rem;color:var(--white);">Search Styles, Icons, Lessons &amp; Materials</h2>
      <div class="form-stack" style="margin-top:1rem;">
        <input type="search" id="global-search-input" placeholder="Try: concrete, Fallingwater, parametric, daylight..." autofocus />
      </div>
      <div id="search-results" style="margin-top:1.25rem;display:grid;gap:0.6rem;"></div>
    `, true);

    let timer = null;
    $("#global-search-input").addEventListener("input", (e) => {
      clearTimeout(timer);
      const q = e.target.value.trim();
      if (!q) {
        $("#search-results").innerHTML = "";
        return;
      }
      timer = setTimeout(async () => {
        const res = await api(`/api/search?q=${encodeURIComponent(q)}`);
        $("#search-results").innerHTML = res.results.length
          ? res.results
              .map(
                (r) => `<button type="button" class="module-tab" data-search-kind="${r.kind}" data-search-id="${r.id}" data-search-mod="${r.module_id || ""}">
                  <div class="mod-code">${escapeHtml(r.kind)}</div>
                  <strong style="display:block;font-size:0.95rem;">${escapeHtml(r.title)}</strong>
                  <span style="font-size:0.8rem;color:var(--concrete);">${escapeHtml(r.subtitle || "")}</span>
                </button>`
              )
              .join("")
          : `<p style="color:var(--concrete);">No matches found for "${escapeHtml(q)}".</p>`;
      }, 180);
    });
  }

  async function refreshShowcase() {
    const res = await api("/api/showcase");
    state.showcase = res.projects;
  }

  function renderAll() {
    renderStyles();
    renderAcademy();
    renderMasterpieces();
    renderStudio();
    renderWorld();
    renderDiagrams();
    renderMaterials();
    renderFuture();
    renderShowcase();
    renderJournal();
    renderQuiz();
  }

  // ---- GLOBAL EVENT DELEGATION ----
  document.addEventListener("click", async (e) => {
    const styleBtn = e.target.closest("[data-open-style]");
    if (styleBtn) return openStyleModal(styleBtn.dataset.openStyle);

    const masterBtn = e.target.closest("[data-open-master]");
    if (masterBtn) return openMasterModal(masterBtn.dataset.openMaster);

    const artBtn = e.target.closest("[data-open-article]");
    if (artBtn) return openArticleModal(artBtn.dataset.openArticle);

    const modBtn = e.target.closest("[data-module-id]");
    if (modBtn) {
      state.activeModuleId = modBtn.dataset.moduleId;
      return renderAcademy();
    }

    const matBtn = e.target.closest("[data-mat-id]");
    if (matBtn) {
      state.activeMaterialId = matBtn.dataset.matId;
      return renderMaterials();
    }

    const pin = e.target.closest("[data-region]");
    if (pin) {
      state.activeRegionId = pin.dataset.region;
      return renderWorld();
    }

    const enrollBtn = e.target.closest("#enroll-mod-btn");
    if (enrollBtn) {
      if (!state.user) return openAuthModal();
      try {
        const res = await api("/api/academy/enroll", { method: "POST", body: JSON.stringify({ module_id: enrollBtn.dataset.modId }) });
        state.userState = res.userState;
        renderAcademy();
        toast("Enrolled in module!");
      } catch (err) { toast(err.message); }
      return;
    }

    const lessonBtn = e.target.closest("[data-complete-lesson]");
    if (lessonBtn) {
      if (!state.user) { toast("Sign in to save lesson progress."); return openAuthModal(); }
      try {
        const res = await api("/api/academy/complete", { method: "POST", body: JSON.stringify({ lesson_id: lessonBtn.dataset.completeLesson }) });
        state.userState = res.userState;
        renderAcademy();
        toast(res.completed ? "Lesson completed!" : "Lesson unmarked.");
      } catch (err) { toast(err.message); }
      return;
    }

    const favBtn = e.target.closest("[data-fav-id]");
    if (favBtn) {
      if (!state.user) { toast("Sign in to save items."); return openAuthModal(); }
      try {
        const res = await api("/api/favorites/toggle", {
          method: "POST",
          body: JSON.stringify({ item_type: favBtn.dataset.favType, item_id: favBtn.dataset.favId }),
        });
        state.userState = res.userState;
        renderStyles(); renderMasterpieces(); renderShowcase();
        toast(res.saved ? "Saved to your studio library." : "Removed from saved items.");
      } catch (err) { toast(err.message); }
      return;
    }

    const likeBtn = e.target.closest("[data-like-proj]");
    if (likeBtn) {
      if (!state.user) { toast("Sign in to like community projects."); return openAuthModal(); }
      try {
        const res = await api(`/api/showcase/${likeBtn.dataset.likeProj}/like`, { method: "POST" });
        state.showcase = res.projects;
        renderShowcase();
      } catch (err) { toast(err.message); }
      return;
    }

    const comBtn = e.target.closest("[data-comment-proj]");
    if (comBtn) return openCommentsModal(comBtn.dataset.commentProj);

    const delBtn = e.target.closest("[data-del-proj]");
    if (delBtn) {
      if (!confirm("Delete this project from the showcase?")) return;
      try {
        const res = await api(`/api/showcase/${delBtn.dataset.delProj}`, { method: "DELETE" });
        state.showcase = res.projects;
        renderShowcase();
        toast("Project deleted.");
      } catch (err) { toast(err.message); }
      return;
    }

    const searchPick = e.target.closest("[data-search-kind]");
    if (searchPick) {
      const { searchKind, searchId, searchMod } = searchPick.dataset;
      if (searchKind === "style") openStyleModal(searchId);
      else if (searchKind === "masterpiece") openMasterModal(searchId);
      else if (searchKind === "journal") openArticleModal(searchId);
      else if (searchKind === "material") {
        closeModal();
        state.activeMaterialId = searchId;
        renderMaterials();
        $("#materials").scrollIntoView({ behavior: "smooth" });
      } else if (searchKind === "lesson") {
        closeModal();
        state.activeModuleId = searchMod || "mod-01";
        renderAcademy();
        $("#academy").scrollIntoView({ behavior: "smooth" });
      }
    }
  });

  // Header & Filters
  $("#open-search-btn").addEventListener("click", openSearchModal);
  $("#open-upload-btn").addEventListener("click", openUploadModal);
  $("#dashboard-nav-btn").addEventListener("click", openDashboardModal);
  $("#admin-nav-btn").addEventListener("click", openAdminModal);

  $("#auth-nav-btn").addEventListener("click", async () => {
    if (state.user) {
      await api("/api/auth/logout", { method: "POST" });
      state.user = null;
      state.userState = { enrolled: [], completed: [], favorites: [], quizAttempts: [], badges: [] };
      await refreshShowcase();
      syncHeaderAuth();
      renderAll();
      toast("Signed out.");
    } else {
      openAuthModal();
    }
  });

  $("#style-filter-bar").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-style-filter]");
    if (!btn) return;
    document.querySelectorAll("#style-filter-bar .tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.activeStyleFilter = btn.dataset.styleFilter;
    renderStyles();
  });

  $("#quiz-category-bar").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-quiz-cat]");
    if (!btn) return;
    document.querySelectorAll("#quiz-category-bar .tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.activeQuizCategory = btn.dataset.quizCat;
    renderQuiz();
  });

  // Contact & Newsletter Forms
  $("#contact-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await api("/api/contact", {
        method: "POST",
        body: JSON.stringify({
          name: e.target.name.value,
          email: e.target.email.value,
          topic: e.target.topic.value,
          message: e.target.message.value,
        }),
      });
      $("#contact-status").textContent = res.message;
      e.target.reset();
    } catch (err) {
      $("#contact-status").textContent = err.message;
    }
  });

  $("#newsletter-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await api("/api/newsletter", {
        method: "POST",
        body: JSON.stringify({ name: e.target.name.value, email: e.target.email.value }),
      });
      $("#newsletter-status").textContent = res.message;
      e.target.reset();
    } catch (err) {
      $("#newsletter-status").textContent = err.message;
    }
  });

  // Mobile Menu & Back to Top
  $("#menu-toggle").addEventListener("click", () => {
    const drawer = $("#mobile-drawer");
    const isOpening = drawer.hidden;
    drawer.hidden = !isOpening;
    $("#menu-toggle").setAttribute("aria-expanded", String(isOpening));
  });
  document.querySelectorAll("#mobile-drawer a").forEach((a) => {
    a.addEventListener("click", () => {
      $("#mobile-drawer").hidden = true;
      $("#menu-toggle").setAttribute("aria-expanded", "false");
    });
  });
  $("#back-to-top").addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

  // Subtle Parallax on Hero Background
  const heroBg = $("#hero-bg");
  window.addEventListener("scroll", () => {
    if (window.scrollY < window.innerHeight * 1.2) {
      heroBg.style.transform = `translateY(${window.scrollY * 0.22}px) scale(1.06)`;
    }
  }, { passive: true });

  // Scroll Reveal Observer
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) entry.target.classList.add("visible");
    });
  }, { threshold: 0.12 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // Bootstrap Application from Node.js + SQLite API
  async function init() {
    try {
      const data = await api("/api/bootstrap");
      Object.assign(state, data);
      syncHeaderAuth();
      renderAll();
    } catch (err) {
      toast("Failed to connect to server: " + err.message);
      console.error(err);
    }
  }

  init();
})();
