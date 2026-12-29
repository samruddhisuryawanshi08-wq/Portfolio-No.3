/* ==========================================================================
   DYPCOEI Faculty Portal — Shared JavaScript
   Handles: Mobile navigation toggle, Floating Back to Top smooth scrolling,
            Research table search/filter/sort & citation copy, and Contact form
            client-side validation.
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Mobile Navigation Toggle
     ------------------------------------------------------------------------ */
  function initMobileNav() {
    var toggleBtn = document.getElementById("navToggle");
    var navList = document.getElementById("primaryNavList");
    if (!toggleBtn || !navList) return;

    toggleBtn.addEventListener("click", function () {
      var isOpen = navList.classList.toggle("open");
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    });
  }

  /* ------------------------------------------------------------------------
     2. Floating "Back to Top" Button (all 4 pages)
     ------------------------------------------------------------------------ */
  function initBackToTop() {
    var btn = document.getElementById("backToTop");
    if (!btn) return;

    var toggleVisibility = function () {
      if (window.scrollY > 220) {
        btn.classList.add("visible");
      } else {
        btn.classList.remove("visible");
      }
    };

    window.addEventListener("scroll", toggleVisibility, { passive: true });
    toggleVisibility();

    btn.addEventListener("click", function () {
      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });
    });
  }

  /* ------------------------------------------------------------------------
     3. Toast Notification Helper
     ------------------------------------------------------------------------ */
  var toastTimer = null;
  function showToast(message) {
    var toast = document.getElementById("portalToast");
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add("visible");
    if (toastTimer) window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove("visible");
    }, 2600);
  }

  /* ------------------------------------------------------------------------
     4. Research Publications & Patents — Search, Filter, Sort & Citation
     ------------------------------------------------------------------------ */
  function initResearchPortal() {
    var table = document.getElementById("researchTable");
    var tbody = document.getElementById("researchTableBody");
    var searchInput = document.getElementById("researchSearch");
    var yearSelect = document.getElementById("researchYear");
    var resetBtn = document.getElementById("resetFilters");
    var resultCount = document.getElementById("resultCount");
    var emptyState = document.getElementById("researchEmpty");
    var filterTabs = document.querySelectorAll(".filter-tab[data-filter]");
    var sortButtons = document.querySelectorAll(".sort-btn[data-sort]");

    if (!table || !tbody) return;

    var allRows = Array.prototype.slice.call(tbody.querySelectorAll("tr"));
    var activeCategory = "all";
    var currentSort = { key: "year", dir: "desc" };

    // Populate category counts on filter tabs
    var counts = { all: allRows.length, journal: 0, conference: 0, patent: 0 };
    allRows.forEach(function (row) {
      var cat = row.getAttribute("data-category");
      if (counts[cat] !== undefined) counts[cat] += 1;
    });
    filterTabs.forEach(function (tab) {
      var key = tab.getAttribute("data-filter");
      var badge = tab.querySelector(".filter-count");
      if (badge && counts[key] !== undefined) {
        badge.textContent = String(counts[key]);
      }
    });

    // Populate year dropdown dynamically from row data
    if (yearSelect) {
      var yearsMap = {};
      allRows.forEach(function (row) {
        var yr = row.getAttribute("data-year");
        if (yr) yearsMap[yr] = true;
      });
      var years = Object.keys(yearsMap).sort(function (a, b) {
        return Number(b) - Number(a);
      });
      years.forEach(function (yr) {
        var opt = document.createElement("option");
        opt.value = yr;
        opt.textContent = yr;
        yearSelect.appendChild(opt);
      });
    }

    function applySort() {
      var sorted = allRows.slice().sort(function (a, b) {
        var dir = currentSort.dir === "asc" ? 1 : -1;
        if (currentSort.key === "year") {
          var ya = Number(a.getAttribute("data-year")) || 0;
          var yb = Number(b.getAttribute("data-year")) || 0;
          return (ya - yb) * dir;
        }
        var va = (a.getAttribute("data-" + currentSort.key) || "").toLowerCase();
        var vb = (b.getAttribute("data-" + currentSort.key) || "").toLowerCase();
        if (va < vb) return -1 * dir;
        if (va > vb) return 1 * dir;
        return 0;
      });
      sorted.forEach(function (row) {
        tbody.appendChild(row);
      });

      sortButtons.forEach(function (btn) {
        var ind = btn.querySelector(".sort-indicator");
        var key = btn.getAttribute("data-sort");
        if (!ind) return;
        if (key === currentSort.key) {
          ind.textContent = currentSort.dir === "asc" ? "▲" : "▼";
          btn.setAttribute("aria-label", "Sort by " + key + " (" + currentSort.dir + ")");
        } else {
          ind.textContent = "⇅";
        }
      });
    }

    function applyFilters() {
      var query = searchInput ? searchInput.value.trim().toLowerCase() : "";
      var yearVal = yearSelect ? yearSelect.value : "all";
      var visible = 0;

      allRows.forEach(function (row) {
        var cat = row.getAttribute("data-category") || "";
        var yr = row.getAttribute("data-year") || "";
        var text = (row.textContent || "").toLowerCase();
        var keywords = (row.getAttribute("data-keywords") || "").toLowerCase();

        var matchesCat = activeCategory === "all" || cat === activeCategory;
        var matchesYear = yearVal === "all" || yr === yearVal;
        var matchesQuery = !query || text.indexOf(query) !== -1 || keywords.indexOf(query) !== -1;

        if (matchesCat && matchesYear && matchesQuery) {
          row.style.display = "";
          visible += 1;
        } else {
          row.style.display = "none";
        }
      });

      if (resultCount) {
        var label = activeCategory === "all" ? "entries" : activeCategory === "journal" ? "journal articles" : activeCategory === "conference" ? "conference papers" : "patents";
        resultCount.textContent = "Showing " + visible + " of " + allRows.length + " " + (activeCategory === "all" ? label : "(" + label + " filter)");
      }
      if (emptyState) {
        emptyState.hidden = visible > 0;
      }
      if (table) {
        table.style.display = visible > 0 ? "" : "none";
      }
    }

    filterTabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        activeCategory = tab.getAttribute("data-filter") || "all";
        filterTabs.forEach(function (t) {
          var isActive = t === tab;
          t.classList.toggle("active", isActive);
          t.setAttribute("aria-pressed", String(isActive));
        });
        applyFilters();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", applyFilters);
    }
    if (yearSelect) {
      yearSelect.addEventListener("change", applyFilters);
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        if (searchInput) searchInput.value = "";
        if (yearSelect) yearSelect.value = "all";
        activeCategory = "all";
        filterTabs.forEach(function (t) {
          var isAll = t.getAttribute("data-filter") === "all";
          t.classList.toggle("active", isAll);
          t.setAttribute("aria-pressed", String(isAll));
        });
        applyFilters();
      });
    }

    sortButtons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        var key = btn.getAttribute("data-sort");
        if (!key) return;
        if (currentSort.key === key) {
          currentSort.dir = currentSort.dir === "asc" ? "desc" : "asc";
        } else {
          currentSort.key = key;
          currentSort.dir = key === "year" ? "desc" : "asc";
        }
        applySort();
        applyFilters();
      });
    });

    // Copy citation buttons
    tbody.addEventListener("click", function (event) {
      var btn = event.target.closest(".copy-cite-btn");
      if (!btn) return;
      var citation = btn.getAttribute("data-citation");
      if (!citation) return;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(citation).then(
          function () {
            showToast("Citation copied to clipboard.");
          },
          function () {
            fallbackCopy(citation);
          }
        );
      } else {
        fallbackCopy(citation);
      }
    });

    function fallbackCopy(text) {
      var temp = document.createElement("textarea");
      temp.value = text;
      temp.setAttribute("readonly", "");
      temp.style.position = "absolute";
      temp.style.left = "-9999px";
      document.body.appendChild(temp);
      temp.select();
      try {
        document.execCommand("copy");
        showToast("Citation copied to clipboard.");
      } catch (e) {
        showToast("Unable to copy automatically. Please copy manually.");
      }
      document.body.removeChild(temp);
    }

    applySort();
    applyFilters();
  }

  /* ------------------------------------------------------------------------
     5. Contact Inquiry Form Validation & Submission Confirmation
     ------------------------------------------------------------------------ */
  function initContactForm() {
    var form = document.getElementById("inquiryForm");
    if (!form) return;

    var alertBox = document.getElementById("formSuccessAlert");
    var emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function setFieldError(id, hasError) {
      var field = document.getElementById(id);
      if (!field) return;
      var group = field.closest(".form-group");
      if (!group) return;
      group.classList.toggle("has-error", hasError);
      field.setAttribute("aria-invalid", String(hasError));
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (alertBox) alertBox.classList.remove("show");

      var nameEl = document.getElementById("senderName");
      var emailEl = document.getElementById("senderEmail");
      var subjectEl = document.getElementById("inquirySubject");
      var messageEl = document.getElementById("inquiryMessage");

      var nameValid = nameEl && nameEl.value.trim().length >= 2;
      var emailValid = emailEl && emailPattern.test(emailEl.value.trim());
      var subjectValid = subjectEl && subjectEl.value.trim().length > 0;
      var messageValid = messageEl && messageEl.value.trim().length >= 15;

      setFieldError("senderName", !nameValid);
      setFieldError("senderEmail", !emailValid);
      setFieldError("inquirySubject", !subjectValid);
      setFieldError("inquiryMessage", !messageValid);

      if (!(nameValid && emailValid && subjectValid && messageValid)) {
        return;
      }

      if (alertBox) {
        alertBox.textContent =
          "Thank you, " +
          nameEl.value.trim() +
          ". Your academic inquiry regarding \"" +
          subjectEl.options[subjectEl.selectedIndex].text +
          "\" has been recorded for demonstration purposes. For official correspondence, please email dean.academics@dypcoei.edu.in.";
        alertBox.classList.add("show");
        alertBox.focus();
      }
      form.reset();
      showToast("Inquiry validated and recorded.");
    });

    ["senderName", "senderEmail", "inquirySubject", "inquiryMessage"].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      el.addEventListener("input", function () {
        setFieldError(id, false);
      });
      el.addEventListener("change", function () {
        setFieldError(id, false);
      });
    });
  }

  /* ------------------------------------------------------------------------
     Initialize All Modules on DOM Ready
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", function () {
    initMobileNav();
    initBackToTop();
    initResearchPortal();
    initContactForm();
  });
})();
