/* ==========================================================================
   Quad Explorer — Landing Page Interactive Script
   ========================================================================== */

(() => {
  const htmlEl = document.documentElement;
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const navDrawer = document.getElementById("navDrawer");
  const heroScreenImg = document.getElementById("heroScreenImg");
  const heroFigure = heroScreenImg?.closest(".hero-screenshot-card");
  const toastEl = document.getElementById("toast");

  let releaseMeta = {
    version: "1.0.6",
    releaseDate: "2026-12-08",
    downloadUrl: "https://github.com/ykapplab/quad-explorer/releases/download/v1.0.6/QuadExplorerSetup-1.0.6.exe",
    fileName: "QuadExplorerSetup-1.0.6.exe",
    fileSizeBytes: 52180598,
    sha256: "543641408c56b4feb80dde28a26e6b851671e3a92608ac6e1bddf9e8392794d9"
  };

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toastEl.classList.remove("show"), 2400);
  }

  // Theme Toggle + Sync Hero Real Screenshot
  function syncHeroScreenshot() {
    if (!heroScreenImg) return;
    const isLight = htmlEl.getAttribute("data-theme") === "light";
    const src = isLight ? "assets/images/screen-quad-light.png" : "assets/images/screen-quad-dark.png";
    const cap = isLight
      ? "Quad Explorer 실제 실행 화면 — 4분할 라이트 모드"
      : "Quad Explorer 실제 실행 화면 — 4분할 다크 모드";
    heroScreenImg.src = src;
    if (heroFigure) {
      heroFigure.setAttribute("data-lightbox-src", src);
      heroFigure.setAttribute("data-lightbox-caption", cap);
    }
  }

  function updateThemeIcon() {
    if (!themeToggleBtn) return;
    const isDark = htmlEl.getAttribute("data-theme") !== "light";
    themeToggleBtn.setAttribute("aria-label", isDark ? "라이트 모드로 전환" : "다크 모드로 전환");
    themeToggleBtn.innerHTML = isDark
      ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`
      : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>`;
  }

  if (themeToggleBtn) {
    updateThemeIcon();
    syncHeroScreenshot();
    themeToggleBtn.addEventListener("click", () => {
      const next = htmlEl.getAttribute("data-theme") === "light" ? "dark" : "light";
      htmlEl.setAttribute("data-theme", next);
      updateThemeIcon();
      syncHeroScreenshot();
    });
  }

  // Mobile Menu Drawer
  if (mobileMenuBtn && navDrawer) {
    mobileMenuBtn.addEventListener("click", () => {
      const isOpen = navDrawer.classList.toggle("open");
      mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
    });
    navDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navDrawer.classList.remove("open");
        mobileMenuBtn.setAttribute("aria-expanded", "false");
      });
    });
  }

  // Scroll Reveal
  const revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("visible"));
  }

  // Real Screen Showcase Tabs (#demo)
  const showcaseImg = document.getElementById("showcaseScreenImg");
  const showcaseTrigger = document.getElementById("showcaseTrigger");
  const demoCaption = document.getElementById("demoCaption");
  const screenTabs = document.querySelectorAll("[data-screen-tab]");

  screenTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const src = tab.getAttribute("data-src");
      const caption = tab.getAttribute("data-caption") || "";

      screenTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");

      if (showcaseImg && src) showcaseImg.src = src;
      if (showcaseTrigger && src) {
        showcaseTrigger.setAttribute("data-lightbox-src", src);
        showcaseTrigger.setAttribute("data-lightbox-caption", caption);
      }
      if (demoCaption) demoCaption.textContent = caption;
    });
  });

  // Lightbox Viewer
  const lightbox = document.getElementById("screenLightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxCloseBtn = document.getElementById("lightboxCloseBtn");
  const openCurrentLightboxBtn = document.getElementById("openCurrentLightboxBtn");

  function openLightbox(src, caption) {
    if (!lightbox || !lightboxImg || !src) return;
    lightboxImg.src = src;
    if (lightboxCaption) lightboxCaption.textContent = caption || "";
    lightbox.classList.add("open");
    lightbox.setAttribute("aria-hidden", "false");
  }

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("open");
    lightbox.setAttribute("aria-hidden", "true");
  }

  document.querySelectorAll(".zoomable-screen").forEach((el) => {
    el.addEventListener("click", () => {
      openLightbox(el.getAttribute("data-lightbox-src"), el.getAttribute("data-lightbox-caption"));
    });
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openLightbox(el.getAttribute("data-lightbox-src"), el.getAttribute("data-lightbox-caption"));
      }
    });
  });

  if (openCurrentLightboxBtn && showcaseTrigger) {
    openCurrentLightboxBtn.addEventListener("click", () => {
      openLightbox(
        showcaseTrigger.getAttribute("data-lightbox-src"),
        showcaseTrigger.getAttribute("data-lightbox-caption")
      );
    });
  }

  if (lightboxCloseBtn) lightboxCloseBtn.addEventListener("click", closeLightbox);
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }

  // FAQ Accordion
  document.querySelectorAll(".faq-question").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const answer = item?.querySelector(".faq-answer");
      if (!item || !answer) return;

      const isOpen = item.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(isOpen));
      answer.style.maxHeight = isOpen ? `${answer.scrollHeight + 20}px` : "0px";
    });
  });

  // Download Modal & version.json loader
  const downloadModal = document.getElementById("downloadModal");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalVersionEl = document.getElementById("modalVersion");
  const modalFileNameEl = document.getElementById("modalFileName");
  const modalFileSizeEl = document.getElementById("modalFileSize");
  const modalShaEl = document.getElementById("modalSha256");
  const modalDirectBtn = document.getElementById("modalDirectDownloadBtn");
  const copyShaBtn = document.getElementById("copyShaBtn");
  const copyEmailBtn = document.getElementById("copyEmailBtn");

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return "약 48.8 MB";
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function syncModalMetadata() {
    const verLabel = `v${releaseMeta.version}`;
    const fileLabel = releaseMeta.fileName || `QuadExplorerSetup-${releaseMeta.version}.exe`;

    document.querySelectorAll(".qe-ver").forEach((el) => {
      el.textContent = verLabel;
    });
    document.querySelectorAll(".qe-filename").forEach((el) => {
      el.textContent = fileLabel;
    });

    if (modalVersionEl) modalVersionEl.textContent = `${verLabel} (${releaseMeta.releaseDate})`;
    if (modalFileNameEl) modalFileNameEl.textContent = fileLabel;
    if (modalFileSizeEl) modalFileSizeEl.textContent = formatBytes(releaseMeta.fileSizeBytes);
    if (modalShaEl) modalShaEl.textContent = releaseMeta.sha256 || "배포 패키지 준비 중";

    if (modalDirectBtn) {
      if (releaseMeta.downloadUrl) {
        modalDirectBtn.href = releaseMeta.downloadUrl;
        modalDirectBtn.style.display = "inline-flex";
      } else {
        modalDirectBtn.style.display = "none";
      }
    }
  }

  function openDownloadModal() {
    if (releaseMeta.downloadUrl) {
      window.open(releaseMeta.downloadUrl, "_blank", "noopener,noreferrer");
      return;
    }
    syncModalMetadata();
    if (downloadModal) {
      downloadModal.classList.add("open");
      downloadModal.setAttribute("aria-hidden", "false");
    }
  }

  function closeDownloadModal() {
    if (!downloadModal) return;
    downloadModal.classList.remove("open");
    downloadModal.setAttribute("aria-hidden", "true");
  }

  document.querySelectorAll("[data-download-cta]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openDownloadModal();
    });
  });

  if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeDownloadModal);
  if (downloadModal) {
    downloadModal.addEventListener("click", (e) => {
      if (e.target === downloadModal) closeDownloadModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeDownloadModal();
      closeLightbox();
    }
  });

  if (copyShaBtn) {
    copyShaBtn.addEventListener("click", async () => {
      if (!releaseMeta.sha256) return;
      try {
        await navigator.clipboard.writeText(releaseMeta.sha256);
        showToast("SHA-256 체크섬을 복사했습니다.");
      } catch {
        showToast("체크섬 복사에 실패했습니다.");
      }
    });
  }

  if (copyEmailBtn) {
    copyEmailBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText("ykapp.lab@gmail.com");
        showToast("이메일 주소(ykapp.lab@gmail.com)를 복사했습니다.");
      } catch {
        showToast("이메일 복사에 실패했습니다.");
      }
    });
  }

  fetch("version.json", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data && data.version) {
        releaseMeta = { ...releaseMeta, ...data };
        syncModalMetadata();
      }
    })
    .catch(() => {
      syncModalMetadata();
    });

  const yearEl = document.getElementById("currentYear");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
