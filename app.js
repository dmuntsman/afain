// ===== STATE MANAGEMENT =====
const hiddenContentIds = new Set();
const hiddenWatchingIds = new Set();
let isAdminMode = false;
let isAdminAuthenticated = false;
const ADMIN_PASSWORD = 'afain2026';

let contentItems = [];
let watchingStories = [];
let developingItems = null;
let currentEditionDate = '';
let currentEditionLabel = '';
let editionsIndex = null;

// ===== EDITION LOADING =====
async function loadEdition(date) {
  try {
    const res = await fetch(`./editions/${date}.json`);
    if (!res.ok) throw new Error('Edition not found');
    const edition = await res.json();

    contentItems = edition.contentItems || [];
    watchingStories = edition.watchingStories || [];
    developingItems = edition.developingItems || null;
    currentEditionDate = edition.date;
    currentEditionLabel = edition.dateLabel;

    // Reset hidden state for new edition
    hiddenContentIds.clear();
    hiddenWatchingIds.clear();

    // Update the date heading
    const dateHeading = document.querySelector('.section__title');
    if (dateHeading && !document.querySelector('.archive-page')) {
      dateHeading.textContent = currentEditionLabel + '.';
    }

    renderCards();
    renderWatching();
    renderDeveloping();

    return true;
  } catch (err) {
    console.error('Failed to load edition:', err);
    return false;
  }
}

async function loadEditionsIndex() {
  try {
    const res = await fetch('./editions/index.json');
    if (!res.ok) throw new Error('Index not found');
    editionsIndex = await res.json();
    return editionsIndex;
  } catch (err) {
    console.error('Failed to load editions index:', err);
    return null;
  }
}

// ===== RENDER CONTENT CARDS =====
function renderCards(filter = "all") {
  const grid = document.getElementById("cardGrid");
  if (!grid) return;

  let filtered = filter === "all" ? contentItems : contentItems.filter(item => item.type === filter);
  if (!isAdminMode) {
    filtered = filtered.filter((_, i) => !hiddenContentIds.has(contentItems.indexOf(filtered[0]) !== -1 ? contentItems.indexOf(filtered[_] || filtered[0]) : i));
    // Simpler: re-filter from contentItems
    filtered = (filter === "all" ? contentItems : contentItems.filter(item => item.type === filter))
      .filter((item) => !hiddenContentIds.has(contentItems.indexOf(item)));
  }

  grid.innerHTML = filtered.map((item) => {
    const realIndex = contentItems.indexOf(item);
    const isHidden = hiddenContentIds.has(realIndex);
    return `
    <article class="card ${isHidden ? 'card--hidden-item' : ''}" ${item.url && !isAdminMode ? `onclick="window.open('${item.url}', '_blank')" style="cursor:pointer;"` : ""}>
      <div class="card__header">
        <div class="card__source">
          <span class="card__source-icon">${item.sourceEmoji}</span>
          <span class="card__source-name">${item.source}</span>
        </div>
        <span class="card__badge card__badge--${item.badge}">${item.badgeLabel}</span>
      </div>
      <h3 class="card__title">${item.title}</h3>
      <p class="card__desc">${item.desc}</p>
      <div class="card__meta">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        <span>${item.time}</span>
      </div>
    </article>
  `}).join("");
}

// ===== RENDER WATCHING STORIES =====
function renderWatching() {
  const container = document.getElementById("watchingGrid");
  if (!container) return;

  let stories = watchingStories;
  if (!isAdminMode) {
    stories = stories.filter((_, i) => !hiddenWatchingIds.has(i));
  }

  container.innerHTML = stories.map((story) => {
    const realIndex = watchingStories.indexOf(story);
    const isHidden = hiddenWatchingIds.has(realIndex);
    return `
    <div class="watching-card ${isHidden ? 'card--hidden-item' : ''}">
      <span class="watching-card__emoji">${story.emoji}</span>
      <div class="watching-card__content">
        <h3 class="watching-card__title">${story.title}</h3>
        <p class="watching-card__desc">${story.desc}</p>
        <div class="watching-card__sources">
          ${story.sources.map(s => `<span class="watching-card__source">${s}</span>`).join("")}
        </div>
      </div>
    </div>
  `}).join("");
}

// ===== RENDER "WHAT'S DEVELOPING" (10 AM UPDATE) =====
function renderDeveloping() {
  const container = document.getElementById("developingSection");
  if (!container) return;

  if (!developingItems || developingItems.length === 0) {
    container.style.display = 'none';
    return;
  }

  container.style.display = '';
  const grid = container.querySelector('.developing-grid');
  if (!grid) return;

  grid.innerHTML = developingItems.map(item => `
    <article class="card" ${item.url ? `onclick="window.open('${item.url}', '_blank')" style="cursor:pointer;"` : ""}>
      <div class="card__header">
        <div class="card__source">
          <span class="card__source-icon">${item.sourceEmoji}</span>
          <span class="card__source-name">${item.source}</span>
        </div>
        <span class="card__badge card__badge--developing">Developing</span>
      </div>
      <h3 class="card__title">${item.title}</h3>
      <p class="card__desc">${item.desc}</p>
      <div class="card__meta">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        <span>${item.time}</span>
      </div>
    </article>
  `).join("");
}

// ===== TAB FILTERING =====
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => {
      t.classList.remove("tab--active");
      t.setAttribute("aria-selected", "false");
    });
    tab.classList.add("tab--active");
    tab.setAttribute("aria-selected", "true");
    renderCards(tab.dataset.filter);
  });
});

// ===== DARK MODE TOGGLE =====
(function() {
  const toggle = document.querySelector("[data-theme-toggle]");
  if (!toggle) return;
  const root = document.documentElement;
  let theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  root.setAttribute("data-theme", theme);
  updateToggleIcon(theme);

  toggle.addEventListener("click", () => {
    theme = theme === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", theme);
    updateToggleIcon(theme);
    toggle.setAttribute("aria-label", "Switch to " + (theme === "dark" ? "light" : "dark") + " mode");
  });

  function updateToggleIcon(mode) {
    toggle.innerHTML = mode === "dark"
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
  }
})();

// ===== HEADER SCROLL EFFECT =====
(function() {
  const header = document.getElementById("header");
  if (!header) return;
  window.addEventListener("scroll", () => {
    if (window.scrollY > 40) {
      header.classList.add("header--scrolled");
    } else {
      header.classList.remove("header--scrolled");
    }
  }, { passive: true });
})();

// ===== SCROLL ANIMATIONS =====
(function() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
      }
    });
  }, {
    threshold: 0.1,
    rootMargin: "0px 0px -40px 0px"
  });

  document.querySelectorAll(".fade-up").forEach(el => observer.observe(el));
})();

// ===== SIGNUP HANDLER (visual only) =====
function handleSignup(e) {
  e.preventDefault();
  const input = e.target.querySelector("input");
  const btn = e.target.querySelector("button");
  const originalText = btn.textContent;

  btn.textContent = "You're in! \u{1F389}";
  btn.style.background = "var(--color-success)";
  input.value = "";

  setTimeout(() => {
    btn.textContent = originalText;
    btn.style.background = "";
  }, 2500);
}

// ===== ADMIN PANEL =====
function createAdminPanel() {
  const existing = document.getElementById('adminPanel');
  if (existing) existing.remove();

  const panel = document.createElement('div');
  panel.id = 'adminPanel';
  panel.className = 'admin-panel';

  if (!isAdminAuthenticated) {
    panel.innerHTML = `
      <div class="admin-overlay">
        <div class="admin-login">
          <div class="admin-login__header">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
              <rect x="2" y="2" width="28" height="28" rx="6" stroke="currentColor" stroke-width="2.5"/>
              <path d="M10 22L16 8L22 22" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M12 18H20" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
              <circle cx="24" cy="8" r="3" fill="currentColor" opacity="0.6"/>
            </svg>
            <h2>AFAIN Admin</h2>
          </div>
          <p class="admin-login__subtitle">Enter the password to manage content.</p>
          <form class="admin-login__form" onsubmit="handleAdminLogin(event)">
            <input type="password" id="adminPassword" class="admin-login__input" placeholder="Password" autofocus>
            <button type="submit" class="admin-login__btn">Enter</button>
          </form>
          <button class="admin-login__back" onclick="exitAdmin()">Back to site</button>
        </div>
      </div>
    `;
  } else {
    const visibleContent = contentItems.filter((_, i) => !hiddenContentIds.has(i)).length;
    const hiddenContent = hiddenContentIds.size;

    panel.innerHTML = `
      <div class="admin-header">
        <div class="admin-header__left">
          <svg class="admin-header__icon" width="24" height="24" viewBox="0 0 32 32" fill="none">
            <rect x="2" y="2" width="28" height="28" rx="6" stroke="currentColor" stroke-width="2.5"/>
            <path d="M10 22L16 8L22 22" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M12 18H20" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>
            <circle cx="24" cy="8" r="3" fill="currentColor" opacity="0.6"/>
          </svg>
          <div>
            <h1 class="admin-header__title">Content Manager</h1>
            <p class="admin-header__subtitle">${currentEditionLabel} — ${visibleContent} live items, ${hiddenContent} hidden</p>
          </div>
        </div>
        <button class="admin-header__exit" onclick="exitAdmin()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>
          Back to site
        </button>
      </div>

      <div class="admin-stats">
        <div class="admin-stat">
          <span class="admin-stat__number">${contentItems.length}</span>
          <span class="admin-stat__label">Total Items</span>
        </div>
        <div class="admin-stat">
          <span class="admin-stat__number admin-stat__number--live">${visibleContent}</span>
          <span class="admin-stat__label">Live</span>
        </div>
        <div class="admin-stat">
          <span class="admin-stat__number admin-stat__number--hidden">${hiddenContent}</span>
          <span class="admin-stat__label">Hidden</span>
        </div>
        <div class="admin-stat">
          <span class="admin-stat__number">${watchingStories.length}</span>
          <span class="admin-stat__label">Stories</span>
        </div>
      </div>

      <div class="admin-section">
        <h2 class="admin-section__title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>
          Content Items
        </h2>
        <div class="admin-items">
          ${contentItems.map((item, i) => {
            const isHidden = hiddenContentIds.has(i);
            return `
            <div class="admin-item ${isHidden ? 'admin-item--hidden' : ''}">
              <div class="admin-item__info">
                <span class="admin-item__type">${item.type}</span>
                <span class="admin-item__source">${item.sourceEmoji} ${item.source}</span>
                <h3 class="admin-item__title">${item.title}</h3>
              </div>
              <div class="admin-item__actions">
                <span class="admin-item__status ${isHidden ? 'admin-item__status--hidden' : 'admin-item__status--live'}">
                  ${isHidden ? 'Hidden' : 'Live'}
                </span>
                <button class="admin-item__btn ${isHidden ? 'admin-item__btn--restore' : 'admin-item__btn--hide'}" onclick="toggleContent(${i})">
                  ${isHidden ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> Restore` : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg> Hide`}
                </button>
              </div>
            </div>
          `}).join('')}
        </div>
      </div>

      <div class="admin-section">
        <h2 class="admin-section__title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
          Stories We're Watching
        </h2>
        <div class="admin-items">
          ${watchingStories.map((story, i) => {
            const isHidden = hiddenWatchingIds.has(i);
            return `
            <div class="admin-item ${isHidden ? 'admin-item--hidden' : ''}">
              <div class="admin-item__info">
                <span class="admin-item__type">story</span>
                <span class="admin-item__source">${story.emoji} ${story.sources.join(', ')}</span>
                <h3 class="admin-item__title">${story.title}</h3>
              </div>
              <div class="admin-item__actions">
                <span class="admin-item__status ${isHidden ? 'admin-item__status--hidden' : 'admin-item__status--live'}">
                  ${isHidden ? 'Hidden' : 'Live'}
                </span>
                <button class="admin-item__btn ${isHidden ? 'admin-item__btn--restore' : 'admin-item__btn--hide'}" onclick="toggleWatching(${i})">
                  ${isHidden ? `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg> Restore` : `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg> Hide`}
                </button>
              </div>
            </div>
          `}).join('')}
        </div>
      </div>

      <div class="admin-footer">
        <p>Changes are applied immediately. Content will reappear on next page load unless hidden again.</p>
      </div>
    `;
  }

  document.body.appendChild(panel);
}

function handleAdminLogin(e) {
  e.preventDefault();
  const input = document.getElementById('adminPassword');
  if (input.value === ADMIN_PASSWORD) {
    isAdminAuthenticated = true;
    enterAdmin();
  } else {
    input.style.borderColor = 'var(--color-error)';
    input.value = '';
    input.placeholder = 'Wrong password';
    setTimeout(() => {
      input.style.borderColor = '';
      input.placeholder = 'Password';
    }, 1500);
  }
}

function enterAdmin() {
  isAdminMode = true;
  document.body.classList.add('admin-active');
  createAdminPanel();
}

function exitAdmin() {
  isAdminMode = false;
  document.body.classList.remove('admin-active');
  const panel = document.getElementById('adminPanel');
  if (panel) panel.remove();
  window.location.hash = '';
  renderCards();
  renderWatching();
  document.querySelectorAll('.tab').forEach((t, i) => {
    t.classList.toggle('tab--active', i === 0);
    t.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
  });
}

function toggleContent(index) {
  if (hiddenContentIds.has(index)) {
    hiddenContentIds.delete(index);
  } else {
    hiddenContentIds.add(index);
  }
  createAdminPanel();
}

function toggleWatching(index) {
  if (hiddenWatchingIds.has(index)) {
    hiddenWatchingIds.delete(index);
  } else {
    hiddenWatchingIds.add(index);
  }
  createAdminPanel();
}

// ===== HASH ROUTING =====
function handleHashChange() {
  if (window.location.hash === '#admin') {
    if (isAdminAuthenticated) {
      enterAdmin();
    } else {
      isAdminMode = false;
      document.body.classList.add('admin-active');
      createAdminPanel();
    }
  } else {
    const panel = document.getElementById('adminPanel');
    if (panel) {
      isAdminMode = false;
      document.body.classList.remove('admin-active');
      panel.remove();
      renderCards();
      renderWatching();
    }
  }
}

window.addEventListener('hashchange', handleHashChange);

// ===== INITIALIZATION =====
(async function init() {
  // Load the editions index
  const index = await loadEditionsIndex();

  if (index && index.currentEdition) {
    await loadEdition(index.currentEdition);
  }

  // Check hash on load
  if (window.location.hash === '#admin') {
    document.body.classList.add('admin-active');
    requestAnimationFrame(() => {
      handleHashChange();
    });
  }
})();
