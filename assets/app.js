/* TRAE Friends 项目图鉴 — 筛选、搜索与卡片渲染 */
(function () {
  "use strict";

  var DATA = window.TF_DATA;
  if (!DATA) return;

  var catMap = {};
  DATA.categories.forEach(function (c) { catMap[c.id] = c; });

  var state = { cat: "all", q: "", awardOnly: false };
  var els = {
    chips: document.getElementById("catChips"),
    search: document.getElementById("searchInput"),
    clearSearch: document.getElementById("clearSearch"),
    awardOnly: document.getElementById("awardOnly"),
    grid: document.getElementById("cardGrid"),
    count: document.getElementById("resultCount"),
    empty: document.getElementById("emptyState"),
    reset: document.getElementById("resetFilters"),
    copy: document.getElementById("copyLink"),
    toast: document.getElementById("toast"),
    total: document.getElementById("statTotal"),
    cityCount: document.getElementById("statCities")
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isFeatured(p) {
    return p.t !== "plain" || /决赛|冠军|亚军|季军|奖/.test(p.a || "");
  }

  DATA.projects.forEach(function (p) {
    var catNames = p.c.map(function (id) { return catMap[id] ? catMap[id].name : id; }).join(" ");
    p._hay = [p.n, p.e, p.city, p.a, p.by, p.d, p.h, catNames].join(" ").toLowerCase();
    p._featured = isFeatured(p);
  });

  function matches(p) {
    if (state.cat !== "all" && p.c.indexOf(state.cat) === -1) return false;
    if (state.awardOnly && !p._featured) return false;
    if (state.q) {
      var terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
      for (var i = 0; i < terms.length; i++) {
        if (p._hay.indexOf(terms[i]) === -1) return false;
      }
    }
    return true;
  }

  function badgeClass(t) {
    if (t === "gold") return "award award-gold";
    if (t === "accent") return "award award-accent";
    if (t === "teal") return "award award-teal";
    return "award award-plain";
  }

  function sourceLinks(ids) {
    if (!ids || !ids.length) return "";
    return ids.map(function (id) {
      return '<a href="#cite-' + id + '" title="查看来源 ' + id + '">[' + id + ']</a>';
    }).join("");
  }

  function cardHTML(p) {
    var primary = catMap[p.c[0]] || { name: p.c[0], char: "项" };
    var catName = primary.name;
    var metaParts = [p.e];
    if (p.city && p.city !== "—" && p.e.indexOf(p.city) === -1) metaParts.push(p.city);
    var meta = metaParts.join(" · ");
    var by = p.by && p.by !== "—" ? '<span class="by">创作者：' + esc(p.by) + "</span>" : '<span class="by">创作者未披露</span>';
    var take = p.h ? '<p class="take">' + esc(p.h) + "</p>" : "";
    var flag = p.b ? '<span class="mini-flag" title="官方活动回顾仅披露作品名，未附更多细节">仅作品名</span>' : "";
    return (
      '<article class="card" style="--cat: var(--c-' + esc(p.c[0]) + ')" data-cats="' + esc(p.c.join(",")) + '">' +
        '<div class="card-top">' +
          '<span class="cat-pill"><i class="cat-mark" aria-hidden="true">' + esc(primary.char) + "</i>" + esc(catName) + "</span>" +
          '<span class="' + badgeClass(p.t) + '">' + esc(p.a) + "</span>" +
        "</div>" +
        '<h3 class="card-title">' + esc(p.n) + "</h3>" +
        '<p class="card-meta">' + esc(meta) + flag + "</p>" +
        '<p class="card-desc">' + esc(p.d) + "</p>" +
        take +
        '<div class="card-foot">' +
          by +
          '<span class="srcs" aria-label="来源">' + sourceLinks(p.s) + "</span>" +
        "</div>" +
      "</article>"
    );
  }

  function renderChips() {
    var counts = { all: DATA.projects.length };
    DATA.categories.forEach(function (c) { counts[c.id] = 0; });
    DATA.projects.forEach(function (p) {
      p.c.forEach(function (id) { if (counts[id] != null) counts[id] += 1; });
    });

    var html = '<button class="chip' + (state.cat === "all" ? " is-active" : "") + '" data-cat="all">全部<span class="chip-n">' + counts.all + "</span></button>";
    DATA.categories.forEach(function (c) {
      html += '<button class="chip' + (state.cat === c.id ? " is-active" : "") + '" data-cat="' + c.id + '" style="--cat: var(--c-' + c.id + ')">' +
        '<i class="chip-dot" aria-hidden="true"></i>' + esc(c.name) + '<span class="chip-n">' + counts[c.id] + "</span></button>";
    });
    els.chips.innerHTML = html;
  }

  function syncURL() {
    var params = new URLSearchParams();
    if (state.cat !== "all") params.set("cat", state.cat);
    if (state.q) params.set("q", state.q);
    if (state.awardOnly) params.set("award", "1");
    var qs = params.toString();
    var url = window.location.pathname + (qs ? "?" + qs : "") + window.location.hash;
    try { window.history.replaceState(null, "", url); } catch (e) { /* file:// 下忽略 */ }
  }

  function render() {
    var list = DATA.projects.filter(matches);
    els.grid.innerHTML = list.map(cardHTML).join("");
    els.count.textContent = "显示 " + list.length + " / " + DATA.projects.length + " 个项目";
    els.empty.hidden = list.length !== 0;
    els.grid.hidden = list.length === 0;
    els.clearSearch.hidden = !state.q;
    els.reset.hidden = state.cat === "all" && !state.q && !state.awardOnly;
    els.awardOnly.checked = state.awardOnly;

    Array.prototype.forEach.call(els.chips.querySelectorAll(".chip"), function (btn) {
      btn.classList.toggle("is-active", btn.getAttribute("data-cat") === state.cat);
    });
    syncURL();
  }

  function toast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add("is-show");
    window.clearTimeout(toast._t);
    toast._t = window.setTimeout(function () { els.toast.classList.remove("is-show"); }, 1800);
  }

  /* 事件绑定 */
  els.chips.addEventListener("click", function (e) {
    var btn = e.target.closest(".chip");
    if (!btn) return;
    state.cat = btn.getAttribute("data-cat");
    render();
  });

  els.search.addEventListener("input", function () {
    state.q = els.search.value.trim();
    render();
  });

  els.clearSearch.addEventListener("click", function () {
    els.search.value = "";
    state.q = "";
    els.search.focus();
    render();
  });

  els.awardOnly.addEventListener("change", function () {
    state.awardOnly = els.awardOnly.checked;
    render();
  });

  els.reset.addEventListener("click", function () {
    state.cat = "all";
    state.q = "";
    state.awardOnly = false;
    els.search.value = "";
    render();
  });

  els.copy.addEventListener("click", function () {
    var url = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () { toast("已复制当前筛选链接"); }, function () { toast("复制失败，请手动复制地址栏"); });
    } else {
      toast("请手动复制地址栏链接");
    }
  });

  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName || "").toLowerCase();
    var typing = tag === "input" || tag === "textarea" || (e.target && e.target.isContentEditable);
    if (e.key === "/" && !typing) {
      e.preventDefault();
      els.search.focus();
    } else if (e.key === "Escape") {
      if (state.q || els.search.value) {
        els.search.value = "";
        state.q = "";
        render();
      }
      if (typing) els.search.blur();
    }
  });

  /* 初始化：读取 URL 参数 */
  (function init() {
    var params = new URLSearchParams(window.location.search);
    var cat = params.get("cat");
    if (cat && (cat === "all" || catMap[cat])) state.cat = cat;
    var q = params.get("q");
    if (q) { state.q = q; els.search.value = q; }
    state.awardOnly = params.get("award") === "1";

    if (els.total) els.total.textContent = String(DATA.projects.length);
    if (els.cityCount) {
      var cities = {};
      DATA.projects.forEach(function (p) { if (p.city && p.city !== "—") cities[p.city] = 1; });
      els.cityCount.textContent = String(Object.keys(cities).length);
    }
    renderChips();
    render();
  })();
})();
