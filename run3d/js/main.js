/**
 * RUN 3D — Official Landing Page Script (YK App Lab)
 * Zero external dependencies. Includes RELEASE_CONFIG toggle and interactive 3D terrain flyover engine.
 */

const RELEASE_CONFIG = {
  isLaunched: true,
  playStoreUrl: 'https://play.google.com/store/apps/details?id=com.run3d.app',
  contactEmail: 'ykapp.lab@gmail.com',
  appVersion: 'v1.0',
};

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
   Pre-Launch Modal & RELEASE_CONFIG CTA Wiring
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
      const subject = encodeURIComponent('[RUN 3D] 안드로이드 비공개 베타 테스터 참여 신청');
      const body = encodeURIComponent(
        '안녕하세요 YK App Lab 팀!\n\nRUN 3D 안드로이드 비공개 베타 테스트 참여를 신청합니다.\n\n- 사용 중인 Android 기기/OS 버전: \n- 주로 달리는 환경(하천변/트랙/트레일 등): \n- Google Play 계정 이메일(선택): \n'
      );
      mailtoBtn.href = `mailto:${RELEASE_CONFIG.contactEmail}?subject=${subject}&body=${body}`;
    } else {
      const subject = encodeURIComponent('[RUN 3D] Google Play 정식 출시 알림 신청');
      const body = encodeURIComponent(
        '안녕하세요 YK App Lab 팀!\n\nRUN 3D Google Play 정식 출시 시 알림을 받고 싶습니다.\n\n- 사용 기기(Android): \n- 기대되는 기능(선택): \n'
      );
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

  if (closeBtn) {
    closeBtn.addEventListener('click', closeModal);
  }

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
   App Screen Preview Tabs (#screens)
   ============================================================================ */
function initScreenTabs() {
  const tabBtns = document.querySelectorAll('[data-screen-tab]');
  const panels = document.querySelectorAll('[data-screen-panel]');
  if (!tabBtns.length || !panels.length) return;

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-screen-tab');
      tabBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      panels.forEach((panel) => {
        const match = panel.getAttribute('data-screen-panel') === target;
        panel.classList.toggle('active', match);
      });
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
    { threshold: 0.1 }
  );

  targets.forEach((el) => obs.observe(el));
}

/* ============================================================================
   Interactive 3D Terrain Flyover Canvas Engine (#demo)
   Pure 2D Canvas perspective 3D projection — smooth 60fps without WebGL risks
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

  // Procedural terrain heightfield (river basin + scenic hill climb)
  function terrainHeight(x, z) {
    const riverDist = (x * 0.72 + z * 0.68 + 46) / 28;
    const riverBed = -5.2 * Math.exp(-riverDist * riverDist);
    const mainPeak = 32 * Math.exp(-(((x - 36) * (x - 36) + (z - 16) * (z - 16)) / 2600));
    const northRidge = 20 * Math.exp(-(((x + 30) * (x + 30) + (z - 46) * (z - 46)) / 2100));
    const eastSlope = 14 * Math.exp(-(((x - 62) * (x - 62) + (z + 44) * (z + 44)) / 2400));
    const micro = Math.sin(x * 0.055) * Math.cos(z * 0.055) * 2.2;
    return Math.max(-5.5, riverBed + mainPeak + northRidge + eastSlope + micro);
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

    // Realistic pace variation: slower on high climbs, faster on riverside flats
    const slopeFactor = Math.max(0, groundY) / 30;
    const paceSec = Math.round(288 + slopeFactor * 68 + Math.sin(t * 14) * 14);
    const spm = Math.round(176 - slopeFactor * 10 + Math.cos(t * 12) * 4);
    const eleM = Math.round(42 + groundY * 2.6);

    routePoints.push({
      x,
      y: groundY + 1.35,
      z,
      distKm,
      eleM,
      paceSec,
      spm,
    });
  }

  // Build terrain mesh grid
  const GRID_N = 26;
  const GRID_HALF = 135;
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

  // State
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let cameraMode = 'third'; // 'first' | 'third' | 'aerial'
  let mapStyle = 'procedural'; // 'procedural' | 'satellite' | 'street'
  let replaySpeed = 1;
  let isPlaying = !prefersReducedMotion;
  let progress = 0.24;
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
  let canvasH = 440;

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
    if (paceSec < 285) return '#EF4444'; // Sprint
    if (paceSec < 312) return '#FC4C02'; // Tempo
    if (paceSec < 338) return '#F59E0B'; // Steady
    return '#10B981'; // Uphill / Recovery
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
      z: a.z + (b.z - a.z) * frac,
      distKm: a.distKm + (b.distKm - a.distKm) * frac,
      eleM: Math.round(a.eleM + (b.eleM - a.eleM) * frac),
      paceSec: Math.round(a.paceSec + (b.paceSec - a.paceSec) * frac),
      spm: Math.round(a.spm + (b.spm - a.spm) * frac),
      tx: b.x - a.x,
      ty: b.y - a.y,
      tz: b.z - a.z,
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
      const showStart = progress >= 0.01 && progress <= 0.14;
      const showFinish = progress >= 0.86 && progress <= 0.99;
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
        if (photoSub) photoSub.textContent = '5.24 km · 고도 +96m · 자동 압축 저장';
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
        x: sample.x - lookX * 3.5,
        y: sample.y + 4.8 + bob,
        z: sample.z - lookZ * 3.5,
      };
      desiredTarget = {
        x: sample.x + lookX * 42,
        y: sample.y + 2.5 - manualPitch * 22,
        z: sample.z + lookZ * 42,
      };
      camPos = desiredPos;
      camTarget = desiredTarget;
    } else if (cameraMode === 'aerial') {
      const orbitYaw = 0.65 + manualYaw;
      const dist = 178;
      const pitch = Math.max(0.35, Math.min(1.25, 0.72 + manualPitch));
      desiredPos = {
        x: Math.sin(orbitYaw) * Math.cos(pitch) * dist,
        y: Math.sin(pitch) * dist + 14,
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
      // Third-person chase camera
      const yaw = baseYaw + manualYaw;
      const backX = Math.sin(yaw);
      const backZ = Math.cos(yaw);
      const elevOffset = Math.max(12, 26 + manualPitch * 24);
      desiredPos = {
        x: sample.x - backX * 46,
        y: sample.y + elevOffset,
        z: sample.z - backZ * 46,
      };
      desiredTarget = {
        x: sample.x + backX * 20,
        y: sample.y + 2.5,
        z: sample.z + backZ * 20,
      };
      const lerp = 1 - Math.exp(-dt * 5.5);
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

    // World up (0, 1, 0) -> right = normalize(up x forward)
    let rx = forward.z;
    let ry = 0;
    let rz = -forward.x;
    const rLen = Math.hypot(rx, rz) || 1;
    rx /= rLen;
    rz /= rLen;
    const right = { x: rx, y: ry, z: rz };

    // Camera up = forward x right
    const up = {
      x: forward.y * right.z - forward.z * right.y,
      y: forward.z * right.x - forward.x * right.z,
      z: forward.x * right.y - forward.y * right.x,
    };

    const fovScale = Math.min(canvasW, canvasH) * 0.92;
    const cxCenter = canvasW * 0.5;
    const cyCenter = canvasH * 0.54;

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
      };
    };
  }

  function getQuadColors(avgY, isRiver) {
    const hNorm = Math.max(0, Math.min(1, (avgY + 4) / 36));
    if (mapStyle === 'satellite') {
      if (isRiver) {
        return { fill: 'rgba(18, 86, 126, 0.94)', stroke: 'rgba(56, 189, 248, 0.25)' };
      }
      const r = Math.round(18 + hNorm * 46);
      const g = Math.round(52 + hNorm * 38);
      const b = Math.round(44 + hNorm * 34);
      return { fill: `rgb(${r},${g},${b})`, stroke: 'rgba(255, 255, 255, 0.08)' };
    }
    if (mapStyle === 'street') {
      if (isRiver) {
        return { fill: 'rgba(14, 116, 144, 0.85)', stroke: 'rgba(56, 189, 248, 0.35)' };
      }
      const r = Math.round(28 + hNorm * 44);
      const g = Math.round(37 + hNorm * 46);
      const b = Math.round(56 + hNorm * 44);
      return { fill: `rgb(${r},${g},${b})`, stroke: 'rgba(148, 163, 184, 0.22)' };
    }
    // Procedural 3D (default signature RUN 3D wireframe + shaded elevation)
    if (isRiver) {
      return { fill: 'rgba(11, 61, 94, 0.9)', stroke: 'rgba(56, 189, 248, 0.48)' };
    }
    const r = Math.round(11 + hNorm * 20);
    const g = Math.round(19 + hNorm * 28);
    const b = Math.round(36 + hNorm * 44);
    const strokeAlpha = (0.18 + hNorm * 0.26).toFixed(2);
    return { fill: `rgb(${r},${g},${b})`, stroke: `rgba(56, 189, 248, ${strokeAlpha})` };
  }

  function renderFrame(sample) {
    // Sky backdrop
    const skyGrad = ctx.createLinearGradient(0, 0, 0, canvasH);
    if (mapStyle === 'satellite') {
      skyGrad.addColorStop(0, '#071324');
      skyGrad.addColorStop(0.55, '#10243E');
      skyGrad.addColorStop(1, '#09111E');
    } else if (mapStyle === 'street') {
      skyGrad.addColorStop(0, '#0B1220');
      skyGrad.addColorStop(0.6, '#172338');
      skyGrad.addColorStop(1, '#0A0F1C');
    } else {
      skyGrad.addColorStop(0, '#060A13');
      skyGrad.addColorStop(0.55, '#0D1729');
      skyGrad.addColorStop(1, '#070B14');
    }
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    // Subtle atmospheric horizon glow
    const glow = ctx.createRadialGradient(
      canvasW * 0.5,
      canvasH * 0.45,
      20,
      canvasW * 0.5,
      canvasH * 0.45,
      canvasW * 0.55
    );
    glow.addColorStop(0, mapStyle === 'satellite' ? 'rgba(56, 189, 248, 0.14)' : 'rgba(252, 76, 2, 0.12)');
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
        const isRiver = avgY < -1.4;
        quads.push({ p0, p1, p2, p3, avgY, depth, isRiver });
      }
    }

    quads.sort((a, b) => b.depth - a.depth);

    ctx.lineWidth = 1;
    for (let i = 0; i < quads.length; i++) {
      const q = quads[i];
      const { fill, stroke } = getQuadColors(q.avgY, q.isRiver);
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

    // Project route points
    const projRoute = routePoints.map((pt) => project(pt.x, pt.y, pt.z));

    // Draw upcoming ghost route
    ctx.save();
    ctx.setLineDash([5, 6]);
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.26)';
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

    // Draw traversed route with pace heatmap
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 0; i < sample.idx; i++) {
      const a = projRoute[i];
      const b = projRoute[i + 1];
      if (!a || !b) continue;
      const col = paceToColor(routePoints[i].paceSec);

      // Soft outer glow
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.lineWidth = 9;
      ctx.strokeStyle = `${col}33`;
      ctx.stroke();

      // Core pace ribbon
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.lineWidth = 4.2;
      ctx.strokeStyle = col;
      ctx.stroke();
    }

    // Connect partial segment up to exact runner position
    const runnerProj = project(sample.x, sample.y, sample.z);
    const prevProj = projRoute[sample.idx];
    if (runnerProj && prevProj) {
      const col = paceToColor(sample.paceSec);
      ctx.beginPath();
      ctx.moveTo(prevProj.sx, prevProj.sy);
      ctx.lineTo(runnerProj.sx, runnerProj.sy);
      ctx.lineWidth = 4.5;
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

    // Runner 3D beacon (hidden in 1st person so it doesn't obstruct camera)
    if (runnerProj && cameraMode !== 'first') {
      const groundProj = project(sample.x, sample.y - 1.35, sample.z);
      if (groundProj) {
        ctx.beginPath();
        ctx.moveTo(groundProj.sx, groundProj.sy);
        ctx.lineTo(runnerProj.sx, runnerProj.sy - 6);
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.stroke();
      }

      ctx.beginPath();
      ctx.arc(runnerProj.sx, runnerProj.sy - 6, 15, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(252, 76, 2, 0.28)';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(runnerProj.sx, runnerProj.sy - 6, 7.5, 0, Math.PI * 2);
      ctx.fillStyle = '#FC4C02';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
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
      progress += dt * 0.038 * replaySpeed;
      if (progress > 1) progress = 0;
      stridePhase += dt * 9.5 * replaySpeed;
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
  initScreenTabs();
  initFaq();
  initScrollReveal();
  initTerrainDemo();
});
