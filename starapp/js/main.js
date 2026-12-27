/* ==========================================================================
   StarApp — Landing Page Interactive Script & Auto-Updating Release Resolver
   ========================================================================== */

(() => {
  const htmlEl = document.documentElement;
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const navDrawer = document.getElementById("navDrawer");
  const toastEl = document.getElementById("toast");

  const GITHUB_LATEST_API = "https://api.github.com/repos/ykapplab/StarApp/releases/latest";

  let releaseMeta = {
    version: "1.1.1",
    releaseDate: "2026-12-27",
    downloadUrl: "https://github.com/ykapplab/StarApp/releases/download/v1.1.1/StarAppSetup-v1.1.1.exe",
    fileName: "StarAppSetup-v1.1.1.exe",
    fileSizeBytes: 66783520,
    sha256: "c889fa19033cf990a2b261099b4138ba06e4cc4480740e13723064e06b39e154"
  };

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toastEl.classList.remove("show"), 2400);
  }

  function compareSemver(a, b) {
    const pa = String(a || "0.0.0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
    const pb = String(b || "0.0.0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
    }
    return 0;
  }

  // Theme Toggle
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
    themeToggleBtn.addEventListener("click", () => {
      const next = htmlEl.getAttribute("data-theme") === "light" ? "dark" : "light";
      htmlEl.setAttribute("data-theme", next);
      updateThemeIcon();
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

  // Real App Screenshot Tabs & Lightbox (#demo + Hero)
  const showcaseImg = document.getElementById("showcaseScreenImg");
  const showcaseTrigger = document.getElementById("showcaseTrigger");
  const demoCaption = document.getElementById("demoCaption");
  const screenTabs = document.querySelectorAll("[data-screen-tab]");
  const openCurrentLightboxBtn = document.getElementById("openCurrentLightboxBtn");

  const lightbox = document.getElementById("screenLightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCaption = document.getElementById("lightboxCaption");
  const lightboxCloseBtn = document.getElementById("lightboxCloseBtn");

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

  screenTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const src = tab.getAttribute("data-src") || "";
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

  document.querySelectorAll(".zoomable-screen").forEach((el) => {
    const trigger = () => {
      openLightbox(
        el.getAttribute("data-lightbox-src"),
        el.getAttribute("data-lightbox-caption")
      );
    };
    el.addEventListener("click", trigger);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        trigger();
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
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });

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

  // Download Modal & Auto-Updating Release Resolver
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
    if (!bytes || bytes <= 0) return "약 63.7 MB";
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function syncModalMetadata() {
    const verLabel = `v${releaseMeta.version}`;
    const fileLabel = releaseMeta.fileName || `StarAppSetup-v${releaseMeta.version}.exe`;

    document.querySelectorAll(".sa-ver").forEach((el) => {
      el.textContent = verLabel;
    });
    document.querySelectorAll(".sa-filename").forEach((el) => {
      el.textContent = fileLabel;
    });

    if (modalVersionEl) modalVersionEl.textContent = `${verLabel} (${releaseMeta.releaseDate})`;
    if (modalFileNameEl) modalFileNameEl.textContent = fileLabel;
    if (modalFileSizeEl) modalFileSizeEl.textContent = formatBytes(releaseMeta.fileSizeBytes);
    if (modalShaEl) modalShaEl.textContent = releaseMeta.sha256 || "GitHub Releases 공식 배포본";

    if (modalDirectBtn && releaseMeta.downloadUrl) {
      modalDirectBtn.href = releaseMeta.downloadUrl;
      modalDirectBtn.style.display = "inline-flex";
    }
  }

  function openDownloadAction() {
    syncModalMetadata();
    if (releaseMeta.downloadUrl) {
      window.open(releaseMeta.downloadUrl, "_blank", "noopener,noreferrer");
      return;
    }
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
      openDownloadAction();
    });
  });

  document.querySelectorAll("[data-open-modal]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      syncModalMetadata();
      if (downloadModal) {
        downloadModal.classList.add("open");
        downloadModal.setAttribute("aria-hidden", "false");
      }
    });
  });

  if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeDownloadModal);
  if (downloadModal) {
    downloadModal.addEventListener("click", (e) => {
      if (e.target === downloadModal) closeDownloadModal();
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeDownloadModal();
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

  // 1) Load local version.json, then 2) Auto-resolve latest Setup .exe from GitHub Releases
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
    })
    .finally(() => {
      fetch(GITHUB_LATEST_API, { headers: { Accept: "application/vnd.github+json" } })
        .then((res) => (res.ok ? res.json() : null))
        .then((gh) => {
          if (!gh || !gh.tag_name || !Array.isArray(gh.assets)) return;
          const ghVer = String(gh.tag_name).replace(/^v/i, "");
          const setupAsset =
            gh.assets.find((a) => /setup.*\.exe$/i.test(a.name)) ||
            gh.assets.find((a) => /\.exe$/i.test(a.name));
          if (!setupAsset) return;
          if (compareSemver(ghVer, releaseMeta.version) > 0) {
            releaseMeta = {
              ...releaseMeta,
              version: ghVer,
              releaseDate: gh.published_at ? String(gh.published_at).slice(0, 10) : releaseMeta.releaseDate,
              downloadUrl: setupAsset.browser_download_url,
              fileName: setupAsset.name,
              fileSizeBytes: setupAsset.size || releaseMeta.fileSizeBytes,
              sha256: ""
            };
            syncModalMetadata();
          }
        })
        .catch(() => {});
    });

  const yearEl = document.getElementById("currentYear");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
