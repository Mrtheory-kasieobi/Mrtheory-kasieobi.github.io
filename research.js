class ResearchPage {
  constructor() {
    this.publications = [];
    this.notes = [];
    this.init();
  }

  init() {
    this.initSiteFooter();
    this.initNavHighlights();
    this.initPublicationFilter();
    this.initNotesSearch();
    this.initNotesFilter();
    this.initSmoothScrolling();
  }

  initSiteFooter() {
    document.querySelectorAll("[data-site-version]").forEach(el => {
      el.textContent = "v" + SITE_VERSION;
      el.setAttribute("title", "Site version " + SITE_VERSION);
      el.setAttribute("aria-label", "Site version " + SITE_VERSION);
    });
  }

  initNavHighlights() {
    const currentPath = window.location.pathname.split("/").pop() || "index.html";
    const navLinks = document.querySelectorAll("nav a");

    navLinks.forEach(link => {
      const href = link.getAttribute("href");
      if (href === currentPath || (href === "index.html" && currentPath === "")) {
        link.classList.add("active");
        link.setAttribute("aria-current", "page");
      } else {
        link.classList.remove("active");
        link.removeAttribute("aria-current");
      }
    });
  }

  initPublicationFilter() {
    const filterToggle = document.getElementById("pub-filter-toggle");
    const filters = document.getElementById("pub-filters");
    const filterButtons = document.querySelectorAll(".pub-filter-btn");
    const publications = document.querySelectorAll(".publication-card");
    const countEl = document.getElementById("pub-count");

    if (!filters) return;

    filterToggle?.addEventListener("click", () => {
      const isExpanded = filterToggle.getAttribute("aria-expanded") === "true";
      filterToggle.setAttribute("aria-expanded", !isExpanded);
      filters.hidden = isExpanded;
      const label = filterToggle.querySelector("span");
      if (label) {
        label.textContent = isExpanded ? "Filter Publications" : "Close Filter";
      }
    });

    filterButtons.forEach(btn => {
      btn.addEventListener("click", () => {
        const filter = btn.dataset.filter;
        
        filterButtons.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");

        publications.forEach(pub => {
          const category = pub.dataset.category;
          if (filter === "all" || category === filter) {
            pub.style.display = "block";
            pub.setAttribute("aria-hidden", "false");
          } else {
            pub.style.display = "none";
            pub.setAttribute("aria-hidden", "true");
          }
        });

        this.updatePublicationCount();
      });
    });

    this.updatePublicationCount();
  }

  updatePublicationCount() {
    const countEl = document.getElementById("pub-count");
    const visiblePubs = document.querySelectorAll(".publication-card:not([style*='display: none'])").length;
    if (countEl) {
      countEl.querySelector(".count-value").textContent = visiblePubs;
    }
  }

  initNotesSearch() {
    const searchInput = document.getElementById("notes-search");
    const notesGrid = document.getElementById("notes-grid");
    
    if (!searchInput || !notesGrid) return;

    searchInput.addEventListener("input", (e) => {
      const query = e.target.value.toLowerCase().trim();
      const notes = notesGrid.querySelectorAll(".note-card");

      notes.forEach(note => {
        const title = note.querySelector(".note-title")?.textContent.toLowerCase() || "";
        const summary = note.querySelector(".note-summary")?.textContent.toLowerCase() || "";
        const tags = note.querySelector(".note-tags")?.textContent.toLowerCase() || "";
        const date = note.querySelector(".note-date")?.textContent.toLowerCase() || "";

        const matches = query === "" || 
          title.includes(query) || 
          summary.includes(query) || 
          tags.includes(query) ||
          date.includes(query);

        note.style.display = matches ? "block" : "none";
        note.setAttribute("aria-hidden", !matches);
      });

      this.updateNotesCount();
    });
  }

  initNotesFilter() {
    const categorySelect = document.getElementById("notes-category-filter");
    const notesGrid = document.getElementById("notes-grid");
    
    if (!categorySelect || !notesGrid) return;

    categorySelect.addEventListener("change", (e) => {
      const category = e.target.value;
      const notes = notesGrid.querySelectorAll(".note-card");

      notes.forEach(note => {
        const noteCategory = note.dataset.category;
        const tags = note.dataset.tags || "";

        const matches = category === "all" || 
          noteCategory === category || 
          tags.includes(category);

        note.style.display = matches ? "block" : "none";
        note.setAttribute("aria-hidden", !matches);
      });

      this.updateNotesCount();
    });
  }

  updateNotesCount() {
    const countEl = document.getElementById("notes-count");
    const visibleNotes = document.querySelectorAll(".note-card:not([style*='display: none'])").length;
    if (countEl) {
      countEl.querySelector(".count-value").textContent = visibleNotes;
    }
  }

  initSmoothScrolling() {
    const navLinks = document.querySelectorAll("nav a[href^='#']");
    
    navLinks.forEach(link => {
      link.addEventListener('click', (e) => {
        const targetId = link.getAttribute('href').slice(1);
        const targetElement = document.getElementById(targetId);
        
        if (targetElement) {
          e.preventDefault();
          targetElement.scrollIntoView({
            behavior: 'smooth',
            block: 'start'
          });

          history.pushState({}, '', window.location.protocol + '//' + window.location.host + window.location.pathname + '#' + targetId);
        }
      });
    });
  }
}

document.addEventListener("DOMContentLoaded", function() {
  if (document.body.classList.contains("research-page")) {
    new ResearchPage();
  }
});