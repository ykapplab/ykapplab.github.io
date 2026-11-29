/* ==========================================================================
   Quad Explorer — Landing Page Interactive Script
   ========================================================================== */

(() => {
  const htmlEl = document.documentElement;
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const navDrawer = document.getElementById("navDrawer");
  const toastEl = document.getElementById("toast");

  let releaseMeta = {
    version: "1.0.0",
    releaseDate: "2026-11-29",
    downloadUrl: "",
    fileName: "QuadExplorerSetup-1.0.0.exe",
    fileSizeBytes: 0,
    sha256: ""
  };

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toastEl.classList.remove("show"), 2400);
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

  // Interactive Split-Layout Demo
  const demoGrid = document.getElementById("demoCanvasGrid");
  const demoCaption = document.getElementById("demoCaption");
  const demoPanes = [
    document.getElementById("demoPane1"),
    document.getElementById("demoPane2"),
    document.getElementById("demoPane3"),
    document.getElementById("demoPane4")
  ];
  const modeDescriptions = {
    "mode-2v": "2분할 (좌우): 넓은 두 화면을 나란히 배치해 폴더 간 비교·복사에 최적화됩니다.",
    "mode-2h": "2분할 (상하): 위/아래 넓은 가로 폭으로 긴 파일명이나 날짜·용량 컬럼을 한눈에 확인합니다.",
    "mode-4h": "4분할 (가로 독립): 상단과 하단의 좌우 비율을 각각 독립적으로 드래그해 조절합니다.",
    "mode-4v": "4분할 (세로 독립): 좌측과 우측의 상하 높이를 각각 독립적으로 조절합니다.",
    "mode-4cross": "4분할 (십자 연동): 중앙 십자 핸들을 드래그해 4개 창 크기를 동시에 균형 조절합니다."
  };

  function setDemoMode(modeClass) {
    if (!demoGrid) return;
    demoGrid.classList.remove("mode-2v", "mode-2h", "mode-4h", "mode-4v", "mode-4cross");
    demoGrid.classList.add(modeClass);

    const isDual = modeClass === "mode-2v" || modeClass === "mode-2h";
    if (demoPanes[2]) demoPanes[2].style.display = isDual ? "none" : "flex";
    if (demoPanes[3]) demoPanes[3].style.display = isDual ? "none" : "flex";

    document.querySelectorAll("[data-demo-mode]").forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute("data-demo-mode") === modeClass);
    });
    if (demoCaption && modeDescriptions[modeClass]) {
      demoCaption.textContent = modeDescriptions[modeClass];
    }
  }

  document.querySelectorAll("[data-demo-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      setDemoMode(btn.getAttribute("data-demo-mode"));
    });
  });

  const demoResetBtn = document.getElementById("demoResetBtn");
  if (demoResetBtn && demoGrid) {
    demoResetBtn.addEventListener("click", () => {
      setDemoMode("mode-4cross");
      showToast("1:1:1:1 균등 분할 상태로 리셋했습니다.");
    });
  }

  const demoThemeBtn = document.getElementById("demoPreviewThemeBtn");
  if (demoThemeBtn && demoGrid) {
    demoThemeBtn.addEventListener("click", () => {
      const isLight = demoGrid.classList.toggle("preview-light");
      demoThemeBtn.textContent = isLight ? "미리보기: 라이트" : "미리보기: 다크";
    });
  }

  document.querySelectorAll(".demo-pin-btn").forEach((pinBtn) => {
    pinBtn.addEventListener("click", () => {
      const pinned = pinBtn.classList.toggle("pinned");
      pinBtn.textContent = pinned ? "📌 고정됨" : "📌 주소 고정";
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
    if (modalVersionEl) modalVersionEl.textContent = `v${releaseMeta.version} (${releaseMeta.releaseDate})`;
    if (modalFileNameEl) modalFileNameEl.textContent = releaseMeta.fileName || "QuadExplorerSetup-1.0.0.exe";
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
