/**
 * RUN 3D — Official Landing Page Script (YK App Lab)
 * Zero external dependencies. Includes real-app showcase, lightbox, RELEASE_CONFIG,
 * and upgraded interactive 3D terrain + runner avatar + speech bubble flyover engine.
 */

const RELEASE_CONFIG = {
  isLaunched: true,
  playStoreUrl: 'https://play.google.com/store/apps/details?id=com.run3d.app',
  contactEmail: 'ykapp.lab@gmail.com',
  appVersion: 'v1.2',
};

const SCREENSHOT_GALLERY = [
  {
    key: 'replay',
    src: 'assets/images/screens/screen-3d-replay.webp',
    title: '3D 플라이오버 리플레이 (3인칭 · 노을)',
    sub: '3D 러너 아바타 · 페이스/케이던스 말풍선 · 시간대 조명 · Neon Stride BGM',
  },
  {
    key: 'aerial',
    src: 'assets/images/screens/screen-3d-aerial.webp',
    title: '3D 플라이오버 리플레이 (항공뷰 · 일반 지도)',
    sub: '실제 지도 타일 위 3D 수목과 페이스 히트맵 궤적을 한눈에 감상',
  },
  {
    key: 'home',
    src: 'assets/images/screens/screen-home.webp',
    title: '홈 대시보드 & 운동 후 회복 상태',
    sub: '주간 목표 달성률, 남은 회복 시간 예측, 원터치 3D 리플레이 배너',
  },
  {
    key: 'summary',
    src: 'assets/images/screens/screen-summary.webp',
    title: '2D 활동 요약 & 오운완 인증샷',
    sub: '실제 지도 경로, 3D VIEW 전환, START·FINISH 워터마크 카드 및 GPX 내보내기',
  },
  {
    key: 'live',
    src: 'assets/images/screens/screen-live.webp',
    title: '실시간 3D 라이브 러닝 트래킹',
    sub: '3D 러너 아바타 주행, 착용 러닝화, 거리·시간·페이스·실시간 케이던스(SPM)',
  },
  {
    key: 'explore',
    src: 'assets/images/screens/screen-explore.webp',
    title: '내 주변 OSM 3D 코스 탐색',
    sub: 'OpenStreetMap 실제 보행·산책로 3·5·8·10K 순환 루프 추천 및 고도 프로필',
  },
  {
    key: 'analytics',
    src: 'assets/images/screens/screen-analytics.webp',
    title: '기록 분석 & 개인 최고 기록(PR)',
    sub: '월간/전체 누적 요약, 운동 후 회복 상태, 주간·월간 캘린더 차트',
  },
  {
    key: 'profile',
    src: 'assets/images/screens/screen-profile.webp',
    title: '프로필 · 러닝화 마일리지 · 오운완 앨범',
    sub: '500km 러닝화 수명 관리, 날짜별 START·FINISH 오운완 인증샷 앨범',
  },
];

/* ============================================================================
   Toast Feedback
   ============================================================================ */
let toastTimer = null;

function showToast(message) {
  const toastEl = document.getElementById('toast');
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.classList.add('show');
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2600);
}

/* ============================================================================
   Theme Switcher (Dark Default / Light Toggle)
   ============================================================================ */
function initThemeToggle() {
  const html = document.documentElement;
  const toggleBtn = document.getElementById('themeToggleBtn');
  if (!toggleBtn) return;

  const saved = localStorage.getItem('run3d_landing_theme');
  if (saved === 'light' || saved === 'dark') {
    html.setAttribute('data-theme', saved);
  } else {
    html.setAttribute('data-theme', 'dark');
  }

  function syncIcon() {
    const isLight = html.getAttribute('data-theme') === 'light';
    toggleBtn.setAttribute('aria-label', isLight ? '다크 모드로 전환' : '라이트 모드로 전환');
    toggleBtn.innerHTML = isLight
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>';
  }

  syncIcon();

  toggleBtn.addEventListener('click', () => {
    const current = html.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
    const next = current === 'light' ? 'dark' : 'light';
    html.setAttribute('data-theme', next);
    localStorage.setItem('run3d_landing_theme', next);
    syncIcon();
  });
}

/* ============================================================================
   Mobile Navigation Drawer
   ============================================================================ */
function initMobileNav() {
  const menuBtn = document.getElementById('mobileMenuBtn');
  const drawer = document.getElementById('navDrawer');
  if (!menuBtn || !drawer) return;

  function setDrawer(open) {
    drawer.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  }

  menuBtn.addEventListener('click', () => {
    setDrawer(!drawer.classList.contains('open'));
  });

  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setDrawer(false));
  });
}

/* ============================================================================
   Launch CTAs & Fallback Inquiry Modal
   ============================================================================ */
function initLaunchCtasAndModal() {
  const modal = document.getElementById('launchModal');
  const closeBtn = document.getElementById('modalCloseBtn');
  const copyBtn = document.getElementById('copyEmailBtn');
  const mailtoBtn = document.getElementById('modalMailtoBtn');
  const typeBtns = document.querySelectorAll('[data-inquiry-type]');
  const ctaElements = document.querySelectorAll('[data-launch-cta]');

  let currentInquiryType = 'notify';
  let lastFocusedEl = null;

  function updateMailtoHref() {
    if (!mailtoBtn) return;
    if (currentInquiryType === 'beta') {
      const subject = encodeURIComponent('[RUN 3D] 피드백 및 버그 제보');
      const body = encodeURIComponent(
        '안녕하세요 YK App Lab 팀!\n\nRUN 3D 사용 중 피드백/개선 제안을 전달드립니다.\n\n- 사용 중인 Android 기기/OS 버전: \n- 내용: \n'
      );
      mailtoBtn.href = `mailto:${RELEASE_CONFIG.contactEmail}?subject=${subject}&body=${body}`;
    } else {
      const subject = encodeURIComponent('[RUN 3D] 일반 문의');
      const body = encodeURIComponent('안녕하세요 YK App Lab 팀!\n\n문의 내용: \n');
      mailtoBtn.href = `mailto:${RELEASE_CONFIG.contactEmail}?subject=${subject}&body=${body}`;
    }
  }

  function openModal(preferredType = 'notify', triggerEl = null) {
    if (!modal) return;
    lastFocusedEl = triggerEl || document.activeElement;
    currentInquiryType = preferredType;
    typeBtns.forEach((btn) => {
      const active = btn.getAttribute('data-inquiry-type') === preferredType;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    updateMailtoHref();
    modal.classList.add('open');
    modal.setAttribute('aria-hidden', 'false');
    if (closeBtn) closeBtn.focus();
  }

  function closeModal() {
    if (!modal) return;
    modal.classList.remove('open');
    modal.setAttribute('aria-hidden', 'true');
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function') {
      lastFocusedEl.focus();
    }
  }

  ctaElements.forEach((el) => {
    if (RELEASE_CONFIG.isLaunched) {
      if (el.tagName === 'A') {
        el.setAttribute('href', RELEASE_CONFIG.playStoreUrl);
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      } else {
        el.addEventListener('click', () => {
          window.open(RELEASE_CONFIG.playStoreUrl, '_blank', 'noopener,noreferrer');
        });
      }
      const labelEl = el.querySelector('[data-launch-label]');
      if (labelEl && !el.hasAttribute('data-keep-label')) {
        labelEl.textContent = 'Google Play에서 다운로드';
      }
    } else {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const type = el.getAttribute('data-launch-type') || 'notify';
        openModal(type, el);
      });
    }
  });

  typeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      currentInquiryType = btn.getAttribute('data-inquiry-type') || 'notify';
      typeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      updateMailtoHref();
    });
  });

  if (closeBtn) closeBtn.addEventListener('click', closeModal);
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModal();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal && modal.classList.contains('open')) {
      closeModal();
    }
  });

  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = RELEASE_CONFIG.contactEmail;
      let copied = false;
      if (navigator.clipboard && window.isSecureContext) {
        try {
          await navigator.clipboard.writeText(email);
          copied = true;
        } catch {
          copied = false;
        }
      }
      if (!copied) {
        const tmp = document.createElement('textarea');
        tmp.value = email;
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        try {
          copied = document.execCommand('copy');
        } catch {
          copied = false;
        }
        document.body.removeChild(tmp);
      }
      showToast(copied ? `이메일(${email})이 복사되었습니다.` : `문의 이메일: ${email}`);
    });
  }
}

/* ============================================================================
   Screenshot Lightbox Controller
   ============================================================================ */
function createLightboxController() {
  const backdrop = document.getElementById('screenLightbox');
  const imgEl = document.getElementById('lightboxImg');
  const titleEl = document.getElementById('lightboxTitle');
  const subEl = document.getElementById('lightboxSub');
  const counterEl = document.getElementById('lightboxCounter');
  const closeBtn = document.getElementById('lightboxCloseBtn');
  const prevBtn = document.getElementById('lightboxPrevBtn');
  const nextBtn = document.getElementById('lightboxNextBtn');

  let currentIdx = 0;
  let lastTrigger = null;

  function render() {
    const item = SCREENSHOT_GALLERY[currentIdx];
    if (!item || !imgEl) return;
    imgEl.src = item.src;
    imgEl.alt = item.title;
    if (titleEl) titleEl.textContent = item.title;
    if (subEl) subEl.textContent = item.sub;
    if (counterEl) counterEl.textContent = `${currentIdx + 1} / ${SCREENSHOT_GALLERY.length}`;
  }

  function openByKey(key, triggerEl = null) {
    if (!backdrop) return;
    const found = SCREENSHOT_GALLERY.findIndex((item) => item.key === key);
    currentIdx = found >= 0 ? found : 0;
    lastTrigger = triggerEl || document.activeElement;
    render();
    backdrop.classList.add('open');
    backdrop.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (closeBtn) closeBtn.focus();
  }

  function close() {
    if (!backdrop || !backdrop.classList.contains('open')) return;
    backdrop.classList.remove('open');
    backdrop.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastTrigger && typeof lastTrigger.focus === 'function') {
      lastTrigger.focus();
    }
  }

  function step(delta) {
    currentIdx = (currentIdx + delta + SCREENSHOT_GALLERY.length) % SCREENSHOT_GALLERY.length;
    render();
  }

  if (closeBtn) closeBtn.addEventListener('click', close);
  if (prevBtn) prevBtn.addEventListener('click', () => step(-1));
  if (nextBtn) nextBtn.addEventListener('click', () => step(1));

  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (!backdrop || !backdrop.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });

  return { openByKey };
}

/* ============================================================================
   Hero Real App 3-Screen Showcase
   ============================================================================ */
function initHeroShowcase(lightbox) {
  const slides = document.querySelectorAll('[data-hero-slide]');
  const btns = document.querySelectorAll('[data-hero-btn]');
  const trigger = document.getElementById('heroLightboxTrigger');
  const stage = document.getElementById('heroPhoneStage');
  if (!slides.length || !btns.length) return;

  const slideKeys = ['replay', 'home', 'summary'];
  let activeIdx = 0;
  let paused = false;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function setSlide(idx) {
    activeIdx = ((idx % slides.length) + slides.length) % slides.length;
    slides.forEach((img, i) => img.classList.toggle('active', i === activeIdx));
    btns.forEach((btn, i) => {
      const isMatch = i === activeIdx;
      btn.classList.toggle('active', isMatch);
      btn.setAttribute('aria-selected', String(isMatch));
    });
  }

  btns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-hero-btn')) || 0;
      setSlide(idx);
      paused = true;
    });
  });

  if (trigger && lightbox) {
    trigger.addEventListener('click', () => {
      lightbox.openByKey(slideKeys[activeIdx] || 'replay', trigger);
    });
  }

  if (stage) {
    stage.addEventListener('mouseenter', () => { paused = true; });
    stage.addEventListener('mouseleave', () => { paused = false; });
  }

  if (!reducedMotion) {
    setInterval(() => {
      if (!paused && document.visibilityState === 'visible') {
        setSlide(activeIdx + 1);
      }
    }, 4600);
  }
}

/* ============================================================================
   Real App Screen Showcase Tabs, Sub-Toggle & Filmstrip (#screens)
   ============================================================================ */
function initScreenShowcase(lightbox) {
  const tabBtns = document.querySelectorAll('[data-screen-tab]');
  const panels = document.querySelectorAll('[data-screen-panel]');
  const jumpBtns = document.querySelectorAll('[data-screen-jump]');
  const replaySubBtns = document.querySelectorAll('[data-replay-variant]');
  const replayImg = document.getElementById('replayShowcaseImg');
  const lightboxTriggers = document.querySelectorAll('[data-lightbox-open]');
  if (!tabBtns.length || !panels.length) return;

  function selectTab(target) {
    tabBtns.forEach((b) => {
      const active = b.getAttribute('data-screen-tab') === target;
      b.classList.toggle('active', active);
      b.setAttribute('aria-selected', String(active));
    });
    panels.forEach((panel) => {
      const match = panel.getAttribute('data-screen-panel') === target;
      panel.classList.toggle('active', match);
    });
    jumpBtns.forEach((thumb) => {
      const active = thumb.getAttribute('data-screen-jump') === target;
      thumb.classList.toggle('active', active);
    });
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-screen-tab');
      if (target) selectTab(target);
    });
  });

  jumpBtns.forEach((thumb) => {
    thumb.addEventListener('click', () => {
      const target = thumb.getAttribute('data-screen-jump');
      if (target) selectTab(target);
    });
  });

  // 3D Replay sub-view switcher (3인칭 · 노을 <-> 항공뷰 · 지도)
  const replayTrigger = document.querySelector('[data-screen-panel="replay"] [data-lightbox-open]');
  replaySubBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const src = btn.getAttribute('data-replay-variant');
      const alt = btn.getAttribute('data-replay-alt');
      const key = btn.getAttribute('data-replay-key') || 'replay';
      if (replayImg && src) {
        replayImg.src = src;
        if (alt) replayImg.alt = alt;
      }
      if (replayTrigger) {
        replayTrigger.setAttribute('data-lightbox-open', key);
      }
      replaySubBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  lightboxTriggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.getAttribute('data-lightbox-open') || 'replay';
      if (lightbox) lightbox.openByKey(key, btn);
    });
  });
}

/* ============================================================================
   FAQ Accordion (#faq)
   ============================================================================ */
function initFaq() {
  const items = document.querySelectorAll('.faq-item');
  items.forEach((item) => {
    const btn = item.querySelector('.faq-question');
    const ans = item.querySelector('.faq-answer');
    if (!btn || !ans) return;

    btn.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      items.forEach((other) => {
        other.classList.remove('open');
        const otherBtn = other.querySelector('.faq-question');
        const otherAns = other.querySelector('.faq-answer');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
        if (otherAns) otherAns.style.maxHeight = null;
      });

      if (!isOpen) {
        item.classList.add('open');
        btn.setAttribute('aria-expanded', 'true');
        ans.style.maxHeight = `${ans.scrollHeight}px`;
      }
    });
  });
}

/* ============================================================================
   Scroll Reveal Observer
   ============================================================================ */
function initScrollReveal() {
  const targets = document.querySelectorAll('.reveal');
  if (!targets.length) return;

  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    targets.forEach((el) => el.classList.add('in-view'));
    return;
  }

  const obs = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );

  targets.forEach((el) => obs.observe(el));
}

/* ============================================================================
   Interactive 3D Terrain + Runner Avatar + Speech Bubble Engine (#demo)
   Mirrors the real RUN 3D v1.2 aesthetic (OpenGL ES inspired pure Canvas 2D)
   ============================================================================ */
function initTerrainDemo() {
  const canvas = document.getElementById('terrainDemoCanvas');
  const stage = document.getElementById('demoStage');
  if (!canvas || !stage) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Controls
  const playPauseBtn = document.getElementById('playPauseBtn');
  const resetDemoBtn = document.getElementById('resetDemoBtn');
  const scrubber = document.getElementById('demoScrubber');
  const progressLabel = document.getElementById('demoProgressLabel');
  const timeBtns = document.querySelectorAll('[data-time-of-day]');
  const camBtns = document.querySelectorAll('[data-cam-mode]');
  const styleBtns = document.querySelectorAll('[data-map-style]');
  const speedBtns = document.querySelectorAll('[data-replay-speed]');
  const hudDist = document.getElementById('hudDist');
  const hudPace = document.getElementById('hudPace');
  const hudEle = document.getElementById('hudEle');
  const hudCadence = document.getElementById('hudCadence');
  const photoPopup = document.getElementById('demoPhotoPopup');
  const photoBadge = document.getElementById('demoPhotoBadge');
  const photoTitle = document.getElementById('demoPhotoTitle');
  const photoSub = document.getElementById('demoPhotoSub');

  // Terrain heightfield (Gapcheon river valley + scenic hills)
  function terrainHeight(x, z) {
    const riverDist = (x * 0.72 + z * 0.68 + 46) / 28;
    const riverBed = -5.0 * Math.exp(-riverDist * riverDist);
    const mainPeak = 28 * Math.exp(-(((x - 36) * (x - 36) + (z - 16) * (z - 16)) / 2700));
    const northRidge = 18 * Math.exp(-(((x + 32) * (x + 32) + (z - 48) * (z - 48)) / 2200));
    const eastSlope = 13 * Math.exp(-(((x - 62) * (x - 62) + (z + 44) * (z + 44)) / 2400));
    const micro = Math.sin(x * 0.055) * Math.cos(z * 0.055) * 1.9;
    return Math.max(-5.2, riverBed + mainPeak + northRidge + eastSlope + micro);
  }

  // Generate smooth 140-point running loop (5.24 km)
  const ROUTE_COUNT = 140;
  const routePoints = [];
  const TOTAL_DIST_KM = 5.24;

  for (let i = 0; i < ROUTE_COUNT; i++) {
    const t = i / (ROUTE_COUNT - 1);
    const angle = t * Math.PI * 2 - Math.PI * 0.65;
    const radiusX = 74 + Math.sin(angle * 2) * 14;
    const radiusZ = 66 + Math.cos(angle * 3) * 10;
    const x = Math.cos(angle) * radiusX + 4;
    const z = Math.sin(angle) * radiusZ - 2;
    const groundY = terrainHeight(x, z);
    const distKm = t * TOTAL_DIST_KM;

    const slopeFactor = Math.max(0, groundY) / 28;
    const paceSec = Math.round(290 + slopeFactor * 64 + Math.sin(t * 14) * 14);
    const spm = Math.round(175 - slopeFactor * 9 + Math.cos(t * 12) * 4);
    const eleM = Math.round(34 + groundY * 2.2);

    routePoints.push({
      x,
      y: groundY + 1.15,
      groundY,
      z,
      distKm,
      eleM,
      paceSec,
      spm,
    });
  }

  // Build terrain mesh grid
  const GRID_N = 26;
  const GRID_HALF = 138;
  const GRID_STEP = (GRID_HALF * 2) / (GRID_N - 1);
  const vertices = [];
  for (let gz = 0; gz < GRID_N; gz++) {
    const row = [];
    const z = -GRID_HALF + gz * GRID_STEP;
    for (let gx = 0; gx < GRID_N; gx++) {
      const x = -GRID_HALF + gx * GRID_STEP;
      const y = terrainHeight(x, z);
      row.push({ x, y, z });
    }
    vertices.push(row);
  }

  // Stylized 3D world props (buildings & pine trees matching WorldSceneMeshBuilder)
  const props = [];
  const buildingSpecs = [
    { x: -102, z: -20, w: 18, h: 36 },
    { x: -92, z: 24, w: 16, h: 28 },
    { x: -62, z: 96, w: 20, h: 32 },
    { x: 18, z: 98, w: 18, h: 42 },
    { x: 96, z: 42, w: 16, h: 30 },
    { x: 98, z: -32, w: 20, h: 38 },
    { x: 24, z: -102, w: 18, h: 34 },
    { x: -46, z: -96, w: 16, h: 26 },
  ];
  buildingSpecs.forEach((b, idx) => {
    const gy = terrainHeight(b.x, b.z);
    props.push({ type: 'building', x: b.x, y: gy, z: b.z, w: b.w, h: b.h, seed: idx + 1 });
  });

  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2 + 0.15;
    const isInner = i % 2 === 0;
    const rad = isInner ? 44 + (i % 3) * 7 : 96 + (i % 4) * 6;
    const tx = Math.cos(ang) * rad;
    const tz = Math.sin(ang) * rad;
    const gy = terrainHeight(tx, tz);
    if (gy > -1.2) {
      props.push({
        type: 'tree',
        x: tx,
        y: gy,
        z: tz,
        h: 9 + (i % 3) * 2.5,
      });
    }
  }

  // State
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let timeOfDay = 'sunset'; // 'morning' | 'day' | 'sunset' | 'night'
  let cameraMode = 'third'; // 'first' | 'third' | 'aerial'
  let mapStyle = 'procedural'; // 'procedural' | 'satellite' | 'street'
  let replaySpeed = 1;
  let isPlaying = !prefersReducedMotion;
  let progress = 0.24;
  let elapsedPlaySec = 1.2;
  let manualYaw = 0;
  let manualPitch = 0;
  let camPos = { x: -75, y: 42, z: -85 };
  let camTarget = { x: 0, y: 10, z: 0 };
  let stridePhase = 0;
  let isVisible = true;
  let rafId = null;
  let lastFrameMs = performance.now();

  // Pointer drag state
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragOriginYaw = 0;
  let dragOriginPitch = 0;

  let canvasW = 800;
  let canvasH = 460;

  function resizeCanvas() {
    const rect = stage.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasW = Math.max(300, rect.width);
    canvasH = Math.max(260, rect.height);
    canvas.width = Math.round(canvasW * dpr);
    canvas.height = Math.round(canvasH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  resizeCanvas();
  if ('ResizeObserver' in window) {
    new ResizeObserver(resizeCanvas).observe(stage);
  } else {
    window.addEventListener('resize', resizeCanvas);
  }

  function paceToColor(paceSec) {
    if (paceSec < 285) return '#EF4444';
    if (paceSec < 312) return '#FC4C02';
    if (paceSec < 338) return '#F59E0B';
    return '#10B981';
  }

  function formatPaceStr(sec) {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  function sampleRoute(p) {
    const clamped = Math.max(0, Math.min(1, p));
    const exact = clamped * (ROUTE_COUNT - 1);
    const idx = Math.min(ROUTE_COUNT - 2, Math.floor(exact));
    const frac = exact - idx;
    const a = routePoints[idx];
    const b = routePoints[idx + 1];
    return {
      idx,
      frac,
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac,
      groundY: a.groundY + (b.groundY - a.groundY) * frac,
      z: a.z + (b.z - a.z) * frac,
      distKm: a.distKm + (b.distKm - a.distKm) * frac,
      eleM: Math.round(a.eleM + (b.eleM - a.eleM) * frac),
      paceSec: Math.round(a.paceSec + (b.paceSec - a.paceSec) * frac),
      spm: Math.round(a.spm + (b.spm - a.spm) * frac),
      slope: (b.groundY - a.groundY) * 0.25,
      tx: b.x - a.x,
      ty: b.y - a.y,
      tz: b.z - a.z,
    };
  }

  function getAtmospherePalette() {
    if (timeOfDay === 'morning') {
      return {
        skyTop: '#2E3F5E',
        skyMid: '#9B8086',
        skyBot: '#E8B392',
        glow: 'rgba(255, 196, 148, 0.25)',
        tint: [1.0, 0.96, 0.92],
        windowLit: 0.35,
      };
    }
    if (timeOfDay === 'day') {
      return {
        skyTop: '#2D6CC0',
        skyMid: '#76B2E8',
        skyBot: '#B8DCF8',
        glow: 'rgba(255, 255, 255, 0.2)',
        tint: [1.12, 1.15, 1.08],
        windowLit: 0.08,
      };
    }
    if (timeOfDay === 'night') {
      return {
        skyTop: '#040814',
        skyMid: '#0D172B',
        skyBot: '#142038',
        glow: 'rgba(56, 189, 248, 0.14)',
        tint: [0.55, 0.62, 0.8],
        windowLit: 0.78,
      };
    }
    // Sunset (signature RUN 3D golden twilight)
    return {
      skyTop: '#221C35',
      skyMid: '#8F4C44',
      skyBot: '#DC7C56',
      glow: 'rgba(252, 114, 48, 0.24)',
      tint: [0.95, 0.85, 0.75],
      windowLit: 0.62,
    };
  }

  function updateHud(sample) {
    if (hudDist) hudDist.textContent = `${sample.distKm.toFixed(2)} km`;
    if (hudPace) hudPace.textContent = `${formatPaceStr(sample.paceSec)} /km`;
    if (hudEle) hudEle.textContent = `${sample.eleM} m`;
    if (hudCadence) hudCadence.textContent = `${sample.spm} spm`;
    if (scrubber) scrubber.value = String(Math.round(progress * 1000));
    if (progressLabel) progressLabel.textContent = `${Math.round(progress * 100)}%`;

    if (photoPopup) {
      const showStart = progress >= 0.01 && progress <= 0.13;
      const showFinish = progress >= 0.87 && progress <= 0.99;
      if (showStart) {
        photoPopup.classList.add('visible');
        if (photoBadge) {
          photoBadge.textContent = 'START';
          photoBadge.className = 'demo-photo-thumb';
        }
        if (photoTitle) photoTitle.textContent = '출발 오운완 인증샷';
        if (photoSub) photoSub.textContent = '0.00 km · 대전 갑천변 · RUN 3D 워터마크';
      } else if (showFinish) {
        photoPopup.classList.add('visible');
        if (photoBadge) {
          photoBadge.textContent = 'FINISH';
          photoBadge.className = 'demo-photo-thumb finish';
        }
        if (photoTitle) photoTitle.textContent = '완주 오운완 인증샷';
        if (photoSub) photoSub.textContent = '5.24 km · 고도 +84m · 자동 압축 저장';
      } else {
        photoPopup.classList.remove('visible');
      }
    }
  }

  function updateCamera(sample, dt) {
    const len = Math.hypot(sample.tx, sample.tz) || 1;
    const dirX = sample.tx / len;
    const dirZ = sample.tz / len;
    const baseYaw = Math.atan2(dirX, dirZ);

    let desiredPos;
    let desiredTarget;

    if (cameraMode === 'first') {
      const bob = isPlaying ? Math.abs(Math.sin(stridePhase)) * 0.42 : 0;
      const yaw = baseYaw + manualYaw;
      const lookX = Math.sin(yaw);
      const lookZ = Math.cos(yaw);
      desiredPos = {
        x: sample.x - lookX * 3.0,
        y: sample.y + 4.8 + bob,
        z: sample.z - lookZ * 3.0,
      };
      desiredTarget = {
        x: sample.x + lookX * 42,
        y: sample.y + 2.4 - manualPitch * 22,
        z: sample.z + lookZ * 42,
      };
      camPos = desiredPos;
      camTarget = desiredTarget;
    } else if (cameraMode === 'aerial') {
      const orbitYaw = 0.65 + manualYaw;
      const dist = 174;
      const pitch = Math.max(0.35, Math.min(1.25, 0.74 + manualPitch));
      desiredPos = {
        x: Math.sin(orbitYaw) * Math.cos(pitch) * dist,
        y: Math.sin(pitch) * dist + 16,
        z: Math.cos(orbitYaw) * Math.cos(pitch) * dist,
      };
      desiredTarget = { x: 0, y: 6, z: 0 };
      const lerp = 1 - Math.exp(-dt * 6);
      camPos.x += (desiredPos.x - camPos.x) * lerp;
      camPos.y += (desiredPos.y - camPos.y) * lerp;
      camPos.z += (desiredPos.z - camPos.z) * lerp;
      camTarget.x += (desiredTarget.x - camTarget.x) * lerp;
      camTarget.y += (desiredTarget.y - camTarget.y) * lerp;
      camTarget.z += (desiredTarget.z - camTarget.z) * lerp;
    } else {
      // Third-person chase camera close enough to showcase the 3D runner avatar
      const yaw = baseYaw + manualYaw;
      const backX = Math.sin(yaw);
      const backZ = Math.cos(yaw);
      const elevOffset = Math.max(10, 20 + manualPitch * 22);
      desiredPos = {
        x: sample.x - backX * 36,
        y: sample.y + elevOffset,
        z: sample.z - backZ * 36,
      };
      desiredTarget = {
        x: sample.x + backX * 22,
        y: sample.y + 3.2,
        z: sample.z + backZ * 22,
      };
      const lerp = 1 - Math.exp(-dt * 5.8);
      camPos.x += (desiredPos.x - camPos.x) * lerp;
      camPos.y += (desiredPos.y - camPos.y) * lerp;
      camPos.z += (desiredPos.z - camPos.z) * lerp;
      camTarget.x += (desiredTarget.x - camTarget.x) * lerp;
      camTarget.y += (desiredTarget.y - camTarget.y) * lerp;
      camTarget.z += (desiredTarget.z - camTarget.z) * lerp;
    }
  }

  function makeProjector() {
    const fx = camTarget.x - camPos.x;
    const fy = camTarget.y - camPos.y;
    const fz = camTarget.z - camPos.z;
    const fLen = Math.hypot(fx, fy, fz) || 1;
    const forward = { x: fx / fLen, y: fy / fLen, z: fz / fLen };

    let rx = forward.z;
    let rz = -forward.x;
    const rLen = Math.hypot(rx, rz) || 1;
    rx /= rLen;
    rz /= rLen;
    const right = { x: rx, y: 0, z: rz };

    const up = {
      x: forward.y * right.z,
      y: forward.z * right.x - forward.x * right.z,
      z: -forward.y * right.x,
    };

    const fovScale = Math.min(canvasW, canvasH) * 0.96;
    const cxCenter = canvasW * 0.5;
    const cyCenter = canvasH * 0.55;

    return function project(wx, wy, wz) {
      const dx = wx - camPos.x;
      const dy = wy - camPos.y;
      const dz = wz - camPos.z;

      const cz = dx * forward.x + dy * forward.y + dz * forward.z;
      if (cz <= 2.2) return null;
      const cx = dx * right.x + dy * right.y + dz * right.z;
      const cy = dx * up.x + dy * up.y + dz * up.z;

      return {
        sx: cxCenter + (cx / cz) * fovScale,
        sy: cyCenter - (cy / cz) * fovScale,
        cz,
        scale: fovScale / cz,
      };
    };
  }

  function getQuadColors(avgY, isRiver, atm) {
    const hNorm = Math.max(0, Math.min(1, (avgY + 4) / 34));
    const [tr, tg, tb] = atm.tint;
    const clamp255 = (v) => Math.max(0, Math.min(255, Math.round(v)));

    if (mapStyle === 'satellite') {
      if (isRiver) {
        return {
          fill: `rgb(${clamp255(18 * tr)},${clamp255(78 * tg)},${clamp255(112 * tb)})`,
          stroke: 'rgba(56, 189, 248, 0.2)',
        };
      }
      return {
        fill: `rgb(${clamp255((24 + hNorm * 44) * tr)},${clamp255((60 + hNorm * 38) * tg)},${clamp255((42 + hNorm * 28) * tb)})`,
        stroke: 'rgba(255, 255, 255, 0.06)',
      };
    }

    if (mapStyle === 'street') {
      if (isRiver) {
        return {
          fill: `rgb(${clamp255(44 * tr)},${clamp255(128 * tg)},${clamp255(168 * tb)})`,
          stroke: 'rgba(125, 211, 252, 0.28)',
        };
      }
      return {
        fill: `rgb(${clamp255((132 + hNorm * 36) * tr)},${clamp255((142 + hNorm * 34) * tg)},${clamp255((150 + hNorm * 30) * tb)})`,
        stroke: 'rgba(255, 255, 255, 0.14)',
      };
    }

    // Virtual 3D (matches RUN 3D's signature shaded lush hills & river)
    if (isRiver) {
      return {
        fill: `rgb(${clamp255(22 * tr)},${clamp255(88 * tg)},${clamp255(126 * tb)})`,
        stroke: 'rgba(56, 189, 248, 0.34)',
      };
    }
    return {
      fill: `rgb(${clamp255((44 + hNorm * 34) * tr)},${clamp255((76 + hNorm * 42) * tg)},${clamp255((54 + hNorm * 26) * tb)})`,
      stroke: timeOfDay === 'night' ? 'rgba(56, 189, 248, 0.16)' : 'rgba(255, 255, 255, 0.06)',
    };
  }

  function drawRoundedRect(x, y, w, h, r) {
    const rr = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawBuildingProp(prop, projBase, projTop, atm) {
    const bw = Math.max(8, prop.w * projBase.scale * 0.68);
    const bh = Math.max(10, projBase.sy - projTop.sy);
    const left = projBase.sx - bw * 0.5;
    const top = projTop.sy;

    const shade = timeOfDay === 'night' ? 28 : timeOfDay === 'sunset' ? 42 : timeOfDay === 'day' ? 78 : 58;
    ctx.fillStyle = `rgb(${shade}, ${shade + 6}, ${shade + 16})`;
    ctx.fillRect(left, top, bw, bh);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(left, top, bw, bh);

    // Subtle building windows (warm lit windows at sunset/night like RUN 3D)
    const cols = Math.max(2, Math.min(5, Math.floor(bw / 7)));
    const rows = Math.max(2, Math.min(8, Math.floor(bh / 8)));
    const padX = bw / (cols * 2 + 1);
    const padY = bh / (rows * 2 + 1);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hash = Math.sin((prop.seed * 31 + r * 13 + c * 7) * 1.7) * 0.5 + 0.5;
        const isLit = hash < atm.windowLit;
        ctx.fillStyle = isLit
          ? (hash < atm.windowLit * 0.5 ? 'rgba(253, 212, 134, 0.88)' : 'rgba(186, 224, 255, 0.72)')
          : 'rgba(15, 23, 42, 0.65)';
        ctx.fillRect(
          left + padX * (c * 2 + 1),
          top + padY * (r * 2 + 1),
          Math.max(2, padX * 1.05),
          Math.max(2, padY * 1.05)
        );
      }
    }
  }

  function drawTreeProp(prop, projBase, projTop, atm) {
    const th = Math.max(7, projBase.sy - projTop.sy);
    const tw = th * 0.56;
    const trunkW = Math.max(1.5, tw * 0.18);
    const trunkH = th * 0.28;

    ctx.fillStyle = '#4B2E1E';
    ctx.fillRect(projBase.sx - trunkW * 0.5, projBase.sy - trunkH, trunkW, trunkH);

    const g1 = Math.round(108 * atm.tint[1]);
    const g2 = Math.round(134 * atm.tint[1]);
    ctx.beginPath();
    ctx.moveTo(projBase.sx, projTop.sy);
    ctx.lineTo(projBase.sx - tw * 0.5, projBase.sy - trunkH * 0.8);
    ctx.lineTo(projBase.sx + tw * 0.5, projBase.sy - trunkH * 0.8);
    ctx.closePath();
    ctx.fillStyle = `rgb(${Math.round(32 * atm.tint[0])}, ${Math.min(200, g1)}, ${Math.round(48 * atm.tint[2])})`;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(projBase.sx, projTop.sy);
    ctx.lineTo(projBase.sx - tw * 0.36, projTop.sy + th * 0.44);
    ctx.lineTo(projBase.sx + tw * 0.36, projTop.sy + th * 0.44);
    ctx.closePath();
    ctx.fillStyle = `rgb(${Math.round(42 * atm.tint[0])}, ${Math.min(220, g2)}, ${Math.round(58 * atm.tint[2])})`;
    ctx.fill();
  }

  function drawRunnerAvatar(sample, runnerProj, groundProj) {
    const s = Math.max(0.55, Math.min(1.65, runnerProj.scale * 0.095));
    const bob = isPlaying ? Math.abs(Math.sin(stridePhase)) * 4.5 * s : 0;
    const legSwing = isPlaying ? Math.sin(stridePhase) * 9 * s : 0;
    const armSwing = isPlaying ? -Math.sin(stridePhase) * 7 * s : 0;

    const footX = groundProj ? groundProj.sx : runnerProj.sx;
    const footY = groundProj ? groundProj.sy : runnerProj.sy + 4 * s;
    const baseY = footY - bob;

    // Ground glow ring + contact shadow (signature RUN 3D look)
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(footX, footY + 1, 22 * s, 7.5 * s, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(252, 76, 2, 0.52)';
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(footX, footY + 1, 10 * s, 3.6 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(9, 13, 22, 0.45)';
    ctx.fill();

    // Animated legs + running shoes
    const hipY = baseY - 19 * s;
    ctx.lineCap = 'round';
    ctx.lineWidth = Math.max(2.5, 4.4 * s);

    // Left leg
    const lFootY = baseY - Math.max(0, legSwing * 0.45);
    ctx.strokeStyle = '#E6B89C';
    ctx.beginPath();
    ctx.moveTo(footX - 3.6 * s, hipY);
    ctx.lineTo(footX - 4.4 * s, lFootY - 2 * s);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(footX - 6.8 * s, lFootY - 3 * s, 4.8 * s, 3.2 * s);

    // Right leg
    const rFootY = baseY - Math.max(0, -legSwing * 0.45);
    ctx.beginPath();
    ctx.moveTo(footX + 3.6 * s, hipY);
    ctx.lineTo(footX + 4.4 * s, rFootY - 2 * s);
    ctx.stroke();
    ctx.fillStyle = '#FC4C02';
    ctx.fillRect(footX + 2.0 * s, rFootY - 3 * s, 4.8 * s, 3.2 * s);

    // Running shorts
    ctx.fillStyle = '#1E293B';
    drawRoundedRect(footX - 7 * s, hipY - 5 * s, 14 * s, 8 * s, 3 * s);
    ctx.fill();

    // Athletic torso (dark navy + signature RUN 3D orange chest/shoulder band)
    const torsoTop = hipY - 21 * s;
    ctx.fillStyle = '#1E293B';
    drawRoundedRect(footX - 7.8 * s, torsoTop, 15.6 * s, 17 * s, 4.5 * s);
    ctx.fill();
    ctx.fillStyle = '#FC4C02';
    drawRoundedRect(footX - 8.2 * s, torsoTop, 16.4 * s, 6.2 * s, 3.2 * s);
    ctx.fill();

    // Swinging arms
    ctx.lineWidth = Math.max(2.2, 3.6 * s);
    ctx.strokeStyle = '#E6B89C';
    ctx.beginPath();
    ctx.moveTo(footX - 8.5 * s, torsoTop + 3 * s);
    ctx.lineTo(footX - 10.5 * s, torsoTop + 12 * s + armSwing * 0.55);
    ctx.moveTo(footX + 8.5 * s, torsoTop + 3 * s);
    ctx.lineTo(footX + 10.5 * s, torsoTop + 12 * s - armSwing * 0.55);
    ctx.stroke();

    // Orange shoulder caps
    ctx.fillStyle = '#FC4C02';
    ctx.beginPath();
    ctx.arc(footX - 8.5 * s, torsoTop + 3.2 * s, 3.1 * s, 0, Math.PI * 2);
    ctx.arc(footX + 8.5 * s, torsoTop + 3.2 * s, 3.1 * s, 0, Math.PI * 2);
    ctx.fill();

    // Head & dark athletic hair
    const headY = torsoTop - 7.5 * s;
    ctx.beginPath();
    ctx.arc(footX, headY, 6.2 * s, 0, Math.PI * 2);
    ctx.fillStyle = '#E6B89C';
    ctx.fill();

    ctx.beginPath();
    ctx.arc(footX, headY - 1.2 * s, 6.3 * s, Math.PI * 0.92, Math.PI * 2.08);
    ctx.fillStyle = '#231914';
    ctx.fill();
    ctx.restore();

    return { headX: footX, headY: headY - 10 * s };
  }

  function drawRunnerSpeechBubble(sample, headX, headY) {
    // Cycle matches RunnerMotionMath.kt (visible 3.4s out of 4.6s)
    const cycle = elapsedPlaySec % 4.6;
    if (cycle > 3.5 && isPlaying) return;

    const slot = Math.floor(elapsedPlaySec / 4.6) % 4;
    let headline = '💨 리듬 완벽해요!';
    if (sample.slope > 0.18) {
      headline = '⛰️ 업힐도 거뜬하게!';
    } else if (sample.paceSec < 292) {
      headline = '🔥 지금 미친 스피드!';
    } else if (slot === 1) {
      headline = '🏃 꾸준한 페이스 유지!';
    } else if (slot === 2) {
      headline = '🎵 경쾌한 리듬 타는 중!';
    } else if (slot === 3) {
      headline = progress > 0.78
        ? `🏁 완주가 코앞! (${Math.round(progress * 100)}%)`
        : `📍 ${sample.distKm.toFixed(1)}km 쾌조 주행!`;
    }

    const accent = paceToColor(sample.paceSec);
    const paceLabel = `${formatPaceStr(sample.paceSec)}/km`;
    const cadLabel = `${sample.spm} spm`;

    const bw = 186;
    const bh = 62;
    const floatY = Math.sin(elapsedPlaySec * 3.2) * 2.5;
    const minTopY = canvasW < 540 ? 112 : 82;
    const bx = Math.max(12, Math.min(canvasW - bw - 12, headX - bw * 0.5));
    const by = Math.max(minTopY, Math.min(canvasH - bh - 36, headY - bh - 16 + floatY));

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 14;
    drawRoundedRect(bx, by, bw, bh, 15);
    ctx.fillStyle = 'rgba(10, 17, 32, 0.92)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = `${accent}B8`;
    ctx.stroke();

    // Pointer tail
    if (cameraMode !== 'first') {
      const tx = Math.max(bx + 22, Math.min(bx + bw - 22, headX));
      ctx.beginPath();
      ctx.moveTo(tx - 7, by + bh - 0.5);
      ctx.lineTo(tx + 7, by + bh - 0.5);
      ctx.lineTo(tx, by + bh + 8);
      ctx.closePath();
      ctx.fillStyle = 'rgba(10, 17, 32, 0.92)';
      ctx.fill();
      ctx.strokeStyle = `${accent}B8`;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Headline
    ctx.font = '800 12px "Pretendard", -apple-system, sans-serif';
    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(headline, bx + bw * 0.5, by + 19);

    // Pace pill
    const pillY = by + 33;
    drawRoundedRect(bx + 12, pillY, 76, 21, 9);
    ctx.fillStyle = `${accent}30`;
    ctx.fill();
    ctx.strokeStyle = `${accent}95`;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(bx + 22, pillY + 10.5, 3, 0, Math.PI * 2);
    ctx.fillStyle = accent;
    ctx.fill();

    ctx.font = '800 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#FFFFFF';
    ctx.textAlign = 'left';
    ctx.fillText(paceLabel, bx + 29, pillY + 11);

    // Cadence pill
    drawRoundedRect(bx + 96, pillY, 78, 21, 9);
    ctx.fillStyle = 'rgba(167, 139, 250, 0.22)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(167, 139, 250, 0.65)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.font = '800 10.5px "JetBrains Mono", monospace';
    ctx.fillStyle = '#EDE9FE';
    ctx.textAlign = 'center';
    ctx.fillText(cadLabel, bx + 135, pillY + 11);

    ctx.restore();
  }

  function renderFrame(sample) {
    const atm = getAtmospherePalette();

    // Sky backdrop (matches time-of-day atmosphere)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, canvasH);
    skyGrad.addColorStop(0, atm.skyTop);
    skyGrad.addColorStop(0.52, atm.skyMid);
    skyGrad.addColorStop(1, atm.skyBot);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Horizon glow
    const glow = ctx.createRadialGradient(
      canvasW * 0.5,
      canvasH * 0.44,
      18,
      canvasW * 0.5,
      canvasH * 0.44,
      canvasW * 0.58
    );
    glow.addColorStop(0, atm.glow);
    glow.addColorStop(1, 'rgba(9, 13, 22, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvasW, canvasH);

    const project = makeProjector();

    // Project all terrain vertices
    const projGrid = [];
    for (let gz = 0; gz < GRID_N; gz++) {
      const pRow = [];
      for (let gx = 0; gx < GRID_N; gx++) {
        const v = vertices[gz][gx];
        pRow.push(project(v.x, v.y, v.z));
      }
      projGrid.push(pRow);
    }

    // Collect & depth-sort terrain quads back-to-front
    const quads = [];
    for (let gz = 0; gz < GRID_N - 1; gz++) {
      for (let gx = 0; gx < GRID_N - 1; gx++) {
        const p0 = projGrid[gz][gx];
        const p1 = projGrid[gz][gx + 1];
        const p2 = projGrid[gz + 1][gx + 1];
        const p3 = projGrid[gz + 1][gx];
        if (!p0 || !p1 || !p2 || !p3) continue;

        const v0 = vertices[gz][gx];
        const v1 = vertices[gz][gx + 1];
        const v2 = vertices[gz + 1][gx + 1];
        const v3 = vertices[gz + 1][gx];
        const avgY = (v0.y + v1.y + v2.y + v3.y) * 0.25;
        const depth = (p0.cz + p1.cz + p2.cz + p3.cz) * 0.25;
        const isRiver = avgY < -1.3;
        quads.push({ p0, p1, p2, p3, avgY, depth, isRiver });
      }
    }

    quads.sort((a, b) => b.depth - a.depth);

    ctx.lineWidth = 1;
    for (let i = 0; i < quads.length; i++) {
      const q = quads[i];
      const { fill, stroke } = getQuadColors(q.avgY, q.isRiver, atm);
      ctx.beginPath();
      ctx.moveTo(q.p0.sx, q.p0.sy);
      ctx.lineTo(q.p1.sx, q.p1.sy);
      ctx.lineTo(q.p2.sx, q.p2.sy);
      ctx.lineTo(q.p3.sx, q.p3.sy);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.stroke();
    }

    // Depth-sorted 3D buildings & pine trees
    const visibleProps = [];
    for (let i = 0; i < props.length; i++) {
      const p = props[i];
      const pBase = project(p.x, p.y, p.z);
      const pTop = project(p.x, p.y + p.h, p.z);
      if (!pBase || !pTop) continue;
      if (pBase.sx < -90 || pBase.sx > canvasW + 90) continue;
      visibleProps.push({ p, pBase, pTop, depth: pBase.cz });
    }
    visibleProps.sort((a, b) => b.depth - a.depth);

    for (let i = 0; i < visibleProps.length; i++) {
      const item = visibleProps[i];
      if (item.p.type === 'building') {
        drawBuildingProp(item.p, item.pBase, item.pTop, atm);
      } else {
        drawTreeProp(item.p, item.pBase, item.pTop, atm);
      }
    }

    // Project route points
    const projRoute = routePoints.map((pt) => project(pt.x, pt.y, pt.z));

    // Upcoming track (dark asphalt shoulder + faint dashed center)
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = sample.idx; i < ROUTE_COUNT - 1; i++) {
      const a = projRoute[i];
      const b = projRoute[i + 1];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.lineWidth = Math.max(4, Math.min(14, a.scale * 0.24));
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.52)';
      ctx.stroke();
    }
    ctx.setLineDash([5, 6]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.34)';
    for (let i = sample.idx; i < ROUTE_COUNT - 1; i++) {
      const a = projRoute[i];
      const b = projRoute[i + 1];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }
    ctx.restore();

    // Traversed route: dark asphalt border + vivid pace heatmap ribbon
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < sample.idx; i++) {
      const a = projRoute[i];
      const b = projRoute[i + 1];
      if (!a || !b) continue;
      const col = paceToColor(routePoints[i].paceSec);
      const trackW = Math.max(4.5, Math.min(18, a.scale * 0.3));

      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.lineWidth = trackW + 5;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.lineWidth = trackW;
      ctx.strokeStyle = col;
      ctx.stroke();
    }

    // Partial segment up to runner
    const runnerProj = project(sample.x, sample.y, sample.z);
    const groundProj = project(sample.x, sample.groundY + 0.5, sample.z);
    const prevProj = projRoute[sample.idx];
    if (runnerProj && prevProj) {
      const col = paceToColor(sample.paceSec);
      const trackW = Math.max(4.5, Math.min(18, runnerProj.scale * 0.3));
      ctx.beginPath();
      ctx.moveTo(prevProj.sx, prevProj.sy);
      ctx.lineTo(runnerProj.sx, runnerProj.sy);
      ctx.lineWidth = trackW + 5;
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(prevProj.sx, prevProj.sy);
      ctx.lineTo(runnerProj.sx, runnerProj.sy);
      ctx.lineWidth = trackW;
      ctx.strokeStyle = col;
      ctx.stroke();
    }

    // Start marker (Emerald)
    const startProj = projRoute[0];
    if (startProj) {
      ctx.beginPath();
      ctx.arc(startProj.sx, startProj.sy, 6.5, 0, Math.PI * 2);
      ctx.fillStyle = '#10B981';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#090D16';
      ctx.stroke();
    }

    // 3D Runner Avatar + Floating Speech Bubble
    if (cameraMode === 'first') {
      drawRunnerSpeechBubble(sample, canvasW * 0.5, 165);
    } else if (runnerProj) {
      const head = drawRunnerAvatar(sample, runnerProj, groundProj);
      drawRunnerSpeechBubble(sample, head.headX, head.headY);
    }
  }

  function syncPlayButtonIcon() {
    if (!playPauseBtn) return;
    playPauseBtn.setAttribute('aria-label', isPlaying ? '일시정지' : '재생');
    playPauseBtn.innerHTML = isPlaying
      ? '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>'
      : '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>';
  }

  // Bind UI controls
  timeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      timeOfDay = btn.getAttribute('data-time-of-day') || 'sunset';
      timeBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active-amber', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  camBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      cameraMode = btn.getAttribute('data-cam-mode') || 'third';
      manualYaw = 0;
      manualPitch = 0;
      camBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  styleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      mapStyle = btn.getAttribute('data-map-style') || 'procedural';
      styleBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active-sky', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  speedBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      replaySpeed = Number(btn.getAttribute('data-replay-speed')) || 1;
      speedBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    });
  });

  if (playPauseBtn) {
    syncPlayButtonIcon();
    playPauseBtn.addEventListener('click', () => {
      isPlaying = !isPlaying;
      syncPlayButtonIcon();
    });
  }

  if (resetDemoBtn) {
    resetDemoBtn.addEventListener('click', () => {
      progress = 0;
      elapsedPlaySec = 0.6;
      manualYaw = 0;
      manualPitch = 0;
      const sample = sampleRoute(progress);
      updateCamera(sample, 0.05);
      updateHud(sample);
      renderFrame(sample);
    });
  }

  if (scrubber) {
    scrubber.addEventListener('input', () => {
      progress = Number(scrubber.value) / 1000;
      const sample = sampleRoute(progress);
      updateCamera(sample, 0.05);
      updateHud(sample);
      renderFrame(sample);
    });
  }

  // Drag-to-orbit interactions
  stage.addEventListener('pointerdown', (e) => {
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragOriginYaw = manualYaw;
    dragOriginPitch = manualPitch;
    if (stage.setPointerCapture) {
      try {
        stage.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture failures on synthetic clicks
      }
    }
  });

  stage.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartX;
    const dy = e.clientY - dragStartY;
    manualYaw = dragOriginYaw + dx * 0.0065;
    manualPitch = Math.max(-0.55, Math.min(0.65, dragOriginPitch + dy * 0.0045));
  });

  function stopDrag() {
    isDragging = false;
  }
  stage.addEventListener('pointerup', stopDrag);
  stage.addEventListener('pointercancel', stopDrag);
  stage.addEventListener('dblclick', () => {
    manualYaw = 0;
    manualPitch = 0;
  });

  // Pause RAF when scrolled off-screen
  if ('IntersectionObserver' in window) {
    const demoObs = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0] ? entries[0].isIntersecting : true;
        if (isVisible && !rafId) {
          lastFrameMs = performance.now();
          rafId = requestAnimationFrame(tick);
        }
      },
      { threshold: 0.05 }
    );
    demoObs.observe(stage);
  }

  function tick(nowMs) {
    if (!isVisible || document.visibilityState === 'hidden') {
      rafId = null;
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;

    if (isPlaying) {
      progress += dt * 0.032 * replaySpeed;
      if (progress > 1) progress = 0;
      elapsedPlaySec += dt;
      stridePhase += dt * 10.5 * Math.pow(replaySpeed, 0.55);
    }

    const sample = sampleRoute(progress);
    updateCamera(sample, dt);
    updateHud(sample);
    renderFrame(sample);

    rafId = requestAnimationFrame(tick);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && isVisible && !rafId) {
      lastFrameMs = performance.now();
      rafId = requestAnimationFrame(tick);
    }
  });

  // Initial paint
  const initialSample = sampleRoute(progress);
  updateCamera(initialSample, 0.1);
  updateHud(initialSample);
  renderFrame(initialSample);
  rafId = requestAnimationFrame(tick);
}

/* ============================================================================
   Bootstrap
   ============================================================================ */
document.addEventListener('DOMContentLoaded', () => {
  const yearEl = document.getElementById('currentYear');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  initThemeToggle();
  initMobileNav();
  initLaunchCtasAndModal();

  const lightbox = createLightboxController();
  initHeroShowcase(lightbox);
  initScreenShowcase(lightbox);

  initFaq();
  initScrollReveal();
  initTerrainDemo();
});
