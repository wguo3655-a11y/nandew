"use strict";

const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector("#main-nav");
const mobileLayout = window.matchMedia("(max-width: 760px)");

if (menuToggle && mainNav) {
  function setMenuOpen(isOpen) {
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    mainNav.classList.toggle("is-open", isOpen);
  }

  document.documentElement.classList.add("has-menu");
  menuToggle.addEventListener("click", () => {
    setMenuOpen(menuToggle.getAttribute("aria-expanded") !== "true");
  });
  mainNav.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMenuOpen(false);
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".site-header")) setMenuOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuToggle.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });
  mobileLayout.addEventListener("change", () => setMenuOpen(false));
}

const productToggle = document.querySelector("[data-products-toggle]");
const productMenu = document.querySelector("#product-menu");

if (productToggle && productMenu) {
  productToggle.setAttribute("aria-controls", productMenu.id);
  productToggle.setAttribute("aria-expanded", "false");
  productMenu.tabIndex = -1;
  const header = productToggle.closest(".site-header");
  const productClose = productMenu.querySelector(".product-menu-close");
  const behindMenu = [...document.querySelectorAll("#main, .site-footer, .skip-link")].filter(element => !element.inert);

  function positionProductsMenu() {
    const top = Math.max(0, header.getBoundingClientRect().bottom);
    productMenu.style.setProperty("--product-menu-top", `${top}px`);
  }

  function setProductsOpen(open) {
    if (open === !productMenu.hidden) return;
    productToggle.setAttribute("aria-expanded", String(open));
    productMenu.hidden = !open;
    document.documentElement.classList.toggle("has-product-menu", open);
    for (const element of behindMenu) element.inert = open;
    if (open) {
      positionProductsMenu();
      productMenu.scrollTop = 0;
      productMenu.focus({ preventScroll: true });
    }
  }

  function closeProductsAndRestoreFocus() {
    setProductsOpen(false);
    productToggle.focus({ preventScroll: true });
  }

  productToggle.addEventListener("click", (event) => {
    if (mobileLayout.matches || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    setProductsOpen(productMenu.hidden);
  });
  productClose.addEventListener("click", closeProductsAndRestoreFocus);
  document.addEventListener("click", (event) => {
    if (!productMenu.hidden && !productMenu.contains(event.target) && !productToggle.contains(event.target)) {
      setProductsOpen(false);
    }
  });
  header.addEventListener("focusout", (event) => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) setProductsOpen(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || productMenu.hidden) return;
    closeProductsAndRestoreFocus();
  });
  mobileLayout.addEventListener("change", () => setProductsOpen(false));
  window.addEventListener("resize", () => {
    if (!productMenu.hidden) positionProductsMenu();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) setProductsOpen(false);
  });
}

const seriesLists = [...document.querySelectorAll(".catalog-series-list")];

if (seriesLists.length) {
  function layoutSeries() {
    for (const list of seriesLists) {
      list.open = !mobileLayout.matches || location.hash === "#" + list.parentElement.id;
    }
  }

  function openSeries(hash) {
    const list = seriesLists.find(item => "#" + item.parentElement.id === hash);
    if (list) list.open = true;
  }

  layoutSeries();
  mobileLayout.addEventListener("change", layoutSeries);
  window.addEventListener("hashchange", () => openSeries(location.hash));
  for (const link of document.querySelectorAll(".catalog-series-nav a")) {
    link.addEventListener("click", () => openSeries(link.hash));
  }
}

for (const browser of document.querySelectorAll("[data-product-browser]")) {
  const preview = browser.querySelector("[data-product-preview]");
  const image = preview.querySelector("img");
  const frame = image.parentElement;
  const title = preview.querySelector(".product-preview-title");
  const caption = preview.querySelector(".product-preview-caption");
  let shown = [...browser.querySelectorAll("[data-product]")].find(product => product.href === preview.href);
  shown?.classList.add("is-previewing");
  let requested = shown;

  async function showProduct(product) {
    if (!product || product === requested) return;
    requested = product;
    const source = product.dataset.image;
    if (image.getAttribute("src") !== source) {
      const preload = new Image();
      preload.src = source;
      try {
        await preload.decode();
      } catch {
        if (requested === product) requested = null;
        return;
      }
    }
    if (requested !== product) return;
    shown?.classList.remove("is-previewing");
    product.classList.add("is-previewing");
    shown = product;
    frame.dataset.scene = product.dataset.scene;
    image.src = source;
    title.textContent = product.textContent.trim();
    caption.textContent = product.dataset.caption;
    preview.href = product.href;
  }

  browser.addEventListener("pointerover", (event) => {
    if (event.pointerType === "mouse") showProduct(event.target.closest("[data-product]"));
  });
  browser.addEventListener("focusin", (event) => showProduct(event.target.closest("[data-product]")));

  if (browser.closest(".product-catalog")) {
    function showSeries() {
      if (location.hash === "#innovation") showProduct(browser.querySelector("#innovation [data-product]"));
      if (location.hash === "#traditional") showProduct(browser.querySelector('[href="ceramic-teapot.html"][data-product]'));
    }
    window.addEventListener("hashchange", showSeries);
    showSeries();
  }
}

const gallery = document.querySelector("[data-product-gallery]");

if (gallery) {
  const pagination = gallery.querySelector(".media-pagination");
  const shortcuts = gallery.querySelector(".media-shortcuts");
  const arrows = gallery.querySelector(".media-arrows");
  const choices = [...pagination.querySelectorAll("[data-media]")];
  const groups = [...shortcuts.querySelectorAll("[data-media-group]")];
  const panels = [...gallery.querySelectorAll(".media-panel")];
  const status = gallery.querySelector("[data-media-status]");
  const zoom = gallery.querySelector("[data-media-zoom]");
  const dialog = gallery.querySelector("dialog");
  const enlargedImage = dialog.querySelector("img");
  const demo = gallery.querySelector("[data-play-demo]");
  const video = gallery.querySelector("video");
  const stage = gallery.querySelector(".media-stage");
  const finishOptions = gallery.querySelector("[data-finish-options]");
  const finishes = [...gallery.querySelectorAll("[data-finish]")];
  const originalFinish = finishes.find(button => button.getAttribute("aria-pressed") === "true");
  let activeFinish = originalFinish;
  let activeChoice = choices[0];
  let activePanel = panels[0];

  function updateFinishImage(image, media) {
    const folder = activeFinish.dataset.finish;
    image.dataset.baseSrc ??= image.getAttribute("src");
    const source = folder ? `${gallery.dataset.finishAssets}/${folder}/${media}.webp` : image.dataset.baseSrc;
    image.dataset.baseAlt ??= image.alt;
    image.alt = `${activeFinish.textContent.trim()} · ${image.dataset.baseAlt}`;
    if (image.getAttribute("src") !== source) image.src = source;
  }

  function showMedia(choice) {
    const panel = gallery.querySelector("#" + choice.getAttribute("aria-controls"));
    const image = panel.querySelector("img");
    if (activePanel !== panel) activePanel.querySelector("video")?.pause();
    for (const item of panels) item.hidden = item !== panel;
    if (image && activeFinish) updateFinishImage(image, choice.dataset.media);
    if (image?.loading === "lazy") image.loading = "eager";
    for (const item of choices) item.setAttribute("aria-pressed", String(item === choice));
    const group = groups.find(shortcut => shortcut.dataset.mediaGroup === choice.dataset.media) ?? groups[0];
    for (const shortcut of groups) {
      shortcut.setAttribute("aria-pressed", String(shortcut === group));
    }
    status.textContent = !image && activeFinish !== originalFinish
      ? `${originalFinish.textContent.trim()}演示`
      : choice.dataset.status ?? choice.getAttribute("aria-label");
    zoom.hidden = !image || typeof dialog.showModal !== "function";
    activeChoice = choice;
    activePanel = panel;
  }

  function selectMedia(key) {
    const choice = choices.find(item => item.dataset.media === key);
    if (choice) showMedia(choice);
  }

  for (const finish of finishes) {
    finish.addEventListener("click", () => {
      if (finish === activeFinish) return;
      activeFinish = finish;
      for (const button of finishes) button.setAttribute("aria-pressed", String(button === finish));
      showMedia(activePanel.querySelector("video") ? choices[0] : activeChoice);
    });
  }
  if (finishOptions) finishOptions.hidden = false;

  for (const choice of choices) {
    choice.addEventListener("click", () => showMedia(choice));
  }

  for (const shortcut of groups) {
    shortcut.addEventListener("click", () => selectMedia(shortcut.dataset.mediaGroup));
  }

  function adjacentChoice(choice, offset) {
    const index = choices.indexOf(choice);
    return choices[(index + offset + choices.length) % choices.length];
  }

  let swipe = null;
  stage.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch") return;
    swipe = event.isPrimary && event.target.closest(".media-panel img")
      ? { id: event.pointerId, x: event.clientX, y: event.clientY }
      : null;
  });
  stage.addEventListener("pointerup", (event) => {
    if (swipe?.id !== event.pointerId) return;
    const x = event.clientX - swipe.x;
    const y = event.clientY - swipe.y;
    swipe = null;
    if (Math.abs(x) < 48 || Math.abs(x) < Math.abs(y) * 1.35) return;
    showMedia(adjacentChoice(activeChoice, x < 0 ? 1 : -1));
  });
  stage.addEventListener("pointercancel", () => { swipe = null; });

  for (const arrow of arrows.querySelectorAll("[data-media-step]")) {
    arrow.addEventListener("click", () => showMedia(adjacentChoice(activeChoice, Number(arrow.dataset.mediaStep))));
  }

  pagination.addEventListener("keydown", (event) => {
    if (!choices.includes(event.target) || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const next = event.key === "Home" ? choices[0]
      : event.key === "End" ? choices.at(-1)
      : adjacentChoice(event.target, event.key === "ArrowLeft" ? -1 : 1);
    next.focus();
    showMedia(next);
  });

  zoom.addEventListener("click", () => {
    const image = activePanel.querySelector("img");
    if (!image) return;
    enlargedImage.src = image.complete ? image.currentSrc || image.src : image.src;
    enlargedImage.alt = image.alt;
    dialog.showModal();
  });

  if (demo && video) {
    demo.hidden = false;
    demo.addEventListener("click", () => {
      selectMedia("video");
      video.focus({ preventScroll: true });
      video.scrollIntoView({ block: "nearest" });
      video.play().catch(() => {
        status.textContent = "请使用播放器播放演示视频。";
      });
    });
  }

  pagination.hidden = false;
  shortcuts.hidden = false;
  arrows.hidden = false;
  showMedia(choices[0]);
}
