(() => {
  "use strict";
  // Product-specific preview limits are read from products.json; 5 is the fallback.
  const DEFAULT_FREE_PREVIEW_LIMIT = 5;
  let currentPreviewLimit = DEFAULT_FREE_PREVIEW_LIMIT;
  const $ = (id) => document.getElementById(id);
  let currentProduct = null;
  let productCards = [];
  let currentIndex = 0;
  let currentFace = "front";
  let language = document.documentElement.lang || "en";

  const getLanguage = () => document.documentElement.lang === "ar" ? "ar" : "en";
  const label = (en, ar) => getLanguage() === "ar" ? ar : en;

  async function loadJSON(file) {
    const response = await fetch("./" + file + "?v=" + Date.now());
    if (!response.ok) throw new Error(file + " could not be loaded");
    return response.json();
  }

  function normalizeCards(raw) {
    if (Array.isArray(raw)) {
      return raw.map((card, i) => ({ key: card.id || card.key || String(i + 1), ...card }));
    }
    if (raw && typeof raw === "object") {
      return Object.entries(raw).map(([key, card]) => ({ key, ...(card || {}) }));
    }
    return [];
  }

  function cardFace(card, face) {
    const htmlKey = face + "Html";
    if (typeof card[htmlKey] === "string") return card[htmlKey];
    if (typeof card[face] === "string") return card[face];
    return "<p>" + label("Content will be added soon.", "سيضاف المحتوى قريباً.") + "</p>";
  }

  function showOnlyDynamic() {
    ["home", "area-view", "surgical-history", "internal-medicine", "card-view", "dynamic-product-view"]
      .forEach(id => { const el = $(id); if (el) el.classList.toggle("hidden", id !== "dynamic-product-view"); });
    window.scrollTo({ top: 0, behavior: "smooth" });
    history.replaceState(null, "", "#product-" + (currentProduct?.productCode || ""));
  }

  function backHome() {
    ["home", "area-view", "surgical-history", "internal-medicine", "card-view", "dynamic-product-view"]
      .forEach(id => { const el = $(id); if (el) el.classList.toggle("hidden", id !== "home"); });
    history.replaceState(null, "", location.pathname);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderCardList() {
    const list = $("dynamicCardList");
    const stage = $("dynamicCardStage");
    if (!list || !stage) return;
    list.innerHTML = "";
    stage.classList.add("hidden");

    if (!productCards.length) {
      const empty = document.createElement("div");
      empty.className = "panel";
      empty.textContent = label("No cards have been added to this product yet.", "لم تُضف بطاقات لهذا المنتج بعد.");
      list.appendChild(empty);
      return;
    }

    productCards.forEach((card, index) => {
      const locked = index >= currentPreviewLimit;
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "tile";
      tile.style.textAlign = "start";
      tile.style.width = "100%";
      tile.style.border = "1px solid var(--line)";
      tile.style.cursor = "pointer";

      const badge = document.createElement("span");
      badge.className = "preview-badge";
      badge.textContent = locked
        ? label("Subscription required", "يتطلب اشتراكاً")
        : label("Free preview", "معاينة مجانية");

      const title = document.createElement("strong");
      title.textContent = card.title?.[getLanguage()] || card.title?.en || card.title || card.key || ("Card " + (index + 1));

      const desc = document.createElement("p");
      desc.textContent = card.description?.[getLanguage()] || card.description?.en || card.description || "";

      tile.append(badge, title, desc);
      tile.addEventListener("click", () => {
        if (locked) {
          alert(label("This card requires an active subscription. Please contact Clinova.", "هذه البطاقة تتطلب اشتراكاً فعالاً. يرجى التواصل مع Clinova."));
          return;
        }
        openCardAt(index);
      });
      list.appendChild(tile);
    });
  }

  function setDynamicFace(face) {
    currentFace = face;
    const front = $("dynamicFront"), back = $("dynamicBack");
    const frontTab = $("dynamicFrontTab"), backTab = $("dynamicBackTab");
    if (front) front.classList.toggle("active", face === "front");
    if (back) back.classList.toggle("active", face === "back");
    if (frontTab) {
      frontTab.classList.toggle("active", face === "front");
      frontTab.textContent = label("Front", "الوجه الأمامي");
    }
    if (backTab) {
      backTab.classList.toggle("active", face === "back");
      backTab.textContent = label("Back", "الوجه الخلفي");
    }
  }

  function openCardAt(index) {
    if (index < 0 || index >= Math.min(productCards.length, currentPreviewLimit)) return;
    currentIndex = index;
    const card = productCards[index];
    $("dynamicFront").innerHTML = cardFace(card, "front");
    $("dynamicBack").innerHTML = cardFace(card, "back");
    $("dynamicCardStage").classList.remove("hidden");
    setDynamicFace("front");
    $("dynamicPrev").disabled = index === 0;
    $("dynamicNext").disabled = index >= Math.min(productCards.length, currentPreviewLimit) - 1;
    $("dynamicPrev").style.opacity = $("dynamicPrev").disabled ? ".45" : "1";
    $("dynamicNext").style.opacity = $("dynamicNext").disabled ? ".45" : "1";
    $("dynamicCounter").textContent =
      label("Card ", "البطاقة ") + (index + 1) + " / " + productCards.length +
      (productCards.length > currentPreviewLimit ? " • " + label(currentPreviewLimit + " free preview cards", currentPreviewLimit + " بطاقات مجانية للمعاينة") : "");
    $("dynamicCardStage").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function openProduct(product) {
    currentProduct = product;
    const code = product.productCode;
    const dataFile = product.dataFile || "cards.json";
    if (!/^[a-z0-9_-]+\.json$/i.test(dataFile)) {
      throw new Error("Invalid product dataFile");
    }
    currentPreviewLimit = Number.isInteger(Number(product.freePreviewLimit)) && Number(product.freePreviewLimit) >= 0
      ? Number(product.freePreviewLimit)
      : DEFAULT_FREE_PREVIEW_LIMIT;
    const allCards = await loadJSON(dataFile);
    productCards = normalizeCards(allCards[code]);
    $("dynamicProductCode").textContent = code || "";
    $("dynamicProductTitle").textContent =
      product.title?.[getLanguage()] || product.title?.en || code;
    $("dynamicProductDesc").textContent =
      product.description?.[getLanguage()] || product.description?.en ||
      label("Interactive learning cards", "بطاقات تعليمية تفاعلية");
    $("dynamicProductCrumb").textContent = $("dynamicProductTitle").textContent;
    showOnlyDynamic();
    renderCardList();
  }

  async function lookupProduct() {
    const input = $("productCode");
    const code = (input?.value || "").toUpperCase().replace(/\s+/g, "").trim();
    if (!/^([A-Z]{2})-(\d{2})-\d{3}$/.test(code)) {
      setMessage("error", "Invalid code format. Example: CH-02-001.", "صيغة الرمز غير صحيحة. مثال: CH-02-001.");
      return;
    }
    setMessage("success", "Checking product…", "جارٍ التحقق من المنتج…");
    try {
      const catalog = await loadJSON("products.json");
      const product = Object.values(catalog).find(p => p.productCode === code);
      if (!product) {
        setMessage("error", "Product not recognised. Check the code or contact Clinova.", "لم نتعرف على المنتج. تحقق من الرمز أو تواصل مع Clinova.");
        return;
      }
      setMessage("success", "Product found.", "تم العثور على المنتج.");
      await openProduct(product);
    } catch (error) {
      setMessage("error", "Could not load product data. Check products.json and cards.json.", "تعذر تحميل بيانات المنتج. تحقق من products.json و cards.json.");
      console.error(error);
    }
  }

  function setMessage(type, en, ar) {
    const el = $("codeMessage");
    if (!el) return;
    el.style.color = type === "success" ? "#087f83" : "#a33";
    el.textContent = label(en, ar);
  }

  function bind() {
    $("dynamicHome")?.addEventListener("click", backHome);
    $("dynamicFrontTab")?.addEventListener("click", () => setDynamicFace("front"));
    $("dynamicBackTab")?.addEventListener("click", () => setDynamicFace("back"));
    $("dynamicPrev")?.addEventListener("click", () => openCardAt(currentIndex - 1));
    $("dynamicNext")?.addEventListener("click", () => openCardAt(currentIndex + 1));
    // Replace the page's original lookup handler with the data-driven product viewer.
    window.lookupProduct = lookupProduct;
    window.openRegisteredProduct = openProduct;
    window.clinovaBackHome = backHome;
  }

  bind();
})();
