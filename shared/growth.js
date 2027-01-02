/**
 * YK App Lab — 통합 그로스(Analytics · UTM · Cross-Promotion · Sponsor) 모듈
 * =========================================================================
 * 사용법:
 *   각 페이지 </body> 직전에 아래 한 줄만 추가하세요.
 *   <script src="../shared/growth.js" data-app="sodam-calendar" defer></script>
 *
 * 설정 방법:
 *   아래 YKAPPLAB_GROWTH_CONFIG 에 GA4 측정 ID, Microsoft Clarity ID,
 *   후원 링크(Buy Me a Coffee / 토스 / 카카오페이 등)를 입력하면 전 페이지에 즉시 반영됩니다.
 */
(function () {
  "use strict";

  const CONFIG = Object.assign(
    {
      ga4Id: "G-B9PM1Z79FM", // Google Analytics 4 측정 ID (YK App Lab Portal)
      clarityId: "zo52fcjaqs", // Microsoft Clarity 프로젝트 ID (YK App Lab)
      sponsorUrl: "https://buymeacoffee.com/ykapplab", // Buy Me a Coffee 공식 후원 페이지
      sponsorLabel: "개발자 커피 한 잔 후원하기",
    },
    window.YKAPPLAB_GROWTH_CONFIG || {}
  );

  // 현재 스크립트 태그에서 data-app 및 상대 경로(basePath) 자동 계산
  const currentScript =
    document.currentScript ||
    document.querySelector('script[src*="shared/growth.js"]');
  const currentApp = (currentScript && currentScript.getAttribute("data-app")) || "portal";
  const scriptSrc = (currentScript && currentScript.getAttribute("src")) || "./shared/growth.js";
  const basePath = scriptSrc.replace(/shared\/growth\.js(\?.*)?$/, "") || "./";

  // -------------------------------------------------------------------------
  // 1. 앱 포트폴리오 & 연관 추천 매핑 (Cross-Promotion)
  // -------------------------------------------------------------------------
  const APPS = {
    "sodam-calendar": {
      id: "sodam-calendar",
      name: "소담달력",
      sub: "음력 · 24절기 · 손없는 날 · 큰글씨 위젯",
      badge: "Android · 인기",
      path: "sodam-calendar/",
      icon: "icons/sodam.png",
      toolPath: "sodam-calendar/sonless-day.html",
      toolLabel: "손없는 날 조회기",
    },
    dripmate: {
      id: "dripmate",
      name: "드립메이트",
      sub: "핸드드립 커피 타이머 & 황금 비율 레시피",
      badge: "Android · 홈카페",
      path: "dripmate/",
      icon: "icons/dripmate.png",
      toolPath: "dripmate/calculator.html",
      toolLabel: "드립 비율 계산기",
    },
    PosiEcho: {
      id: "PosiEcho",
      name: "긍정메아리",
      sub: "매일 3분 소리 내어 읽는 긍정확언 루틴",
      badge: "Android · 웹체험",
      path: "PosiEcho/",
      icon: "icons/posiecho.png",
      toolPath: "PosiEcho/app.html",
      toolLabel: "웹 바로 체험",
    },
    chalna: {
      id: "chalna",
      name: "찰나 (CHALNA)",
      sub: "원터치 타임로그 · 지도 동선 · 습관 잔디",
      badge: "Android · 추천",
      path: "chalna/",
      icon: "icons/chalna.png",
    },
    campfire: {
      id: "campfire",
      name: "마음을 태우는 숲",
      sub: "감정 소각 힐링 모닥불 ASMR · 한/영/일",
      badge: "Android · 힐링",
      path: "campfire/",
      icon: "icons/campfire.png",
    },
    run3d: {
      id: "run3d",
      name: "RUN 3D",
      sub: "3D 입체 지형 러닝 트래커 & 오운완 리플레이",
      badge: "Android · NEW",
      path: "run3d/",
      icon: "icons/run3d.png",
    },
    "quad-explorer": {
      id: "quad-explorer",
      name: "Quad Explorer",
      sub: "Windows 2·4분할 파일 탐색기 · NAS 지원",
      badge: "Windows · 무료",
      path: "quad-explorer/",
      icon: "icons/quad-explorer.png",
    },
    breakmate: {
      id: "breakmate",
      name: "BreakMate",
      sub: "캐릭터가 걸어 나와 쉬는 시간을 챙겨주는 휴식 알림",
      badge: "Windows · 무료",
      path: "breakmate/",
      icon: "icons/breakmate.png",
    },
  };

  // 앱별 맥락에 맞는 연관 추천 3종
  const RECOMMENDATIONS = {
    "sodam-calendar": ["chalna", "PosiEcho", "breakmate"],
    dripmate: ["campfire", "sodam-calendar", "PosiEcho"],
    PosiEcho: ["campfire", "chalna", "sodam-calendar"],
    chalna: ["sodam-calendar", "run3d", "breakmate"],
    campfire: ["PosiEcho", "dripmate", "run3d"],
    run3d: ["chalna", "campfire", "sodam-calendar"],
    "quad-explorer": ["breakmate", "chalna", "sodam-calendar"],
    breakmate: ["quad-explorer", "chalna", "PosiEcho"],
  };

  // -------------------------------------------------------------------------
  // 2. GA4 & Microsoft Clarity 자동 로더
  // -------------------------------------------------------------------------
  function trackEvent(eventName, params) {
    if (typeof window.gtag === "function") {
      window.gtag("event", eventName, Object.assign({ app_context: currentApp }, params || {}));
    }
  }
  window.ykTrackEvent = trackEvent;

  function initAnalytics() {
    if (CONFIG.ga4Id && /^G-[A-Z0-9]+$/i.test(CONFIG.ga4Id)) {
      const s = document.createElement("script");
      s.async = true;
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(CONFIG.ga4Id);
      document.head.appendChild(s);

      window.dataLayer = window.dataLayer || [];
      window.gtag = function () {
        window.dataLayer.push(arguments);
      };
      window.gtag("js", new Date());
      window.gtag("config", CONFIG.ga4Id, {
        page_path: window.location.pathname,
        content_group: currentApp,
      });
    }

    if (CONFIG.clarityId && CONFIG.clarityId.trim().length > 3) {
      (function (c, l, a, r, i, t, y) {
        c[a] =
          c[a] ||
          function () {
            (c[a].q = c[a].q || []).push(arguments);
          };
        t = l.createElement(r);
        t.async = 1;
        t.src = "https://www.clarity.ms/tag/" + i;
        y = l.getElementsByTagName(r)[0];
        y.parentNode.insertBefore(t, y);
      })(window, document, "clarity", "script", CONFIG.clarityId.trim());
    }
  }

  // -------------------------------------------------------------------------
  // 3. Google Play UTM 자동 태깅 & 전환 클릭 이벤트 계측
  // -------------------------------------------------------------------------
  function enhanceOutboundLinks() {
    const links = document.querySelectorAll("a[href]");
    links.forEach(function (a) {
      const href = a.getAttribute("href") || "";

      // Google Play 앱 링크에 referrer UTM 자동 부착
      if (href.indexOf("play.google.com/store/apps/details") !== -1) {
        if (href.indexOf("referrer=") === -1) {
          const sep = href.indexOf("?") === -1 ? "?" : "&";
          const utm = encodeURIComponent(
            "utm_source=ykapplab_web&utm_medium=landing&utm_campaign=" + currentApp
          );
          a.setAttribute("href", href + sep + "referrer=" + utm);
        }
        a.addEventListener("click", function () {
          trackEvent("store_click", {
            destination: a.getAttribute("href"),
            link_text: (a.textContent || "").trim().slice(0, 60),
          });
        });
      }
    });

    // Windows 다운로드 버튼 등 클릭 추적
    document.querySelectorAll("[data-download-cta]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        trackEvent("download_click", {
          app_id: currentApp,
          label: (btn.textContent || "").trim().slice(0, 60),
        });
      });
    });
  }

  // -------------------------------------------------------------------------
  // 4. 다크/라이트 배경 자동 감지
  // -------------------------------------------------------------------------
  function isDarkPage() {
    const html = document.documentElement;
    if (html.getAttribute("data-theme") === "dark" || html.classList.contains("dark")) {
      return true;
    }
    try {
      const bg = window.getComputedStyle(document.body).backgroundColor;
      const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (m) {
        const r = Number(m[1]),
          g = Number(m[2]),
          b = Number(m[3]);
        const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
        return luminance < 0.45;
      }
    } catch (e) {}
    return false;
  }

  // -------------------------------------------------------------------------
  // 5. 서브앱 공통 크로스 프로모션 섹션 렌더링 (한/영 자동 대응)
  // -------------------------------------------------------------------------
  const EN_APPS = {
    "quad-explorer": {
      id: "quad-explorer",
      name: "Quad Explorer",
      sub: "2-Pane & 4-Pane Windows file manager with NAS support",
      badge: "Windows · Free",
      path: "en/quad-explorer.html",
      icon: "icons/quad-explorer.png",
    },
    breakmate: {
      id: "breakmate",
      name: "BreakMate",
      sub: "Gentle character break timer for Windows (100% local)",
      badge: "Windows · Free",
      path: "en/breakmate.html",
      icon: "icons/breakmate.png",
    },
    run3d: {
      id: "run3d",
      name: "RUN 3D",
      sub: "3D terrain GPS running tracker & flyover replay",
      badge: "Android · Running",
      path: "en/run3d.html",
      icon: "icons/run3d.png",
    },
    campfire: {
      id: "campfire",
      name: "Campfire: Mind Forest",
      sub: "Ephemeral worry burning & ad-free campfire ASMR",
      badge: "Android · EN/JA/KO",
      path: "en/campfire.html",
      icon: "icons/campfire.png",
    },
    dripmate: {
      id: "dripmate",
      name: "DripMate",
      sub: "Smart pour-over coffee timer & ratio calculator",
      badge: "Android · Coffee",
      path: "dripmate/calculator.html",
      icon: "icons/dripmate.png",
    },
  };

  function injectCrossPromo() {
    if (currentApp === "portal") return;
    if (document.getElementById("yk-cross-promo")) return;

    const isEn = (document.documentElement.lang || "").toLowerCase().startsWith("en");
    const catalog = isEn ? EN_APPS : APPS;
    const recIds = isEn
      ? Object.keys(EN_APPS).filter(function (id) { return id !== currentApp; }).slice(0, 3)
      : RECOMMENDATIONS[currentApp] || ["sodam-calendar", "run3d", "quad-explorer"];
    const dark = isDarkPage();

    const style = document.createElement("style");
    style.textContent = `
      #yk-cross-promo {
        font-family: 'Pretendard', 'Noto Sans KR', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
        padding: 56px 20px;
        border-top: 1px solid ${dark ? "rgba(255,255,255,0.08)" : "rgba(15,23,42,0.08)"};
        background: ${dark ? "rgba(15,23,42,0.55)" : "#f8fafc"};
        color: ${dark ? "#f1f5f9" : "#0f172a"};
      }
      #yk-cross-promo .yk-cp-wrap {
        max-width: 1080px;
        margin: 0 auto;
      }
      #yk-cross-promo .yk-cp-head {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 24px;
      }
      #yk-cross-promo .yk-cp-eyebrow {
        display: inline-block;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.04em;
        color: ${dark ? "#38bdf8" : "#2563eb"};
        margin-bottom: 6px;
      }
      #yk-cross-promo .yk-cp-title {
        margin: 0;
        font-size: 22px;
        font-weight: 800;
        line-height: 1.3;
        color: ${dark ? "#ffffff" : "#0f172a"};
      }
      #yk-cross-promo .yk-cp-all {
        font-size: 13px;
        font-weight: 700;
        color: ${dark ? "#94a3b8" : "#475569"};
        text-decoration: none;
        padding: 8px 14px;
        border-radius: 999px;
        border: 1px solid ${dark ? "rgba(255,255,255,0.14)" : "rgba(15,23,42,0.12)"};
        transition: all 0.2s ease;
      }
      #yk-cross-promo .yk-cp-all:hover {
        color: ${dark ? "#ffffff" : "#0f172a"};
        border-color: ${dark ? "#38bdf8" : "#2563eb"};
      }
      #yk-cross-promo .yk-cp-grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 16px;
      }
      @media (max-width: 820px) {
        #yk-cross-promo .yk-cp-grid {
          grid-template-columns: 1fr;
        }
      }
      #yk-cross-promo .yk-cp-card {
        display: flex;
        align-items: flex-start;
        gap: 14px;
        padding: 18px;
        border-radius: 18px;
        text-decoration: none;
        background: ${dark ? "rgba(30,41,59,0.75)" : "#ffffff"};
        border: 1px solid ${dark ? "rgba(255,255,255,0.09)" : "rgba(15,23,42,0.08)"};
        box-shadow: ${dark ? "none" : "0 4px 14px rgba(15,23,42,0.04)"};
        transition: transform 0.2s ease, border-color 0.2s ease;
      }
      #yk-cross-promo .yk-cp-card:hover {
        transform: translateY(-2px);
        border-color: ${dark ? "#38bdf8" : "#2563eb"};
      }
      #yk-cross-promo .yk-cp-icon {
        width: 52px;
        height: 52px;
        border-radius: 14px;
        object-fit: cover;
        flex-shrink: 0;
        background: ${dark ? "#0f172a" : "#f1f5f9"};
      }
      #yk-cross-promo .yk-cp-meta {
        min-width: 0;
        flex: 1;
      }
      #yk-cross-promo .yk-cp-badge {
        display: inline-block;
        font-size: 11px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
        margin-bottom: 6px;
        background: ${dark ? "rgba(56,189,248,0.14)" : "#eff6ff"};
        color: ${dark ? "#7dd3fc" : "#1d4ed8"};
      }
      #yk-cross-promo .yk-cp-name {
        margin: 0;
        font-size: 16px;
        font-weight: 800;
        color: ${dark ? "#ffffff" : "#0f172a"};
      }
      #yk-cross-promo .yk-cp-sub {
        margin: 4px 0 0;
        font-size: 13px;
        line-height: 1.45;
        color: ${dark ? "#94a3b8" : "#64748b"};
      }
      #yk-cross-promo .yk-cp-sponsor {
        margin-top: 22px;
        padding: 16px 20px;
        border-radius: 16px;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        background: ${dark ? "rgba(56,189,248,0.08)" : "#eff6ff"};
        border: 1px dashed ${dark ? "rgba(56,189,248,0.35)" : "rgba(37,99,235,0.28)"};
      }
      #yk-cross-promo .yk-cp-sponsor-text {
        margin: 0;
        font-size: 13px;
        color: ${dark ? "#cbd5e1" : "#334155"};
      }
      #yk-cross-promo .yk-cp-sponsor-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 9px 16px;
        border-radius: 12px;
        font-size: 13px;
        font-weight: 700;
        text-decoration: none;
        background: ${dark ? "#f59e0b" : "#2563eb"};
        color: ${dark ? "#0f172a" : "#ffffff"};
      }
    `;
    document.head.appendChild(style);

    const cardsHtml = recIds
      .map(function (id) {
        const app = catalog[id];
        if (!app) return "";
        return `
          <a class="yk-cp-card" href="${basePath}${app.path}" data-yk-rec="${app.id}">
            <img class="yk-cp-icon" src="${basePath}${app.icon}" alt="${app.name}" loading="lazy" />
            <div class="yk-cp-meta">
              <span class="yk-cp-badge">${app.badge}</span>
              <h3 class="yk-cp-name">${app.name}</h3>
              <p class="yk-cp-sub">${app.sub}</p>
            </div>
          </a>
        `;
      })
      .join("");

    const sponsorHtml = CONFIG.sponsorUrl
      ? `
        <div class="yk-cp-sponsor">
          <p class="yk-cp-sponsor-text">
            ${
              isEn
                ? "<strong>YK App Lab</strong> is a 1-person indie studio building clean, privacy-first apps. If our tools help your day, consider buying a coffee!"
                : "<strong>1인 독립 개발 스튜디오 YK App Lab</strong>의 모든 앱은 정성을 담아 직접 만들고 있습니다. 앱이 도움이 되셨다면 따뜻한 응원을 보내주세요!"
            }
          </p>
          <a class="yk-cp-sponsor-btn" href="${CONFIG.sponsorUrl}" target="_blank" rel="noopener noreferrer" data-yk-sponsor="true">
            ☕ ${isEn ? "Buy Me a Coffee" : CONFIG.sponsorLabel}
          </a>
        </div>
      `
      : "";

    const section = document.createElement("section");
    section.id = "yk-cross-promo";
    section.setAttribute("aria-label", isEn ? "More apps by YK App Lab" : "YK App Lab 다른 앱 추천");
    section.innerHTML = `
      <div class="yk-cp-wrap">
        <div class="yk-cp-head">
          <div>
            <span class="yk-cp-eyebrow">YK APP LAB STUDIO</span>
            <h2 class="yk-cp-title">${isEn ? "More Lightweight Apps from YK App Lab" : "함께 쓰면 더 좋은 와이케이앱랩의 다른 앱"}</h2>
          </div>
          <a class="yk-cp-all" href="${basePath}${isEn ? "en/" : ""}">${isEn ? "View All Apps →" : "전체 앱 10종 보기 →"}</a>
        </div>
        <div class="yk-cp-grid">${cardsHtml}</div>
        ${sponsorHtml}
      </div>
    `;

    section.querySelectorAll("[data-yk-rec]").forEach(function (el) {
      el.addEventListener("click", function () {
        trackEvent("cross_promo_click", {
          from_app: currentApp,
          to_app: el.getAttribute("data-yk-rec"),
        });
      });
    });

    const sponsorBtn = section.querySelector("[data-yk-sponsor]");
    if (sponsorBtn) {
      sponsorBtn.addEventListener("click", function () {
        trackEvent("sponsor_click", { from_app: currentApp });
      });
    }

    const footer = document.querySelector("footer");
    if (footer && footer.parentNode) {
      footer.parentNode.insertBefore(section, footer);
    } else {
      document.body.appendChild(section);
    }
  }

  // 초기화 실행
  function init() {
    initAnalytics();
    enhanceOutboundLinks();
    injectCrossPromo();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
