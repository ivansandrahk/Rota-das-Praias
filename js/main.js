/* ==========================================================================
   ROTA DAS PRAIAS — Interactive & Motion Controller (Gotur Home Two Fidelity)
   ========================================================================== */

(function () {
  "use strict";

  const DATA = window.ROTA_DATA;
  if (!DATA) return;

  const state = {
    lang: "pt",
    heroIndex: 0,
    heroTimer: null,
    activeCategory: "all",
    packageOffset: 0,
    isGridMode: false,
    trendingIndex: 0,
    testimonialIndex: 0,
    testimonialTimer: null,
    travelers: 2,
    selectedDate: "",
    wishlist: JSON.parse(localStorage.getItem("rota_wishlist") || "[]")
  };

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */
  function buildWhatsAppUrl(message) {
    const encoded = encodeURIComponent(message);
    return `https://wa.me/${DATA.brand.whatsappNumber}?text=${encoded}`;
  }

  function showToast(text) {
    const toast = document.getElementById("toast-msg");
    if (!toast) return;
    toast.textContent = text;
    toast.classList.add("is-visible");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => toast.classList.remove("is-visible"), 3000);
  }

  function formatDateBR(isoDate) {
    if (!isoDate) return "";
    const [y, m, d] = isoDate.split("-");
    return d && m && y ? `${d}/${m}/${y}` : isoDate;
  }

  function saveWishlist() {
    localStorage.setItem("rota_wishlist", JSON.stringify(state.wishlist));
    document.querySelectorAll(".wishlist-count").forEach((el) => {
      el.textContent = state.wishlist.length;
    });
  }

  /* ------------------------------------------------------------------------
     1. Preloader
     ------------------------------------------------------------------------ */
  function initPreloader() {
    const preloader = document.getElementById("preloader");
    if (!preloader) return;
    const hide = () => preloader.classList.add("is-hidden");
    window.addEventListener("load", () => setTimeout(hide, 380));
    setTimeout(hide, 1200);
  }

  /* ------------------------------------------------------------------------
     2. Custom Dual-Layer Cursor
     ------------------------------------------------------------------------ */
  function initCustomCursor() {
    if (window.matchMedia("(hover: none), (pointer: coarse)").matches) return;
    const outer = document.querySelector(".custom-cursor__cursor");
    const inner = document.querySelector(".custom-cursor__cursor-two");
    if (!outer || !inner) return;

    let mouseX = -100, mouseY = -100;
    let ringX = -100, ringY = -100;

    document.addEventListener("mousemove", (e) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      document.body.classList.add("cursor-active");
      inner.style.left = `${mouseX}px`;
      inner.style.top = `${mouseY}px`;
    });

    document.addEventListener("mouseleave", () => {
      document.body.classList.remove("cursor-active");
    });

    function animateRing() {
      ringX += (mouseX - ringX) * 0.16;
      ringY += (mouseY - ringY) * 0.16;
      outer.style.left = `${ringX}px`;
      outer.style.top = `${ringY}px`;
      requestAnimationFrame(animateRing);
    }
    animateRing();

    document.addEventListener("mouseover", (e) => {
      if (e.target.closest("a, button, select, input, .destinations-card, .listing-card-four, .blog-two-card, .trending-tab-btn")) {
        outer.classList.add("is-hover");
        inner.classList.add("is-hover");
      }
    });

    document.addEventListener("mouseout", (e) => {
      if (e.target.closest("a, button, select, input, .destinations-card, .listing-card-four, .blog-two-card, .trending-tab-btn")) {
        outer.classList.remove("is-hover");
        inner.classList.remove("is-hover");
      }
    });
  }

  /* ------------------------------------------------------------------------
     3. Sticky Cloned Header & Scroll-to-Top SVG Progress Ring
     ------------------------------------------------------------------------ */
  function initScrollChrome() {
    const stickyHeader = document.getElementById("sticky-header");
    const scrollTopBtn = document.getElementById("scroll-top");
    const progressCircle = document.getElementById("scroll-progress-circle");
    const circumference = 2 * Math.PI * 27; // r=27 => ~169.65

    if (progressCircle) {
      progressCircle.style.strokeDasharray = `${circumference}`;
      progressCircle.style.strokeDashoffset = `${circumference}`;
    }

    const sections = Array.from(document.querySelectorAll("section[id], footer[id]"));
    const navLinks = Array.from(document.querySelectorAll(".main-menu__list a"));

    function onScroll() {
      const y = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = docHeight > 0 ? Math.min(Math.max(y / docHeight, 0), 1) : 0;

      if (stickyHeader) {
        stickyHeader.classList.toggle("is-active", y > 160);
      }

      if (scrollTopBtn) {
        scrollTopBtn.classList.toggle("is-visible", y > 360);
      }

      if (progressCircle) {
        progressCircle.style.strokeDashoffset = `${circumference * (1 - ratio)}`;
      }

      // Active section spy
      let currentId = "home";
      for (const sec of sections) {
        if (y >= sec.offsetTop - 220) {
          currentId = sec.id;
        }
      }
      navLinks.forEach((link) => {
        const href = link.getAttribute("href");
        link.classList.toggle("is-current", href === `#${currentId}`);
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (scrollTopBtn) {
      scrollTopBtn.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  /* ------------------------------------------------------------------------
     4. Hero Slider with Ken Burns + 6-Strip Curtain Title Reveal
     ------------------------------------------------------------------------ */
  function initHeroSlider() {
    const slidesContainer = document.getElementById("hero-slides");
    const dotsContainer = document.getElementById("hero-dots");
    const contentBox = document.getElementById("hero-content-box");
    const taglineEl = document.getElementById("hero-tagline");
    const titleTextEl = document.getElementById("hero-title-text");
    const descEl = document.getElementById("hero-desc");
    const ctaBtn = document.getElementById("hero-cta-btn");
    const ctaLabel = document.getElementById("hero-cta-label");

    if (!slidesContainer || !contentBox) return;

    // Render slide backgrounds & dots
    slidesContainer.innerHTML = DATA.heroSlides
      .map(
        (slide, idx) => `
      <div class="hero-slide ${idx === 0 ? "is-active" : ""}" data-slide="${idx}">
        <div class="main-slider-two__bg" style="background-image: url('${slide.bg}')"></div>
      </div>`
      )
      .join("");

    dotsContainer.innerHTML = DATA.heroSlides
      .map(
        (_, idx) =>
          `<button class="hero-slide-dot ${idx === 0 ? "is-active" : ""}" aria-label="Slide ${idx + 1}" data-slide-to="${idx}"></button>`
      )
      .join("");

    function goToSlide(index) {
      const total = DATA.heroSlides.length;
      state.heroIndex = (index + total) % total;
      const slide = DATA.heroSlides[state.heroIndex];

      slidesContainer.querySelectorAll(".hero-slide").forEach((el, i) => {
        el.classList.toggle("is-active", i === state.heroIndex);
      });

      dotsContainer.querySelectorAll(".hero-slide-dot").forEach((dot, i) => {
        dot.classList.toggle("is-active", i === state.heroIndex);
      });

      // Re-trigger staggered + 6-strip curtain animation
      contentBox.classList.remove("is-animating");
      void contentBox.offsetWidth;

      taglineEl.textContent = slide.tagline;
      titleTextEl.innerHTML = `${slide.titleLine1}<br>${slide.titleLine2}`;
      descEl.textContent = slide.description;
      ctaLabel.textContent = slide.ctaText;

      if (slide.ctaTourId) {
        ctaBtn.setAttribute("href", "#roteiros");
        ctaBtn.dataset.openTour = slide.ctaTourId;
      } else {
        ctaBtn.setAttribute("href", slide.ctaHref || "#roteiros");
        delete ctaBtn.dataset.openTour;
      }

      contentBox.classList.add("is-animating");
    }

    ctaBtn.addEventListener("click", (e) => {
      if (ctaBtn.dataset.openTour) {
        e.preventDefault();
        openTourModal(ctaBtn.dataset.openTour);
      }
    });

    document.getElementById("hero-prev-btn")?.addEventListener("click", () => {
      goToSlide(state.heroIndex - 1);
      resetTimer();
    });

    document.getElementById("hero-next-btn")?.addEventListener("click", () => {
      goToSlide(state.heroIndex + 1);
      resetTimer();
    });

    dotsContainer.addEventListener("click", (e) => {
      const dot = e.target.closest("[data-slide-to]");
      if (!dot) return;
      goToSlide(Number(dot.dataset.slideTo));
      resetTimer();
    });

    function resetTimer() {
      clearInterval(state.heroTimer);
      state.heroTimer = setInterval(() => goToSlide(state.heroIndex + 1), 7200);
    }

    const heroSection = document.getElementById("home");
    heroSection?.addEventListener("mouseenter", () => clearInterval(state.heroTimer));
    heroSection?.addEventListener("mouseleave", resetTimer);

    goToSlide(0);
    resetTimer();
  }

  /* ------------------------------------------------------------------------
     5. Floating Hero Search Form
     ------------------------------------------------------------------------ */
  function initBannerForm() {
    const destSelect = document.getElementById("search-destination");
    const expSelect = document.getElementById("search-experience");
    const dateInput = document.getElementById("search-date");
    const travelerCountEl = document.getElementById("traveler-count");
    const travelerMinus = document.getElementById("traveler-minus");
    const travelerPlus = document.getElementById("traveler-plus");
    const form = document.getElementById("banner-search-form");

    if (destSelect) {
      DATA.tours.forEach((tour) => {
        const opt = document.createElement("option");
        opt.value = tour.id;
        opt.textContent = tour.title;
        destSelect.appendChild(opt);
      });
    }

    // Default date = +3 days
    if (dateInput) {
      const d = new Date();
      d.setDate(d.getDate() + 3);
      const iso = d.toISOString().split("T")[0];
      dateInput.value = iso;
      dateInput.min = new Date().toISOString().split("T")[0];
      state.selectedDate = iso;
      dateInput.addEventListener("change", () => {
        state.selectedDate = dateInput.value;
      });
    }

    function updateTravelers(delta) {
      state.travelers = Math.min(6, Math.max(1, state.travelers + delta));
      if (travelerCountEl) travelerCountEl.textContent = state.travelers;
    }

    travelerMinus?.addEventListener("click", () => updateTravelers(-1));
    travelerPlus?.addEventListener("click", () => updateTravelers(1));

    form?.addEventListener("submit", (e) => {
      e.preventDefault();
      const chosenTourId = destSelect?.value || "";
      const chosenExp = expSelect?.value || "all";

      if (chosenTourId) {
        openTourModal(chosenTourId);
        return;
      }

      // Map experience dropdown to package filter
      const expToCat = {
        all: "all",
        privativo: "praias",
        aventura: "aventura",
        mar: "aventura",
        transfer: "transfers",
        cultural: "transfers",
        noturno: "transfers"
      };
      setPackageFilter(expToCat[chosenExp] || "all");
      document.getElementById("roteiros")?.scrollIntoView({ behavior: "smooth" });
      showToast(`Roteiros filtrados para ${state.travelers} passageiro(s)!`);
    });
  }

  /* ------------------------------------------------------------------------
     6. Multilingual Switcher (Synced Top Bar + About Section)
     ------------------------------------------------------------------------ */
  function applyLanguage(langCode) {
    const tr = DATA.aboutTranslations[langCode] || DATA.aboutTranslations.pt;
    state.lang = langCode;

    const topSelect = document.getElementById("top-lang-select");
    if (topSelect) topSelect.value = langCode;

    document.querySelectorAll(".about-lang-pill").forEach((pill) => {
      pill.classList.toggle("is-active", pill.dataset.lang === langCode);
    });

    const setTxt = (id, val) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    };

    setTxt("about-tagline", tr.tagline);
    const titleEl = document.getElementById("about-title");
    if (titleEl) {
      titleEl.innerHTML = `${tr.titlePrefix} <span>${tr.titleAccent}</span> ${tr.titleSuffix}`;
    }
    setTxt("about-text", tr.text);
    setTxt("about-feat1-title", tr.feat1Title);
    setTxt("about-feat1-text", tr.feat1Text);
    setTxt("about-feat2-title", tr.feat2Title);
    setTxt("about-feat2-text", tr.feat2Text);
    setTxt("about-cta-text", tr.cta);
  }

  function initLanguageSwitcher() {
    const topSelect = document.getElementById("top-lang-select");
    topSelect?.addEventListener("change", (e) => {
      applyLanguage(e.target.value);
      showToast(`Idioma alterado: ${DATA.aboutTranslations[e.target.value]?.label || "Português"}`);
    });

    document.querySelectorAll(".about-lang-pill").forEach((pill) => {
      pill.addEventListener("click", () => applyLanguage(pill.dataset.lang));
    });

    applyLanguage("pt");
  }

  /* ------------------------------------------------------------------------
     7. Popular Destinations (4 Tear-Drop Arch Cards)
     ------------------------------------------------------------------------ */
  function renderPopularDestinations() {
    const grid = document.getElementById("popular-destinations-grid");
    if (!grid) return;

    grid.innerHTML = DATA.popularDestinations
      .map(
        (dest, idx) => `
      <article class="destinations-card" data-reveal="fadeInUp" data-delay="${idx * 120}" data-tour-id="${dest.id}">
        <div class="destinations-card__thumb">
          <img src="${dest.image}" alt="${dest.name}" loading="lazy">
          <div class="destinations-card__overlay">
            <div class="destinations-card__pills">
              <span class="destinations-card__pill">${dest.badge1}</span>
              <span class="destinations-card__pill destinations-card__pill--orange">${dest.badge2}</span>
            </div>
          </div>
        </div>
        <h3 class="destinations-card__title">${dest.name}</h3>
      </article>`
      )
      .join("");

    grid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-tour-id]");
      if (card) openTourModal(card.dataset.tourId);
    });
  }

  /* ------------------------------------------------------------------------
     8. Feature Packages / All 13 Real Tours (Carousel + Grid Toggle)
     ------------------------------------------------------------------------ */
  function getFilteredTours() {
    if (state.activeCategory === "all") return DATA.tours;
    return DATA.tours.filter((t) => t.category === state.activeCategory);
  }

  function getVisibleCardsCount() {
    const w = window.innerWidth;
    if (w <= 768) return 1;
    if (w <= 1120) return 2;
    if (w <= 1280) return 3;
    return 4;
  }

  function updateCarouselTransform() {
    const track = document.getElementById("packages-track");
    if (!track || state.isGridMode) return;
    const cards = track.querySelectorAll(".listing-card-four");
    if (!cards.length) return;

    const visible = getVisibleCardsCount();
    const maxOffset = Math.max(0, cards.length - visible);
    state.packageOffset = Math.min(Math.max(state.packageOffset, 0), maxOffset);

    const cardWidth = cards[0].getBoundingClientRect().width;
    const gap = 26;
    track.style.transform = `translateX(-${state.packageOffset * (cardWidth + gap)}px)`;
  }

  function renderPackages() {
    const track = document.getElementById("packages-track");
    if (!track) return;

    const tours = getFilteredTours();
    track.classList.toggle("is-grid", state.isGridMode);

    track.innerHTML = tours
      .map((tour) => {
        const isSaved = state.wishlist.includes(tour.id);
        const waMsg = `Olá Maycsom! Vim pelo site da Rota das Praias e gostaria de consultar valores e disponibilidade para o roteiro: ${tour.title}.`;
        return `
        <article class="listing-card-four" data-tour-card="${tour.id}">
          <div class="listing-card-four__image" data-open-tour="${tour.id}">
            <img src="${tour.image}" alt="${tour.title}" loading="lazy">
            <div class="listing-card-four__badges">
              <span class="card-badge card-badge--orange">${tour.badgePrimary}</span>
              <span class="card-badge card-badge--green">${tour.badgeSecondary}</span>
            </div>
            <div class="listing-card-four__hover-actions">
              <button class="card-action-circle ${isSaved ? "is-saved" : ""}" data-wishlist="${tour.id}" title="Salvar nos favoritos" aria-label="Salvar nos favoritos">
                <i class="${isSaved ? "fas" : "far"} fa-heart"></i>
              </button>
              <button class="card-action-circle" data-share="${tour.id}" title="Compartilhar roteiro" aria-label="Compartilhar roteiro">
                <i class="fas fa-share-nodes"></i>
              </button>
            </div>
            <span class="listing-card-four__price-pill">${tour.priceTag}</span>
          </div>
          <div class="listing-card-four__content">
            <div class="listing-card-four__rating">
              <span class="listing-card-four__stars" aria-label="5 estrelas">
                <i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i><i class="fas fa-star"></i>
              </span>
              <span>(${tour.reviewsLabel})</span>
            </div>
            <h3 class="listing-card-four__title" data-open-tour="${tour.id}">${tour.title}</h3>
            <div class="listing-card-four__location">
              <i class="fas fa-location-dot"></i>
              <span>${tour.shortLocation}</span>
            </div>
            <div class="listing-card-four__meta">
              <span><i class="far fa-clock"></i> ${tour.duration}</span>
              <span><i class="fas fa-car-side"></i> ${tour.stops.length} paradas</span>
            </div>
            <div class="listing-card-four__footer">
              <button class="card-detail-btn" data-open-tour="${tour.id}">Ver Roteiro</button>
              <a class="gotur-btn card-book-btn" href="${buildWhatsAppUrl(waMsg)}" target="_blank" rel="noopener">
                Reservar
                <span class="gotur-btn__icon"><i class="fas fa-angles-right"></i></span>
              </a>
            </div>
          </div>
        </article>`;
      })
      .join("");

    state.packageOffset = 0;
    requestAnimationFrame(updateCarouselTransform);
  }

  function setPackageFilter(cat) {
    state.activeCategory = cat;
    document.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.filter === cat);
    });
    renderPackages();
  }

  function initPackagesSection() {
    renderPackages();
    saveWishlist();

    document.querySelectorAll(".filter-pill").forEach((btn) => {
      btn.addEventListener("click", () => setPackageFilter(btn.dataset.filter));
    });

    document.getElementById("pkg-prev")?.addEventListener("click", () => {
      if (state.isGridMode) return;
      state.packageOffset -= 1;
      updateCarouselTransform();
    });

    document.getElementById("pkg-next")?.addEventListener("click", () => {
      if (state.isGridMode) return;
      const cards = document.querySelectorAll("#packages-track .listing-card-four").length;
      const maxOffset = Math.max(0, cards - getVisibleCardsCount());
      state.packageOffset = state.packageOffset >= maxOffset ? 0 : state.packageOffset + 1;
      updateCarouselTransform();
    });

    const toggleBtn = document.getElementById("toggle-grid-view");
    toggleBtn?.addEventListener("click", () => {
      state.isGridMode = !state.isGridMode;
      toggleBtn.innerHTML = state.isGridMode
        ? '<i class="fas fa-sliders"></i> Modo Carrossel'
        : '<i class="fas fa-grip"></i> Ver Todos os 13 em Grade';
      renderPackages();
    });

    const track = document.getElementById("packages-track");
    track?.addEventListener("click", (e) => {
      const wishBtn = e.target.closest("[data-wishlist]");
      if (wishBtn) {
        e.stopPropagation();
        const id = wishBtn.dataset.wishlist;
        if (state.wishlist.includes(id)) {
          state.wishlist = state.wishlist.filter((x) => x !== id);
          showToast("Roteiro removido dos favoritos.");
        } else {
          state.wishlist.push(id);
          showToast("Roteiro salvo nos seus favoritos!");
        }
        saveWishlist();
        renderPackages();
        return;
      }

      const shareBtn = e.target.closest("[data-share]");
      if (shareBtn) {
        e.stopPropagation();
        const tour = DATA.tours.find((t) => t.id === shareBtn.dataset.share);
        const shareText = `Confira o passeio ${tour?.title} com a Rota das Praias em Natal/RN!`;
        if (navigator.clipboard) {
          navigator.clipboard.writeText(`${shareText} ${window.location.href}`).catch(() => {});
        }
        showToast("Link do roteiro copiado para compartilhar!");
        return;
      }

      const openEl = e.target.closest("[data-open-tour]");
      if (openEl) {
        openTourModal(openEl.dataset.openTour);
      }
    });

    window.addEventListener("resize", updateCarouselTransform);
  }

  /* ------------------------------------------------------------------------
     9. Live Countdown Timer (.cta-two)
     ------------------------------------------------------------------------ */
  function initCountdown() {
    const daysEl = document.getElementById("cd-days");
    const hrsEl = document.getElementById("cd-hours");
    const minsEl = document.getElementById("cd-mins");
    const secsEl = document.getElementById("cd-secs");
    if (!daysEl) return;

    // Rolling 14-day seasonal booking window so it is always live and ticking
    const target = Date.now() + 14 * 24 * 60 * 60 * 1000 + 7 * 60 * 60 * 1000;

    function tick() {
      const diff = Math.max(0, target - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);

      daysEl.textContent = String(days).padStart(2, "0");
      hrsEl.textContent = String(hours).padStart(2, "0");
      minsEl.textContent = String(mins).padStart(2, "0");
      secsEl.textContent = String(secs).padStart(2, "0");
    }

    tick();
    setInterval(tick, 1000);
  }

  /* ------------------------------------------------------------------------
     10. Trending Destinations Interactive 4-Tab Showcase (.destination-three)
     ------------------------------------------------------------------------ */
  function initTrendingTabs() {
    const tabsWrap = document.getElementById("trending-tabs-list");
    const mainImg = document.getElementById("trending-main-img");
    const badge1 = document.getElementById("trending-badge-1");
    const badge2 = document.getElementById("trending-badge-2");
    const openBtn = document.getElementById("trending-open-btn");
    const thumbsWrap = document.getElementById("trending-thumbs");
    if (!tabsWrap || !mainImg) return;

    tabsWrap.innerHTML = DATA.trendingTabs
      .map(
        (tab, i) => `
      <button class="trending-tab-btn ${i === 0 ? "is-active" : ""}" data-tab-index="${i}">
        <div>
          <span class="trending-tab-btn__title">${tab.title}</span>
          <span class="trending-tab-btn__sub">${tab.subtitle}</span>
        </div>
        <span class="trending-tab-btn__arrow"><i class="fas fa-arrow-right"></i></span>
      </button>`
      )
      .join("");

    function activateTab(index) {
      state.trendingIndex = index;
      const tab = DATA.trendingTabs[index];

      tabsWrap.querySelectorAll(".trending-tab-btn").forEach((btn, i) => {
        btn.classList.toggle("is-active", i === index);
      });

      mainImg.style.opacity = "0.25";
      setTimeout(() => {
        mainImg.src = tab.mainImage;
        mainImg.alt = tab.title;
        mainImg.style.opacity = "1";
      }, 170);

      if (badge1) badge1.innerHTML = `<i class="fas fa-route"></i> ${tab.badgeTours}`;
      if (badge2) badge2.innerHTML = `<i class="fas fa-umbrella-beach"></i> ${tab.badgeExtra}`;
      if (openBtn) openBtn.dataset.tourId = tab.tourId;

      if (thumbsWrap) {
        thumbsWrap.innerHTML = tab.thumbs
          .map(
            (src, ti) => `
          <button class="trending-thumb ${ti === 0 ? "is-active" : ""}" data-thumb-src="${src}" aria-label="Foto ${ti + 1}">
            <img src="${src}" alt="${tab.title} foto ${ti + 1}" loading="lazy">
          </button>`
          )
          .join("");
      }
    }

    tabsWrap.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-tab-index]");
      if (btn) activateTab(Number(btn.dataset.tabIndex));
    });

    thumbsWrap?.addEventListener("click", (e) => {
      const thumb = e.target.closest("[data-thumb-src]");
      if (!thumb) return;
      thumbsWrap.querySelectorAll(".trending-thumb").forEach((el) => el.classList.remove("is-active"));
      thumb.classList.add("is-active");
      mainImg.style.opacity = "0.25";
      setTimeout(() => {
        mainImg.src = thumb.dataset.thumbSrc;
        mainImg.style.opacity = "1";
      }, 150);
    });

    openBtn?.addEventListener("click", () => {
      if (openBtn.dataset.tourId) openTourModal(openBtn.dataset.tourId);
    });

    activateTab(0);
  }

  /* ------------------------------------------------------------------------
     11. Testimonials Carousel
     ------------------------------------------------------------------------ */
  function initTestimonials() {
    const container = document.getElementById("testimonials-slides");
    const dotsWrap = document.getElementById("testimonials-dots");
    if (!container || !dotsWrap) return;

    container.innerHTML = DATA.testimonials
      .map(
        (t, idx) => `
      <div class="testimonial-card ${idx === 0 ? "is-active" : ""}">
        <div class="testimonial-card__stars">
          ${'<i class="fas fa-star"></i>'.repeat(t.rating)}
        </div>
        <p class="testimonial-card__quote">"${t.quote}"</p>
        <div class="testimonial-card__author">
          <div class="author-info">
            <div class="author-avatar">${t.initials}</div>
            <div>
              <h4>${t.name}</h4>
              <span>${t.role}</span>
            </div>
          </div>
          <div class="testimonial-quote-mark"><i class="fas fa-quote-right"></i></div>
        </div>
      </div>`
      )
      .join("");

    dotsWrap.innerHTML = DATA.testimonials
      .map(
        (_, idx) =>
          `<button class="testimonial-dot ${idx === 0 ? "is-active" : ""}" data-t-idx="${idx}" aria-label="Depoimento ${idx + 1}"></button>`
      )
      .join("");

    function showTestimonial(index) {
      const total = DATA.testimonials.length;
      state.testimonialIndex = (index + total) % total;
      container.querySelectorAll(".testimonial-card").forEach((c, i) => {
        c.classList.toggle("is-active", i === state.testimonialIndex);
      });
      dotsWrap.querySelectorAll(".testimonial-dot").forEach((d, i) => {
        d.classList.toggle("is-active", i === state.testimonialIndex);
      });
    }

    dotsWrap.addEventListener("click", (e) => {
      const dot = e.target.closest("[data-t-idx]");
      if (dot) {
        showTestimonial(Number(dot.dataset.tIdx));
        resetTestimonialTimer();
      }
    });

    document.getElementById("test-prev")?.addEventListener("click", () => {
      showTestimonial(state.testimonialIndex - 1);
      resetTestimonialTimer();
    });

    document.getElementById("test-next")?.addEventListener("click", () => {
      showTestimonial(state.testimonialIndex + 1);
      resetTestimonialTimer();
    });

    function resetTestimonialTimer() {
      clearInterval(state.testimonialTimer);
      state.testimonialTimer = setInterval(() => showTestimonial(state.testimonialIndex + 1), 6500);
    }

    resetTestimonialTimer();
  }

  /* ------------------------------------------------------------------------
     12. Blog & Dicas Section (Exact Gotur Asymmetric Grid + Upward Hover)
     ------------------------------------------------------------------------ */
  function renderBlogSection() {
    const featuredSlot = document.getElementById("blog-featured-slot");
    const stackSlot = document.getElementById("blog-stack-slot");
    if (!featuredSlot || !stackSlot) return;

    const featured = DATA.articles[0];
    const others = DATA.articles.slice(1);

    featuredSlot.innerHTML = `
      <article class="blog-two-card" data-article-id="${featured.id}" data-reveal="fadeInLeft">
        <div class="blog-two-card__image">
          <img src="${featured.image}" alt="${featured.title}" loading="lazy">
          <div class="blog-two-card__date">${featured.dateDay}<br><small>${featured.dateMonth}</small></div>
          <div class="blog-two-card__plus"><i class="fas fa-plus"></i></div>
        </div>
        <div class="blog-two-card__body">
          <div class="blog-two-card__meta">
            <span><i class="far fa-user"></i>${featured.author}</span>
            <span><i class="far fa-bookmark"></i>${featured.category}</span>
          </div>
          <h3 class="blog-two-card__title">${featured.title}</h3>
          <p class="blog-two-card__excerpt">${featured.excerpt}</p>
          <span class="blog-two-card__readmore">Ler dica completa <i class="fas fa-angles-right"></i></span>
        </div>
      </article>`;

    stackSlot.innerHTML = others
      .map(
        (art, idx) => `
      <article class="blog-two-card blog-two-card--horizontal" data-article-id="${art.id}" data-reveal="fadeInRight" data-delay="${idx * 140}">
        <div class="blog-two-card__image">
          <img src="${art.image}" alt="${art.title}" loading="lazy">
          <div class="blog-two-card__date">${art.dateDay}<br><small>${art.dateMonth}</small></div>
          <div class="blog-two-card__plus"><i class="fas fa-plus"></i></div>
        </div>
        <div class="blog-two-card__body">
          <div class="blog-two-card__meta">
            <span><i class="far fa-user"></i>${art.author}</span>
            <span><i class="far fa-bookmark"></i>${art.category}</span>
          </div>
          <h3 class="blog-two-card__title">${art.title}</h3>
          <p class="blog-two-card__excerpt">${art.excerpt}</p>
          <span class="blog-two-card__readmore">Ler dica completa <i class="fas fa-angles-right"></i></span>
        </div>
      </article>`
      )
      .join("");

    document.getElementById("dicas")?.addEventListener("click", (e) => {
      const card = e.target.closest("[data-article-id]");
      if (card) openArticleModal(card.dataset.articleId);
    });
  }

  /* ------------------------------------------------------------------------
     13. Modals: Tour Detail Modal, Article Reader, Video Preview & Search
     ------------------------------------------------------------------------ */
  function openModal(modalId) {
    const m = document.getElementById(modalId);
    if (!m) return;
    m.classList.add("is-open");
    document.body.classList.add("modal-open");
  }

  function closeAllModals() {
    document.querySelectorAll(".overlay-modal.is-open").forEach((m) => m.classList.remove("is-open"));
    document.getElementById("mobile-nav-drawer")?.classList.remove("is-open");
    document.body.classList.remove("modal-open");
  }

  function openTourModal(tourId) {
    const tour = DATA.tours.find((t) => t.id === tourId);
    if (!tour) return;

    const datePart = state.selectedDate ? ` para a data aproximada ${formatDateBR(state.selectedDate)}` : "";
    const waMsg = `Olá Maycsom! Vi o site da Rota das Praias e gostaria de reservar/consultar o roteiro "${tour.title}" para ${state.travelers} pessoa(s)${datePart}.`;

    const body = document.getElementById("tour-modal-content");
    if (!body) return;

    body.innerHTML = `
      <div class="tour-modal__hero">
        <img src="${tour.image}" alt="${tour.title}">
        <div class="tour-modal__hero-text">
          <div class="listing-card-four__badges" style="position:static;margin-bottom:6px;">
            <span class="card-badge card-badge--orange">${tour.badgePrimary}</span>
            <span class="card-badge card-badge--green">${tour.badgeSecondary}</span>
          </div>
          <h3>${tour.title}</h3>
        </div>
      </div>
      <div class="tour-modal__body">
        <div class="tour-modal__meta-bar">
          <span class="tour-meta-chip"><i class="fas fa-location-dot"></i> ${tour.shortLocation}</span>
          <span class="tour-meta-chip"><i class="far fa-clock"></i> ${tour.duration}</span>
          <span class="tour-meta-chip"><i class="fas fa-users"></i> ${tour.capacity}</span>
        </div>
        <p class="tour-modal__summary">${tour.summary}</p>
        <h4 class="tour-modal__stops-title"><i class="fas fa-map-marked-alt" style="color:var(--gotur-base);margin-right:8px;"></i>Paradas e Experiências do Roteiro</h4>
        <ul class="tour-stops-list">
          ${tour.stops.map((s) => `<li><i class="fas fa-circle-check"></i><span>${s}</span></li>`).join("")}
        </ul>
        <div class="tour-modal__note">
          <strong><i class="fas fa-circle-info"></i> Informações importantes:</strong> ${tour.notes}
        </div>
        <div class="tour-modal__actions">
          <button class="gotur-btn gotur-btn--outline" type="button" data-close-modal>Voltar aos Roteiros</button>
          <a class="gotur-btn" href="${buildWhatsAppUrl(waMsg)}" target="_blank" rel="noopener">
            <i class="fab fa-whatsapp"></i> Reservar no WhatsApp
            <span class="gotur-btn__icon"><i class="fas fa-angles-right"></i></span>
          </a>
        </div>
      </div>`;

    openModal("tour-detail-modal");
  }

  function openArticleModal(articleId) {
    const art = DATA.articles.find((a) => a.id === articleId);
    if (!art) return;

    const body = document.getElementById("tour-modal-content");
    if (!body) return;

    body.innerHTML = `
      <div class="tour-modal__hero">
        <img src="${art.image}" alt="${art.title}">
        <div class="tour-modal__hero-text">
          <span class="card-badge card-badge--orange">${art.category} · ${art.author}</span>
          <h3>${art.title}</h3>
        </div>
      </div>
      <div class="tour-modal__body">
        ${art.body.map((p) => `<p class="tour-modal__summary">${p}</p>`).join("")}
        <div class="tour-modal__actions">
          <button class="gotur-btn gotur-btn--outline" type="button" data-close-modal>Fechar</button>
          <button class="gotur-btn" type="button" id="article-related-tour-btn">
            Ver Roteiro Completo
            <span class="gotur-btn__icon"><i class="fas fa-angles-right"></i></span>
          </button>
        </div>
      </div>`;

    openModal("tour-detail-modal");

    document.getElementById("article-related-tour-btn")?.addEventListener("click", () => {
      openTourModal(art.relatedTourId);
    });
  }

  function initModalsAndSearch() {
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-close-modal]") || e.target.classList.contains("overlay-modal__backdrop")) {
        closeAllModals();
      }
      const footerTourBtn = e.target.closest("[data-footer-tour]");
      if (footerTourBtn) {
        e.preventDefault();
        openTourModal(footerTourBtn.dataset.footerTour);
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllModals();
    });

    // Search Popup
    const searchInput = document.getElementById("global-search-input");
    const searchResults = document.getElementById("global-search-results");

    document.querySelectorAll(".js-open-search").forEach((btn) => {
      btn.addEventListener("click", () => {
        openModal("search-popup-modal");
        setTimeout(() => searchInput?.focus(), 180);
      });
    });

    function runSearch(query) {
      if (!searchResults) return;
      const q = query.trim().toLowerCase();
      if (!q) {
        searchResults.classList.remove("has-items");
        searchResults.innerHTML = "";
        return;
      }

      const matches = DATA.tours.filter((t) => {
        const hay = `${t.title} ${t.shortLocation} ${t.summary} ${t.stops.join(" ")}`.toLowerCase();
        return hay.includes(q);
      });

      searchResults.classList.add("has-items");
      if (!matches.length) {
        searchResults.innerHTML = `<div style="padding:18px 20px;font-size:14px;color:var(--gotur-text);">Nenhum roteiro encontrado para "<strong>${query}</strong>". Tente Pipa, Buggy, Maracajaú, Aeroporto ou João Pessoa.</div>`;
        return;
      }

      searchResults.innerHTML = matches
        .map(
          (m) => `
        <button class="search-result-item" data-search-pick="${m.id}">
          <img src="${m.image}" alt="${m.title}">
          <div>
            <strong>${m.title}</strong>
            <span>${m.shortLocation} · ${m.duration}</span>
          </div>
        </button>`
        )
        .join("");
    }

    searchInput?.addEventListener("input", (e) => runSearch(e.target.value));
    searchResults?.addEventListener("click", (e) => {
      const item = e.target.closest("[data-search-pick]");
      if (!item) return;
      closeAllModals();
      openTourModal(item.dataset.searchPick);
    });

    // Video Showcase Button (About Section)
    document.getElementById("about-video-btn")?.addEventListener("click", () => {
      openModal("video-showcase-modal");
    });

    // Mobile Nav Drawer
    const drawer = document.getElementById("mobile-nav-drawer");
    document.querySelectorAll(".mobile-nav__toggler").forEach((btn) => {
      btn.addEventListener("click", () => {
        drawer?.classList.add("is-open");
        document.body.classList.add("modal-open");
      });
    });
    drawer?.querySelectorAll("a, .mobile-nav__overlay, .modal-close-btn").forEach((el) => {
      el.addEventListener("click", () => {
        drawer.classList.remove("is-open");
        document.body.classList.remove("modal-open");
      });
    });

    // Wishlist Header Button -> scroll to packages & notify
    document.querySelectorAll(".js-wishlist-header").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById("roteiros")?.scrollIntoView({ behavior: "smooth" });
        if (state.wishlist.length) {
          showToast(`Você tem ${state.wishlist.length} roteiro(s) salvo(s) nos favoritos!`);
        } else {
          showToast("Clique no coração de qualquer roteiro para salvar nos favoritos!");
        }
      });
    });

    // CTA Three Direct WhatsApp Route Builder Form
    document.getElementById("cta-whatsapp-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("cta-whatsapp-input");
      const val = input?.value.trim() || "Roteiro personalizado em Natal/RN";
      const msg = `Olá Maycsom! Quero montar meu roteiro privativo com a Rota das Praias. Interesse: ${val}`;
      window.open(buildWhatsAppUrl(msg), "_blank", "noopener");
      if (input) input.value = "";
      showToast("Abrindo conversa no WhatsApp com Maycsom!");
    });

    // Footer Quick Quote Form
    document.getElementById("footer-quote-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("footer-quote-input");
      const val = input?.value.trim() || "Passeios em Natal/RN";
      const msg = `Olá Maycsom! Vim pelo rodapé do site Rota das Praias e gostaria de orçamento para: ${val}`;
      window.open(buildWhatsAppUrl(msg), "_blank", "noopener");
      if (input) input.value = "";
      showToast("Redirecionando seu pedido para o WhatsApp!");
    });
  }

  /* ------------------------------------------------------------------------
     14. Scroll-Reveal (WOW.js Equivalent) & SplitText Animation Engine
     ------------------------------------------------------------------------ */
  function initScrollAnimations() {
    // Prepare SplitText titles
    document.querySelectorAll(".split-title").forEach((el) => {
      const nodes = Array.from(el.childNodes);
      el.innerHTML = "";
      let wordIndex = 0;

      nodes.forEach((node) => {
        if (node.nodeType === Node.TEXT_NODE) {
          node.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) {
              el.appendChild(document.createTextNode(part));
            } else {
              const span = document.createElement("span");
              span.className = "split-word";
              span.style.transitionDelay = `${wordIndex * 65}ms`;
              span.textContent = part;
              el.appendChild(span);
              wordIndex++;
            }
          });
        } else if (node.nodeType === Node.ELEMENT_NODE) {
          const clone = node.cloneNode(false);
          clone.classList.add("split-word");
          clone.style.transitionDelay = `${wordIndex * 65}ms`;
          clone.textContent = node.textContent;
          el.appendChild(clone);
          wordIndex++;
        }
      });
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const delay = Number(entry.target.dataset.delay || 0);
            setTimeout(() => {
              entry.target.classList.add("is-revealed");
            }, delay);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
    );

    document.querySelectorAll("[data-reveal], .split-title").forEach((el) => {
      observer.observe(el);
    });
  }

  /* ------------------------------------------------------------------------
     Bootstrap Everything
     ------------------------------------------------------------------------ */
  document.addEventListener("DOMContentLoaded", () => {
    initPreloader();
    initCustomCursor();
    initScrollChrome();
    initHeroSlider();
    initBannerForm();
    initLanguageSwitcher();
    renderPopularDestinations();
    initPackagesSection();
    initCountdown();
    initTrendingTabs();
    initTestimonials();
    renderBlogSection();
    initModalsAndSearch();
    initScrollAnimations();
  });
})();
