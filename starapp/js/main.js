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

  // Interactive Season & Action Preview (#demo)
  const demoStage = document.getElementById("starDemoStage");
  const demoCaption = document.getElementById("demoCaption");
  const demoParticleLayer = document.getElementById("starDemoParticles");
  const demoBubbleBoy = document.getElementById("demoBubbleBoy");
  const demoBubbleGirl = document.getElementById("demoBubbleGirl");
  const demoSeasonBadge = document.getElementById("demoSeasonBadge");
  const seasonTabs = document.querySelectorAll("[data-season-tab]");

  const SEASON_CONFIG = {
    spring: {
      badge: "🌸 봄 — 벚꽃 · 베이지 & 핑크 가디건",
      boyCoat: "#D4C0A6",
      girlCoat: "#F6BCCA",
      boyText: "오늘 날씨 좋다!",
      girlText: "같이 걸을까? ♥",
      particle: "🌸",
      caption: "봄 테마: 베이지·핑크 가디건과 리본 스타일에 맞춰 벚꽃잎이 은은하게 흩날리며 창 테두리 위를 산책합니다."
    },
    summer: {
      badge: "☀️ 여름 — 스카이 반팔셔츠 & 포니테일 원피스",
      boyCoat: "#8EBCE4",
      girlCoat: "#98C6EA",
      boyText: "잠깐 쉬어가자!",
      girlText: "시원한 커피 어때? ♥",
      particle: "✨",
      caption: "여름 테마: 산뜻한 반팔 셔츠와 포니테일 원피스 조합으로 작업 중 소소한 활력을 더해줍니다."
    },
    autumn: {
      badge: "🍂 가을 — 네이비 & 카멜 트렌치 코트",
      boyCoat: "#3A4A66",
      girlCoat: "#D6B290",
      boyText: "오늘도 수고했어",
      girlText: "토닥토닥 ♥",
      particle: "🍁",
      caption: "가을 테마: 클래식한 트렌치 코트 차림으로 낙엽이 떨어지는 창 위에서 만나 토닥이며 안아줍니다."
    },
    winter: {
      badge: "❄️ 겨울 — 코트 & 머플러 · 베레모 · 산타 에디션",
      boyCoat: "#444852",
      girlCoat: "#F6F0E8",
      boyText: "따뜻하게 입어!",
      girlText: "눈 온다 ♥",
      particle: "❄️",
      caption: "겨울 테마: 목도리·비니·베레모 차림과 눈송이 파티클, 그리고 스페셜 산타 에디션까지 자유롭게 조합할 수 있습니다."
    }
  };

  function applySeasonPreview(key) {
    const cfg = SEASON_CONFIG[key];
    if (!cfg) return;
    seasonTabs.forEach((t) => t.classList.toggle("active", t.getAttribute("data-season-tab") === key));
    if (demoStage) {
      demoStage.style.setProperty("--boy-coat", cfg.boyCoat);
      demoStage.style.setProperty("--girl-coat", cfg.girlCoat);
      demoStage.setAttribute("data-season", key);
    }
    if (demoSeasonBadge) demoSeasonBadge.textContent = cfg.badge;
    if (demoBubbleBoy) demoBubbleBoy.textContent = cfg.boyText;
    if (demoBubbleGirl) demoBubbleGirl.textContent = cfg.girlText;
    if (demoCaption) demoCaption.textContent = cfg.caption;
    if (demoParticleLayer) {
      demoParticleLayer.querySelectorAll(".sa-particle").forEach((p) => {
        p.textContent = cfg.particle;
      });
    }
  }

  seasonTabs.forEach((tab) => {
    tab.addEventListener("click", () => applySeasonPreview(tab.getAttribute("data-season-tab")));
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
