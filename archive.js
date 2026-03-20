// ===== ARCHIVE PAGE =====
let editionsIndex = null;
let editionsCache = {};
let currentDetailEdition = null;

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
    header.classList.toggle("header--scrolled", window.scrollY > 40);
  }, { passive: true });
})();

// ===== SCROLL ANIMATIONS =====
(function() {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add("visible");
    });
  }, { threshold: 0.1, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".fade-up").forEach(el => observer.observe(el));
})();

// ===== LOAD EDITIONS INDEX =====
async function loadIndex() {
  try {
    const res = await fetch('./editions/index.json');
    editionsIndex = await res.json();
    renderEditionsList(editionsIndex.editions);
  } catch (err) {
    document.getElementById('archiveList').innerHTML = `
      <div class="archive-empty">No editions found yet. Check back soon.</div>
    `;
  }
}

// ===== RENDER EDITIONS LIST =====
function renderEditionsList(editions) {
  const list = document.getElementById('archiveList');

  if (!editions || editions.length === 0) {
    list.innerHTML = `<div class="archive-empty">No editions found yet. Check back soon.</div>`;
    return;
  }

  // Sort editions newest first
  const sorted = [...editions].sort((a, b) => b.date.localeCompare(a.date));

  list.innerHTML = sorted.map(ed => {
    const isCurrent = ed.date === editionsIndex.currentEdition;
    return `
    <button class="archive-edition" onclick="openEdition('${ed.date}')">
      <div class="archive-edition__left">
        <span class="archive-edition__date">${ed.dateLabel}</span>
        ${isCurrent ? '<span class="archive-edition__current">Current</span>' : ''}
      </div>
      <div class="archive-edition__right">
        <span class="archive-edition__count">${ed.itemCount} items</span>
        <div class="archive-edition__highlights">
          ${(ed.highlights || []).slice(0, 3).map(h => `<span class="archive-edition__tag">${h}</span>`).join('')}
        </div>
      </div>
      <svg class="archive-edition__arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><polyline points="9 18 15 12 9 6"/></svg>
    </button>
  `}).join('');
}

// ===== OPEN EDITION DETAIL =====
async function openEdition(date) {
  const list = document.getElementById('archiveList');
  const detail = document.getElementById('archiveDetail');
  const searchBox = document.querySelector('.archive-search');

  // Load edition data
  let edition;
  if (editionsCache[date]) {
    edition = editionsCache[date];
  } else {
    try {
      const res = await fetch(`./editions/${date}.json`);
      edition = await res.json();
      editionsCache[date] = edition;
    } catch (err) {
      alert('Could not load this edition.');
      return;
    }
  }

  currentDetailEdition = edition;

  // Hide list, show detail
  list.style.display = 'none';
  if (searchBox) searchBox.style.display = 'none';
  detail.style.display = '';

  // Populate header
  document.getElementById('archiveDetailDate').textContent = edition.dateLabel;

  // Stats
  const types = {};
  edition.contentItems.forEach(item => {
    types[item.type] = (types[item.type] || 0) + 1;
  });
  document.getElementById('archiveDetailStats').innerHTML = Object.entries(types)
    .map(([type, count]) => `<span class="archive-detail__stat">${count} ${type}${count > 1 ? (type === 'news' ? '' : 's') : ''}</span>`)
    .join('');

  // Render cards
  renderArchiveCards(edition.contentItems, 'all');

  // Setup tabs
  const tabs = document.getElementById('archiveDetailTabs');
  tabs.querySelectorAll('.tab').forEach(tab => {
    tab.classList.toggle('tab--active', tab.dataset.filter === 'all');
    tab.setAttribute('aria-selected', tab.dataset.filter === 'all' ? 'true' : 'false');
  });

  // Watching stories
  const watchingSection = document.getElementById('archiveDetailWatching');
  if (edition.watchingStories && edition.watchingStories.length > 0) {
    watchingSection.style.display = '';
    document.getElementById('archiveDetailWatchingGrid').innerHTML = edition.watchingStories.map(story => `
      <div class="watching-card">
        <span class="watching-card__emoji">${story.emoji}</span>
        <div class="watching-card__content">
          <h3 class="watching-card__title">${story.title}</h3>
          <p class="watching-card__desc">${story.desc}</p>
          <div class="watching-card__sources">
            ${story.sources.map(s => `<span class="watching-card__source">${s}</span>`).join("")}
          </div>
        </div>
      </div>
    `).join('');
  } else {
    watchingSection.style.display = 'none';
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderArchiveCards(items, filter) {
  const grid = document.getElementById('archiveDetailGrid');
  const filtered = filter === 'all' ? items : items.filter(item => item.type === filter);

  grid.innerHTML = filtered.map(item => `
    <article class="card" ${item.url ? `onclick="window.open('${item.url}', '_blank')" style="cursor:pointer;"` : ""}>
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
  `).join('');
}

// ===== BACK BUTTON =====
document.getElementById('archiveBack').addEventListener('click', () => {
  document.getElementById('archiveList').style.display = '';
  document.getElementById('archiveDetail').style.display = 'none';
  const searchBox = document.querySelector('.archive-search');
  if (searchBox) searchBox.style.display = '';
  currentDetailEdition = null;
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

// ===== TAB FILTERING IN DETAIL VIEW =====
document.getElementById('archiveDetailTabs').addEventListener('click', (e) => {
  const tab = e.target.closest('.tab');
  if (!tab || !currentDetailEdition) return;

  document.querySelectorAll('#archiveDetailTabs .tab').forEach(t => {
    t.classList.remove('tab--active');
    t.setAttribute('aria-selected', 'false');
  });
  tab.classList.add('tab--active');
  tab.setAttribute('aria-selected', 'true');

  renderArchiveCards(currentDetailEdition.contentItems, tab.dataset.filter);
});

// ===== SEARCH =====
document.getElementById('archiveSearch').addEventListener('input', (e) => {
  const query = e.target.value.toLowerCase().trim();

  if (!query) {
    renderEditionsList(editionsIndex.editions);
    return;
  }

  // Search across all cached editions + index highlights
  const matches = editionsIndex.editions.filter(ed => {
    // Search in date label
    if (ed.dateLabel.toLowerCase().includes(query)) return true;
    // Search in highlights
    if (ed.highlights && ed.highlights.some(h => h.toLowerCase().includes(query))) return true;
    // If we have this edition cached, search item titles
    if (editionsCache[ed.date]) {
      const cached = editionsCache[ed.date];
      return cached.contentItems.some(item =>
        item.title.toLowerCase().includes(query) ||
        item.source.toLowerCase().includes(query) ||
        item.desc.toLowerCase().includes(query) ||
        item.type.toLowerCase().includes(query)
      );
    }
    return false;
  });

  renderEditionsList(matches);
});

// ===== PRELOAD ALL EDITIONS FOR SEARCH =====
async function preloadEditions() {
  if (!editionsIndex) return;
  for (const ed of editionsIndex.editions) {
    if (!editionsCache[ed.date]) {
      try {
        const res = await fetch(`./editions/${ed.date}.json`);
        editionsCache[ed.date] = await res.json();
      } catch (err) {
        // Ignore
      }
    }
  }
}

// ===== INIT =====
(async function() {
  await loadIndex();
  await preloadEditions();
})();
