/* ==========================================================================
   NaViewer — Landing Page Interactive Script & Auto-Updating Release Resolver
   ========================================================================== */

(() => {
  const htmlEl = document.documentElement;
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const navDrawer = document.getElementById("navDrawer");
  const toastEl = document.getElementById("toast");

  const GITHUB_LATEST_API = "https://api.github.com/repos/ykapplab/NaViewer/releases/latest";

  let releaseMeta = {
    version: "1.1.6",
    releaseDate: "2026-12-31",
    downloadUrl: "https://github.com/ykapplab/NaViewer/releases/download/v1.1.6/NaViewer-1.1.6-setup.exe",
    fileName: "NaViewer-1.1.6-setup.exe",
    fileSizeBytes: 95627602,
    sha256: "b71f978f896922411743a39c69964d6d48d4a20bf2940dacee3ab6287613b7c2"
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

  // Interactive 3-Pane Showcase (#demo)
  const demoPanes = document.getElementById("demoPanes");
  const demoExifPane = document.getElementById("demoExifPane");
  const demoViewerSingle = document.getElementById("demoViewerSingle");
  const demoViewerCompare = document.getElementById("demoViewerCompare");
  const demoViewerTitle = document.getElementById("demoViewerTitle");
  const demoViewerMeta = document.getElementById("demoViewerMeta");
  const demoCaption = document.getElementById("demoCaption");
  const demoModeTabs = document.querySelectorAll("[data-demo-mode]");
  const demoThumbs = document.querySelectorAll("[data-thumb-id]");

  const SAMPLE_MEDIA = {
    sunset: {
      name: "IMG_4821_Jeju_Sunset.jpg",
      meta: "6000 × 4000 · 8.4 MB · Sony A7 IV · ★5",
      bg: "url('assets/images/sample-jeju-sunset.jpg') center / cover no-repeat",
      exif: { camera: "ILCE-7M4", lens: "FE 35mm F1.4 GM", exposure: "f/2.0 · 1/1000s · ISO 100", date: "2026-11-18 17:42" }
    },
    forest: {
      name: "DSC_1094_Hallasan_Mist.jpg",
      meta: "5472 × 3648 · 6.9 MB · Canon R6 II · ★4",
      bg: "url('assets/images/sample-hallasan.jpg') center / cover no-repeat",
      exif: { camera: "EOS R6m2", lens: "RF 24-70mm F2.8L", exposure: "f/4.0 · 1/250s · ISO 400", date: "2026-11-19 08:15" }
    },
    video: {
      name: "MOV_2026_Night_Drive.mp4",
      meta: "3840 × 2160 (4K 60fps) · 142.8 MB · Range Stream",
      bg: "url('assets/images/sample-night-drive.jpg') center / cover no-repeat",
      exif: { camera: "iPhone 16 Pro", lens: "24mm Main · HEVC", exposure: "4K 60fps · 00:48", date: "2026-11-20 21:05" }
    },
    cafe: {
      name: "IMG_5012_Drip_Coffee.jpg",
      meta: "4032 × 3024 · 4.2 MB · Fujifilm X-T5 · ★5",
      bg: "url('assets/images/sample-drip-coffee.jpg') center / cover no-repeat",
      exif: { camera: "X-T5", lens: "XF 23mm F1.4 R LM", exposure: "f/1.8 · 1/125s · ISO 320", date: "2026-11-21 10:30" }
    }
  };

  function selectThumb(id) {
    const item = SAMPLE_MEDIA[id];
    if (!item) return;
    demoThumbs.forEach((el) => el.classList.toggle("selected", el.getAttribute("data-thumb-id") === id));
    if (demoViewerSingle) demoViewerSingle.style.background = item.bg;
    if (demoViewerTitle) demoViewerTitle.textContent = item.name;
    if (demoViewerMeta) demoViewerMeta.textContent = item.meta;

    const exCam = document.getElementById("exCamera");
    const exLens = document.getElementById("exLens");
    const exExp = document.getElementById("exExposure");
    const exDate = document.getElementById("exDate");
    if (exCam) exCam.textContent = item.exif.camera;
    if (exLens) exLens.textContent = item.exif.lens;
    if (exExp) exExp.textContent = item.exif.exposure;
    if (exDate) exDate.textContent = item.exif.date;
  }

  demoThumbs.forEach((el) => {
    el.addEventListener("click", () => selectThumb(el.getAttribute("data-thumb-id")));
  });

  demoModeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const mode = tab.getAttribute("data-demo-mode");
      const caption = tab.getAttribute("data-caption") || "";
      demoModeTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");

      if (demoPanes) demoPanes.classList.toggle("with-exif", mode === "exif");
      if (demoExifPane) demoExifPane.style.display = mode === "exif" ? "flex" : "none";
      if (demoViewerSingle) demoViewerSingle.style.display = mode === "compare" ? "none" : "flex";
      if (demoViewerCompare) demoViewerCompare.style.display = mode === "compare" ? "grid" : "none";
      if (demoCaption) demoCaption.textContent = caption;
    });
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
    if (!bytes || bytes <= 0) return "약 91.2 MB";
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function syncModalMetadata() {
    const verLabel = `v${releaseMeta.version}`;
    const fileLabel = releaseMeta.fileName || `NaViewer-${releaseMeta.version}-setup.exe`;

    document.querySelectorAll(".nv-ver").forEach((el) => {
      el.textContent = verLabel;
    });
    document.querySelectorAll(".nv-filename").forEach((el) => {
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

  function openDownloadModal() {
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
      openDownloadModal();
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

  // 1) Load local version.json first, then 2) Auto-check GitHub Releases API for newer .exe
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
            gh.assets.find((a) => /setup\.exe$/i.test(a.name)) ||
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
