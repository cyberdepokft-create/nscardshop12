(() => {
  const STORE_KEY = "ns-card-cart-v3";
  const SHIPPING = 1290;
  const state = { filter: "all", sort: "featured", query: "" };

  const $ = (s, r=document) => r.querySelector(s);
  const $$ = (s, r=document) => [...r.querySelectorAll(s)];
  const catalog = () => Array.isArray(window.NSCardCatalog) ? window.NSCardCatalog : [];
  const syncCatalog = () => {
    if (window.NSCardAdmin?.readCatalog) {
      const resolved = window.NSCardAdmin.readCatalog({ preferDraft: false });
      if (Array.isArray(resolved) && resolved.length) {
        window.NSCardCatalog = resolved;
        return;
      }
    }
    if (window.NSCardAdmin?.readPublishedCatalog) {
      const published = window.NSCardAdmin.readPublishedCatalog();
      if (Array.isArray(published) && published.length) window.NSCardCatalog = published;
    }
  };
  const fmtFt = v => new Intl.NumberFormat("hu-HU").format(Number(v) || 0) + " Ft";
  const getParam = name => new URLSearchParams(location.search).get(name) || "";

  function escapeHtml(value){
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function productImages(item){
    const list = Array.isArray(item?.images) && item.images.length
      ? item.images
      : [item?.art].filter(Boolean);
    return list.map(src => String(src || "").trim()).filter(Boolean);
  }

  function setParam(name, value){
    const u = new URL(location.href);
    if (value) u.searchParams.set(name, value); else u.searchParams.delete(name);
    history.replaceState({}, "", u.toString());
  }
  function readCart(){ try { return JSON.parse(localStorage.getItem(STORE_KEY) || "{}"); } catch { return {}; } }
  function saveCart(cart){ localStorage.setItem(STORE_KEY, JSON.stringify(cart)); }
  function cartEntries(){
    const cart = readCart();
    return Object.entries(cart).map(([id, qty]) => {
      const product = catalog().find(p => p.id === Number(id));
      return product && qty > 0 ? { product, qty } : null;
    }).filter(Boolean);
  }
  function cartCount(){ return cartEntries().reduce((s, i) => s + i.qty, 0); }
  function cartSubtotal(){ return cartEntries().reduce((s, i) => s + (i.product.price * i.qty), 0); }
  function toast(msg){
    const t = $("#toast"); if(!t) return;
    t.textContent = msg; t.classList.add("show");
    clearTimeout(window.__toastTimer);
    window.__toastTimer = setTimeout(() => t.classList.remove("show"), 1800);
  }
  function updateCartCount(){ $$("[data-cart-count]").forEach(el => el.textContent = cartCount()); }
  function openCart(){ $("#cartOverlay")?.classList.add("open"); $("#cartDrawer")?.classList.add("open"); document.body.classList.add("no-scroll"); }
  function closeCart(){ $("#cartOverlay")?.classList.remove("open"); $("#cartDrawer")?.classList.remove("open"); if(!$("#mobileDrawer")?.classList.contains("open")) document.body.classList.remove("no-scroll"); }
  function openMenu(){ $("#mobileMenuOverlay")?.classList.add("open"); $("#mobileDrawer")?.classList.add("open"); document.body.classList.add("no-scroll"); }
  function closeMenu(){ $("#mobileMenuOverlay")?.classList.remove("open"); $("#mobileDrawer")?.classList.remove("open"); if(!$("#cartDrawer")?.classList.contains("open")) document.body.classList.remove("no-scroll"); }

  function preserveSyncParamsInLinks(){
    const params = new URLSearchParams(window.location.search);
    const keepKeys = ["gh_owner", "gh_repo", "gh_branch", "gh_path", "catalog_url", "sync_provider"];
    const kept = keepKeys.filter(key => params.get(key));
    if (!kept.length) return;
    $$('a[href]').forEach(link => {
      const href = link.getAttribute('href') || '';
      if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
      try {
        const url = new URL(href, window.location.href);
        if (url.origin !== window.location.origin) return;
        kept.forEach(key => url.searchParams.set(key, params.get(key)));
        const normalized = url.pathname.replace(/^\//, '') + url.search + url.hash;
        link.setAttribute('href', normalized || href);
      } catch {}
    });
  }

  function addToCart(id){
    const cart = readCart();
    cart[id] = (cart[id] || 0) + 1;
    saveCart(cart);
    updateCartCount(); renderCart(); renderCheckout(); toast("A termék bekerült a kosárba");
  }
  function changeQty(id, delta){
    const cart = readCart();
    cart[id] = (cart[id] || 0) + delta;
    if (cart[id] <= 0) delete cart[id];
    saveCart(cart);
    updateCartCount(); renderCart(); renderCheckout();
  }
  function removeItem(id){
    const cart = readCart(); delete cart[id]; saveCart(cart);
    updateCartCount(); renderCart(); renderCheckout(); toast("A terméket eltávolítottuk a kosárból");
  }

  function productMarkup(item){
    const flags = Array.isArray(item.flags) ? item.flags : [];
    const extra = flags.includes("sale") ? "Kedvező ajánlat" : (flags.includes("rare") ? "Gyűjtői kedvenc" : "Gyorsan fogy");
    const descriptionMarkup = item.description ? `<p>${escapeHtml(item.description)}</p>` : "";
    const images = productImages(item);
    const firstImage = images[0] || "pack-electric.svg";
    const galleryMarkup = images.length > 1
      ? `
        <div class="card-gallery" data-gallery="${item.id}">
          <div class="card-thumbs" role="list" aria-label="${escapeHtml(item.name)} további képei">
            ${images.map((src, index) => `
              <button class="thumb-btn ${index === 0 ? 'is-active' : ''}" type="button" data-thumb-index="${index}" data-gallery-target="${item.id}" data-gallery-src="${escapeHtml(src)}" aria-label="${escapeHtml(item.name)} kép ${index + 1}">
                <img src="${escapeHtml(src)}" alt="${escapeHtml(item.name)} ${index + 1}. kép">
              </button>
            `).join("")}
          </div>
          <span class="gallery-count">+${images.length} kép</span>
        </div>
      `
      : "";
    return `
      <article class="card reveal">
        <div class="card-art" style="--art-a:${escapeHtml(item.artA)};--art-b:${escapeHtml(item.artB)};">
          <div class="card-badges"><span class="badge">${escapeHtml(item.badge)}</span><span class="badge">${escapeHtml(extra)}</span></div>
          <img src="${escapeHtml(firstImage)}" alt="${escapeHtml(item.name)}" data-gallery-main="${item.id}">
          ${galleryMarkup}
        </div>
        <div class="card-body">
          <div class="card-eyebrow">${escapeHtml(item.line)}</div>
          <h3>${escapeHtml(item.name)}</h3>
          ${descriptionMarkup}
          <div class="meta-row">
            <span class="meta">📦 ${escapeHtml(item.stock)} db készleten</span>
            <span class="meta">🎯 ${escapeHtml(item.set)}</span>
          </div>
          <div class="price-row">
            <div><div class="old-price">${item.oldPrice ? fmtFt(item.oldPrice) : "&nbsp;"}</div><div class="price">${fmtFt(item.price)}</div></div>
            <button class="btn btn-primary" type="button" data-add="${item.id}">Kosárba</button>
          </div>
        </div>
      </article>
    `;
  }

  function visibleCatalog(){
    let list = [...catalog()];
    if (state.filter !== "all") list = list.filter(i => (i.category || "").toLowerCase() === state.filter);
    if (state.query.trim()){
      const q = state.query.trim().toLowerCase();
      list = list.filter(i => [i.name,i.set,i.line,i.description,i.badge,i.category].join(" ").toLowerCase().includes(q));
    }
    if (state.sort === "price-asc") list.sort((a,b) => a.price-b.price);
    else if (state.sort === "price-desc") list.sort((a,b) => b.price-a.price);
    else if (state.sort === "name-asc") list.sort((a,b) => a.name.localeCompare(b.name, "hu"));
    else list.sort((a,b) => a.id-b.id);
    return list;
  }

  function bindAddButtons(root){
    $$("[data-add]", root).forEach(btn => btn.addEventListener("click", () => addToCart(Number(btn.dataset.add))));
  }

  function bindGalleryButtons(root){
    $$("[data-gallery-target]", root).forEach(button => {
      button.addEventListener("click", () => {
        const target = button.dataset.galleryTarget;
        const main = $(`[data-gallery-main="${target}"]`, root) || document.querySelector(`[data-gallery-main="${target}"]`);
        if (!main) return;
        main.src = button.dataset.gallerySrc || main.src;
        $$("[data-gallery-target]", root)
          .filter(node => node.dataset.galleryTarget === target)
          .forEach(node => node.classList.toggle("is-active", node === button));
      });
    });
  }

  function reveal(scope=document){
    const els = $$(".reveal:not(.observer-bound)", scope);
    if (!els.length) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry, idx) => {
        if (entry.isIntersecting){
          setTimeout(() => entry.target.classList.add("revealed"), idx * 60);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: .12 });
    els.forEach(el => { el.classList.add("observer-bound"); io.observe(el); });
  }

  function hydrateProductGrid(grid){
    bindAddButtons(grid);
    bindGalleryButtons(grid);
    reveal(grid);
  }

  function renderHome(){
    syncCatalog();
    const grid = $("[data-home-grid]");
    if (!grid) return;
    grid.innerHTML = catalog().slice(0,4).map(productMarkup).join("");
    hydrateProductGrid(grid);
  }
  function renderCatalog(){
    syncCatalog();
    const grid = $("[data-catalog-grid]");
    if (!grid) return;
    const list = visibleCatalog();
    if (!list.length){
      grid.innerHTML = '<div class="empty-state"><h3>Nincs találat</h3><p>Próbálj másik kulcsszót, vagy állítsd vissza az Összesen szűrőt, hogy újra lásd a teljes kínálatot.</p></div>';
      return;
    }
    grid.innerHTML = list.map(productMarkup).join("");
    hydrateProductGrid(grid);
  }

  function renderCart(){
    syncCatalog();
    const body = $("#cartItems"), sub = $("#cartSubtotal"), total = $("#cartTotal");
    if (!body || !sub || !total) return;
    const entries = cartEntries();
    const subtotal = cartSubtotal(), shipping = entries.length ? SHIPPING : 0, final = subtotal + shipping;
    sub.textContent = fmtFt(subtotal); total.textContent = fmtFt(final);
    if (!entries.length){
      body.innerHTML = '<div class="cart-empty">A kosarad még üres. Válogass a termékek közül, és tedd félre azt, amit legelőször kibontanál.</div>'; return;
    }
    body.innerHTML = entries.map(({product, qty}) => `
      <div class="cart-item">
        <div class="cart-thumb"><img src="${escapeHtml(productImages(product)[0] || product.art)}" alt="${escapeHtml(product.name)}"></div>
        <div class="cart-meta">
          <h4>${escapeHtml(product.name)}</h4><p>${fmtFt(product.price)} / db</p>
          <div class="qty">
            <button type="button" data-minus="${product.id}" aria-label="Mennyiség csökkentése">−</button>
            <span>${qty}</span>
            <button type="button" data-plus="${product.id}" aria-label="Mennyiség növelése">+</button>
          </div>
        </div>
        <div class="cart-side" style="display:flex;flex-direction:column;gap:8px;align-items:flex-end;">
          <strong>${fmtFt(product.price * qty)}</strong>
          <button class="remove-btn" type="button" data-remove="${product.id}">Törlés</button>
        </div>
      </div>
    `).join("");
    $$("[data-plus]", body).forEach(btn => btn.addEventListener("click", () => changeQty(Number(btn.dataset.plus), 1)));
    $$("[data-minus]", body).forEach(btn => btn.addEventListener("click", () => changeQty(Number(btn.dataset.minus), -1)));
    $$("[data-remove]", body).forEach(btn => btn.addEventListener("click", () => removeItem(Number(btn.dataset.remove))));
  }

  function renderCheckout(){
    syncCatalog();
    const list = $("#checkoutItems"), sub = $("#checkoutSubtotal"), ship = $("#checkoutShipping"), total = $("#checkoutTotal");
    if (!list || !sub || !ship || !total) return;
    const entries = cartEntries();
    const subtotal = cartSubtotal(), shipping = entries.length ? SHIPPING : 0, final = subtotal + shipping;
    sub.textContent = fmtFt(subtotal); ship.textContent = fmtFt(shipping); total.textContent = fmtFt(final);
    if (!entries.length){
      list.innerHTML = '<div class="cart-empty">A rendelés összesítő itt jelenik meg, amint kosárba teszed a kiválasztott termékeket.</div>'; return;
    }
    list.innerHTML = entries.map(({product, qty}) => `
      <div class="summary-item">
        <div><strong>${escapeHtml(product.name)}</strong><br><small>${qty} × ${fmtFt(product.price)}</small></div>
        <strong>${fmtFt(product.price * qty)}</strong>
      </div>
    `).join("");
  }

  function syncQueryInputs(){
    $$("[data-global-query],[data-mobile-query],[data-catalog-query]").forEach(i => i.value = state.query);
  }
  function navigateToProducts(query){
    location.href = query ? `products.html?q=${encodeURIComponent(query)}` : "products.html";
  }
  function runSearch(value, allowNav=false){
    state.query = value.trim();
    syncQueryInputs();
    if (document.body.dataset.page === "products"){
      setParam("q", state.query);
      renderCatalog();
    } else if (allowNav){
      navigateToProducts(state.query);
    }
  }

  function initSearch(){
    state.query = getParam("q"); syncQueryInputs();
    $$("[data-global-query],[data-mobile-query]").forEach(input => {
      input.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); runSearch(e.target.value, true); }});
      input.addEventListener("input", e => { if (document.body.dataset.page === "products") runSearch(e.target.value, false); });
    });
    $$("[data-catalog-query]").forEach(input => {
      input.addEventListener("input", e => runSearch(e.target.value, false));
      input.addEventListener("keydown", e => { if (e.key === "Enter"){ e.preventDefault(); runSearch(e.target.value, false); }});
    });
    $$("[data-search-go],[data-mobile-search-go]").forEach(btn => {
      btn.addEventListener("click", () => {
        const input = btn.parentElement?.querySelector("input");
        runSearch(input ? input.value : "", true);
      });
    });
  }

  function initFilters(){
    $$("[data-filter]").forEach(btn => btn.addEventListener("click", () => {
      state.filter = btn.dataset.filter;
      $$("[data-filter]").forEach(node => node.classList.toggle("active", node.dataset.filter === state.filter));
      renderCatalog();
    }));
    $$("[data-sort]").forEach(select => select.addEventListener("change", e => {
      state.sort = e.target.value;
      $$("[data-sort]").forEach(node => node.value = state.sort);
      renderCatalog();
    }));
  }

  function setActiveNav(){
    const page = document.body.dataset.page;
    const active = page === "home" ? "home" : (page === "products" ? "products" : (page === "checkout" ? "checkout" : (page === "admin" ? "admin" : null)));
    $$("[data-nav-key]").forEach(link => link.classList.toggle("active", !!active && link.dataset.navKey === active));
  }

  function initNavigation(){
    setActiveNav();
    $$("[data-open-cart]").forEach(btn => btn.addEventListener("click", openCart));
    $("#closeCartBtn")?.addEventListener("click", closeCart);
    $("#cartOverlay")?.addEventListener("click", closeCart);
    $$("[data-open-menu]").forEach(btn => btn.addEventListener("click", openMenu));
    $("#closeMenuBtn")?.addEventListener("click", closeMenu);
    $("#mobileMenuOverlay")?.addEventListener("click", closeMenu);
    $("#cartGoCheckout")?.addEventListener("click", () => location.href = "checkout.html");
    $$(".mobile-links a").forEach(link => link.addEventListener("click", closeMenu));
  }

  function initActions(){
    $("#clearCartBtn")?.addEventListener("click", () => {
      localStorage.removeItem(STORE_KEY); updateCartCount(); renderCart(); renderCheckout(); toast("A kosarat kiürítettük");
    });
    $("#checkoutAction")?.addEventListener("click", e => {
      e.preventDefault();
      if (!cartEntries().length){ toast("Előbb válassz legalább egy terméket"); return; }
      toast("A rendelés következő lépése innen indul");
    });
    $$('[data-demo-send]').forEach(btn => btn.addEventListener('click', e => {
      e.preventDefault(); toast("Köszönjük! Hamarosan felvesszük veled a kapcsolatot");
    }));
  }

  function rerenderAll(){
    syncCatalog();
    updateCartCount();
    renderHome();
    renderCatalog();
    renderCart();
    renderCheckout();
  }

  let remoteRefreshInFlight = false;
  async function refreshPublishedCatalog(forceRender = true){
    if (!window.NSCardAdmin?.loadRemoteCatalog || remoteRefreshInFlight) return;
    remoteRefreshInFlight = true;
    try {
      await window.NSCardAdmin.loadRemoteCatalog({ forceVisible: true });
      if (forceRender) rerenderAll();
    } catch {}
    finally { remoteRefreshInFlight = false; }
  }

  window.addEventListener("storage", event => {
    const relevantKeys = [
      window.NSCardAdmin?.STORAGE_KEY || "ns-card-catalog-v2",
      window.NSCardAdmin?.PUBLISHED_CACHE_KEY || "ns-card-catalog-published-cache-v1"
    ];
    if (relevantKeys.includes(event.key)) rerenderAll();
  });

  window.addEventListener("ns-card-catalog-updated", () => rerenderAll());

  document.addEventListener("DOMContentLoaded", async () => {
    updateCartCount();
    initNavigation();
    initSearch();
    initFilters();
    preserveSyncParamsInLinks();
    if (window.NSCardCatalogReady && typeof window.NSCardCatalogReady.then === "function") {
      try { await window.NSCardCatalogReady; } catch {}
    }
    rerenderAll();
    initActions();
    reveal(document);

    if (document.body?.dataset?.page !== "admin") {
      window.setInterval(() => { refreshPublishedCatalog(true); }, 15000);
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") refreshPublishedCatalog(true);
      });
      window.addEventListener("focus", () => refreshPublishedCatalog(true));
    }
  });
})();
