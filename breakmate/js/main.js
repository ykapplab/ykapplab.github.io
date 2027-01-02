/* ==========================================================================
   BreakMate (캐릭터 휴식 알림) — Interactive Demo & Release Resolver
   ========================================================================== */

(() => {
  const htmlEl = document.documentElement;
  const themeToggleBtn = document.getElementById("themeToggleBtn");
  const mobileMenuBtn = document.getElementById("mobileMenuBtn");
  const navDrawer = document.getElementById("navDrawer");
  const toastEl = document.getElementById("toast");

  const GITHUB_LATEST_API = "https://api.github.com/repos/ykapplab/BreakMate/releases/latest";

  let releaseMeta = {
    version: "1.3.4",
    releaseDate: "2027-01-02",
    downloadUrl: "https://github.com/ykapplab/BreakMate/releases/download/v1.3.4/BreakMateSetup-v1.3.4.exe",
    fileName: "BreakMateSetup-v1.3.4.exe",
    fileSizeBytes: 74032561,
    sha256: "ddcc1e6fe125153f0eced66e9bf590737b94c62dd6709e5522b85619d9421541",
    portableUrl: "https://github.com/ykapplab/BreakMate/releases/download/v1.3.4/BreakMate-v1.3.4-win-x64.zip",
    portableFileName: "BreakMate-v1.3.4-win-x64.zip",
    portableSizeBytes: 24749881,
    portableSha256: "0c4a737186fded4d5f8f5bf73017ac6a7e4665626d6dd285397d2eecbe683371",
    releasePageUrl: "https://github.com/ykapplab/BreakMate/releases/tag/v1.3.4"
  };

  // v1.3.4 actual bundled 10 characters (public display keeps neutral original persona labels per Legal review)
  const CHARACTERS = [
    { id: "navy_suit", name: "지우", role: "팀 리더", desc: "네이비 수트 · 당당한 포즈", hasWalk: true, hasTurn: true },
    { id: "fight_girl", name: "하나", role: "화이팅 리더", desc: "화이트 오프숄더 · 파이팅 포즈", hasWalk: true, hasTurn: true },
    { id: "tablet_designer", name: "유나", role: "크리에이티브 디자이너", desc: "베이지 자켓 · 태블릿 & 펜", hasWalk: true, hasTurn: true },
    { id: "clipboard_girl", name: "서연", role: "체크리스트 매니저", desc: "시스루 블라우스 · 클립보드", hasWalk: true, hasTurn: true },
    { id: "brown_skirt", name: "민지", role: "차분한 비서", desc: "브라운 스커트 · 온화한 미소", hasWalk: true, hasTurn: true },
    { id: "navy_elegance", name: "수아", role: "엘레강스 오피스", desc: "시스루 셔츠 · 네이비 스커트", hasWalk: true, hasTurn: true },
    { id: "legal_advisor", name: "하은", role: "법률 어드바이저", desc: "하늘색 재킷 · 스카프 오피스", hasWalk: true, hasTurn: false },
    { id: "sns_creator", name: "예린", role: "SNS 크리에이터", desc: "핑크 시스루 · 브라운 스커트", hasWalk: true, hasTurn: false },
    { id: "rose_knit", name: "다은", role: "니트 원피스 모델", desc: "로즈베이지 니트 원피스", hasWalk: false, hasTurn: false },
    { id: "karina_ai", name: "AI 오퍼레이터", role: "가상 오퍼레이터 (앱 내 포함)", desc: "헤드셋 · 홀로그램 인터페이스", hasWalk: true, hasTurn: true }
  ];

  // Sample lines matching BreakMate.Models.MessageLibrary
  const BREAK_LINES = [
    ["잠깐! 모니터랑 연애 금지~ 15분만 헤어져 주세요 ☕", "눈도 어깨도 지금 살짝 삐졌대요. 창밖 먼 곳 보며 기지개 쭉!"],
    ["CPU도 열 식히는데, 뇌라고 철갑인가요? 🧊", "물 한 잔 천천히 마시고 어깨에 들어간 힘 쭉 빼고 쉬어요."],
    ["Ctrl+S 한 번 누르고, 의자에서 탈출할 시간이에요! 💾", "손목 탈탈, 목 좌우로 천천히 돌리기 5초만 해볼까요?"],
    ["집중력 배터리 방전 직전! 고속 충전 들어갑니다 🔋", "눈을 감고 심호흡 세 번만 하면 머리가 훨씬 맑아져요."],
    ["거북목 경보 발령! 턱 살짝 당기고 휴식 모드 ON 🐢", "모니터에서 시선을 떼고 15분만 편하게 쉬어요."],
    ["딩동~ 휴식 요정이 출근했습니다! 업무는 잠시 정지 🧚", "키보드에서 손 떼고 기지개 크게 한 번 켜볼까요?"],
    ["오늘 진짜 열심히 하셨어요! 잠깐 숨 돌릴 자격 충분함 ✨", "좋아하는 노래 한 곡 듣거나 멍때려도 지금은 완전 합법!"],
    ["잠깐 멈추는 것도 실력이에요. 훌륭한 페이스 유지 중! 🏅", "편안히 숨을 내쉬면서 15분 동안 재충전해요."]
  ];

  const RETURN_LINES = [
    ["이제 일하셔요죠~", "휴식 완료! 다시 50분 멋지게 집중해볼까요?"],
    ["충전 100% 완료! 자, 다시 실력 발휘하실 시간이에요 💪", "제가 옆에서 조용히 응원하고 있을게요. 파이팅!"],
    ["기지개 마저 펴고~ 자, 천천히 다시 일하셔요죠! ☕", "조급해하지 말고 한 단계씩 편하게 풀어나가요."],
    ["좋아, 에너지 완충 확인! 지금부터 다시 프로 모드! 🚀", "차분하고 단단하게, 50분 동안 즐겁게 몰입해요."],
    ["미소 한 번 받으시고~ 이제 딴짓 끝, 집중 모드 ON! ⚡", "방금 푹 쉰 덕분에 머리 회전이 훨씬 빨라질 거예요."],
    ["자, 활짝 웃으며 시작! 오늘도 최고로 빛나주세요! ✨", "다시 50분 집중 출발! 언제나 응원해요."]
  ];

  const POKE_LINES = [
    "간지러워요! 지금은 일 말고 푹 쉬는 시간이에요~",
    "응원 서비스 완료! 혹시 물 한 잔 드셨어요?",
    "톡톡~ 누르시면 집중력 대신 귀여움이 충전됩니다!",
    "스트레칭 하셨죠? 저 다 보고 있어요~",
    "앗, 들켰다! 얼른 어깨 한 번 쭉 펴주세요!",
    "잠깐 눈 감고 10초만 쉬었다 오세요, 약속!"
  ];

  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => toastEl.classList.remove("show"), 2500);
  }

  function compareSemver(a, b) {
    const pa = String(a || "0.0.0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
    const pb = String(b || "0.0.0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) !== (pb[i] || 0)) return (pa[i] || 0) - (pb[i] || 0);
    }
    return 0;
  }

  function formatBytes(bytes) {
    if (!bytes || bytes <= 0) return "-";
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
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
      { threshold: 0.1 }
    );
    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("visible"));
  }

  // FAQ Accordion
  document.querySelectorAll(".faq-question").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const answer = item?.querySelector(".faq-answer");
      if (!item || !answer) return;
      const isOpen = item.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(isOpen));
      answer.style.maxHeight = isOpen ? `${answer.scrollHeight + 24}px` : "0px";
    });
  });

  // ========================================================================
  // Interactive BreakMate Desktop Simulator
  // ========================================================================
  const demoStage = document.getElementById("demoStage");
  const demoActor = document.getElementById("demoActor");
  const demoActorImg = document.getElementById("demoActorImg");
  const demoBubble = document.getElementById("demoBubble");
  const demoBadge = document.getElementById("demoBadge");
  const demoBadgeText = document.getElementById("demoBadgeText");
  const demoTimerPill = document.getElementById("demoTimerPill");
  const demoBubbleTitle = document.getElementById("demoBubbleTitle");
  const demoBubbleSub = document.getElementById("demoBubbleSub");
  const demoProgressFill = document.getElementById("demoProgressFill");
  const demoProgressPct = document.getElementById("demoProgressPct");
  const demoProgressLabel = document.getElementById("demoProgressLabel");
  const demoHudStatus = document.getElementById("demoHudStatus");

  const heightSlider = document.getElementById("heightSlider");
  const heightLabel = document.getElementById("heightLabel");
  const distSlider = document.getElementById("distSlider");
  const distLabel = document.getElementById("distLabel");
  const charGrid = document.getElementById("charGrid");

  let activeChar = CHARACTERS[0];
  let direction = "right"; // right -> left default (v1.3.4)
  let heightPct = 20; // v1.3.4 default 20% (mapped visually to legible min in mini monitor)
  let distPct = 10; // v1.3.4 default 10%
  let fpsMode = 60;
  let animRaf = 0;
  let timerInterval = 0;
  let breakSecondsLeft = 900; // 15:00
  let totalBreakSeconds = 900;
  let breakIdx = 0;
  let returnIdx = 0;
  let pokeIdx = 0;
  let isReturnMode = false;

  // Map 15~100% height setting to comfortable demo stage height (so 20% is visibly crisp & compact)
  function computeActorHeightPx() {
    if (!demoStage) return 180;
    const sh = demoStage.clientHeight || 360;
    const visualRatio = Math.min(0.92, Math.max(0.36, 0.28 + (heightPct / 100) * 0.64));
    return Math.round(sh * visualRatio);
  }

  function formatMMSS(sec) {
    const s = Math.max(0, sec);
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function positionActorAndBubble(progressFromEdge, flipToLeft = false) {
    if (!demoStage || !demoActor || !demoBubble) return;
    const sw = demoStage.clientWidth || 800;
    const actorH = computeActorHeightPx();
    demoActor.style.height = `${actorH}px`;

    // Target anchor distance from edge (10% ~ 50% maps cleanly in preview)
    const targetFromEdge = sw * (0.04 + (distPct / 100) * 0.52);
    const startFromEdge = -actorH * 0.85;
    const currentFromEdge = startFromEdge + (targetFromEdge - startFromEdge) * progressFromEdge;

    if (direction === "right") {
      demoActor.style.left = "auto";
      demoActor.style.right = `${currentFromEdge}px`;
      demoActor.style.transform = flipToLeft ? "scaleX(-1)" : "scaleX(1)";
      const bubbleRight = Math.min(Math.max(12, targetFromEdge + actorH * 0.44), Math.max(16, sw - 372));
      demoBubble.style.left = "auto";
      demoBubble.style.right = `${bubbleRight}px`;
    } else {
      demoActor.style.right = "auto";
      demoActor.style.left = `${currentFromEdge}px`;
      demoActor.style.transform = flipToLeft ? "scaleX(-1)" : "scaleX(1)";
      const bubbleLeft = Math.min(Math.max(12, targetFromEdge + actorH * 0.44), Math.max(16, sw - 372));
      demoBubble.style.right = "auto";
      demoBubble.style.left = `${bubbleLeft}px`;
    }
  }

  function stopWalkAnim() {
    if (animRaf) cancelAnimationFrame(animRaf);
    animRaf = 0;
  }

  function updateProgressUI() {
    const pct = totalBreakSeconds > 0 ? Math.max(0, Math.min(100, (breakSecondsLeft / totalBreakSeconds) * 100)) : 100;
    if (isReturnMode) {
      if (demoProgressFill) demoProgressFill.style.width = "100%";
      if (demoProgressPct) demoProgressPct.textContent = "완료";
      if (demoProgressLabel) demoProgressLabel.textContent = "휴식 완료! 복귀할 시간";
      if (demoTimerPill) demoTimerPill.textContent = "GO!";
    } else {
      if (demoProgressFill) demoProgressFill.style.width = `${pct.toFixed(1)}%`;
      if (demoProgressPct) demoProgressPct.textContent = `${Math.round(pct)}%`;
      if (demoProgressLabel) demoProgressLabel.textContent = "남은 휴식 시간";
      if (demoTimerPill) demoTimerPill.textContent = formatMMSS(breakSecondsLeft);
    }
  }

  function startDemoCountdown() {
    clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      if (isReturnMode) return;
      if (breakSecondsLeft > 0) {
        breakSecondsLeft -= 1;
        updateProgressUI();
      } else {
        showReturnDemo(false);
      }
    }, 1000);
  }

  function showBreakDemo(shouldWalk = true) {
    stopWalkAnim();
    isReturnMode = false;
    const [title, sub] = BREAK_LINES[breakIdx % BREAK_LINES.length];
    breakIdx += 1;

    if (demoBadge) demoBadge.className = "bm-badge";
    if (demoBadgeText) demoBadgeText.textContent = `휴식 알림 · ${activeChar.name}`;
    if (demoBubbleTitle) demoBubbleTitle.textContent = title;
    if (demoBubbleSub) demoBubbleSub.textContent = sub;
    if (demoHudStatus) demoHudStatus.textContent = `${activeChar.name} · 높이 ${heightPct}% · 거리 ${distPct}% · ${fpsMode} FPS`;
    updateProgressUI();
    startDemoCountdown();

    if (!shouldWalk || !demoActor || !demoActorImg || !demoBubble) {
      demoActor?.classList.add("breathing");
      if (demoActorImg) demoActorImg.src = `assets/images/chars/${activeChar.id}.webp`;
      positionActorAndBubble(1, false);
      demoBubble?.classList.add("visible");
      return;
    }

    demoBubble.classList.remove("visible");
    demoActor.classList.remove("breathing");

    const walkMs = 1350;
    const turnMs = 460;
    const startTime = performance.now();
    let frameIndex = -1;

    const tick = (now) => {
      const elapsed = now - startTime;
      if (elapsed < walkMs) {
        const t = elapsed / walkMs;
        const ease = 1 - Math.pow(1 - t, 2.2);
        if (activeChar.hasWalk) {
          const step = Math.floor(t * 8) % 4;
          if (step !== frameIndex) {
            frameIndex = step;
            demoActorImg.src = `assets/images/walk/${activeChar.id}_walk_${step}.webp`;
          }
          positionActorAndBubble(ease, direction === "left");
        } else {
          demoActorImg.src = `assets/images/chars/${activeChar.id}.webp`;
          positionActorAndBubble(ease, false);
        }
        animRaf = requestAnimationFrame(tick);
      } else if (elapsed < walkMs + turnMs) {
        const p = (elapsed - walkMs) / turnMs;
        if (activeChar.hasTurn && p < 0.55) {
          demoActorImg.src = `assets/images/walk/${activeChar.id}_turn.webp`;
          positionActorAndBubble(1, direction === "left");
        } else {
          demoActorImg.src = `assets/images/chars/${activeChar.id}.webp`;
          positionActorAndBubble(1, false);
        }
        animRaf = requestAnimationFrame(tick);
      } else {
        demoActorImg.src = `assets/images/chars/${activeChar.id}.webp`;
        positionActorAndBubble(1, false);
        demoActor.classList.add("breathing");
        demoBubble.classList.add("visible");
        animRaf = 0;
      }
    };
    animRaf = requestAnimationFrame(tick);
  }

  function showReturnDemo(inPlace = true) {
    stopWalkAnim();
    isReturnMode = true;
    const [title, sub] = RETURN_LINES[returnIdx % RETURN_LINES.length];
    returnIdx += 1;

    if (demoBadge) demoBadge.className = "bm-badge return";
    if (demoBadgeText) demoBadgeText.textContent = `복귀 알림 · ${activeChar.name}`;
    if (demoBubbleTitle) demoBubbleTitle.textContent = title;
    if (demoBubbleSub) demoBubbleSub.textContent = sub;
    if (demoHudStatus) demoHudStatus.textContent = `제자리 복귀 전환 · ${activeChar.name} · GO!`;
    updateProgressUI();

    if (inPlace) {
      if (demoActorImg) demoActorImg.src = `assets/images/chars/${activeChar.id}.webp`;
      positionActorAndBubble(1, false);
      demoActor?.classList.add("breathing");
      demoBubble?.classList.add("visible");
    } else {
      showBreakDemo(false);
    }
  }

  function renderCharacterGallery() {
    if (!charGrid) return;
    charGrid.innerHTML = "";
    CHARACTERS.forEach((c) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = `char-card${c.id === activeChar.id ? " active" : ""}`;
      card.setAttribute("data-char-id", c.id);
      card.innerHTML = `
        <div class="char-thumb-wrap">
          <img src="assets/images/chars/${c.id}.webp" alt="BreakMate 캐릭터 ${c.name} (${c.role})" loading="lazy" />
        </div>
        <div class="char-name">${c.name}</div>
        <div class="char-role">${c.role}</div>
        <div class="char-desc">${c.desc}</div>
      `;
      card.addEventListener("click", () => {
        activeChar = c;
        document.querySelectorAll(".char-card").forEach((el) => el.classList.remove("active"));
        card.classList.add("active");
        const heroCharImg = document.getElementById("heroCharImg");
        if (heroCharImg) heroCharImg.src = `assets/images/chars/${c.id}.webp`;
        showToast(`${c.name} (${c.role}) 선택! 미리보기로 이동합니다.`);
        const demoSection = document.getElementById("demo");
        if (demoSection && window.scrollY > demoSection.offsetTop + 120) {
          demoSection.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        showBreakDemo(true);
      });
      charGrid.appendChild(card);
    });
  }

  // Click character in demo stage for poke quip
  if (demoActor) {
    demoActor.addEventListener("click", () => {
      const msg = POKE_LINES[pokeIdx % POKE_LINES.length];
      pokeIdx += 1;
      if (demoBubbleTitle) demoBubbleTitle.textContent = msg;
      if (demoBubbleSub) demoBubbleSub.textContent = `클릭 반응 대사 8종 중 하나 · ${activeChar.name}`;
      demoBubble?.classList.add("visible");
      demoActor.classList.remove("poked");
      void demoActor.offsetWidth;
      demoActor.classList.add("poked");
    });
  }

  document.getElementById("btnPlayBreak")?.addEventListener("click", () => {
    breakSecondsLeft = 900;
    totalBreakSeconds = 900;
    showBreakDemo(true);
  });
  document.getElementById("btnPlayReturn")?.addEventListener("click", () => showReturnDemo(true));
  document.getElementById("btnPickRandom")?.addEventListener("click", () => {
    const pool = CHARACTERS.filter((c) => c.id !== activeChar.id);
    activeChar = pool[Math.floor(Math.random() * pool.length)];
    document.querySelectorAll(".char-card").forEach((el) => {
      el.classList.toggle("active", el.getAttribute("data-char-id") === activeChar.id);
    });
    const heroCharImg = document.getElementById("heroCharImg");
    if (heroCharImg) heroCharImg.src = `assets/images/chars/${activeChar.id}.webp`;
    showToast(`🎲 랜덤 뽑기 결과: ${activeChar.name} (${activeChar.role})`);
    showBreakDemo(true);
  });
  document.getElementById("btnBubbleExtend")?.addEventListener("click", () => {
    isReturnMode = false;
    breakSecondsLeft += 300;
    totalBreakSeconds = Math.max(totalBreakSeconds, breakSecondsLeft);
    updateProgressUI();
    showToast("휴식 시간이 +5분 연장되었어요.");
  });
  document.getElementById("btnBubbleHide")?.addEventListener("click", () => {
    demoBubble?.classList.remove("visible");
    showToast("잠시 숨기기 — [휴식 걷기 테스트]로 다시 부를 수 있어요.");
  });
  document.getElementById("btnBubbleWork")?.addEventListener("click", () => showReturnDemo(true));

  // Direction toggle
  document.querySelectorAll("[data-dir]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-dir]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      direction = btn.getAttribute("data-dir") || "right";
      showBreakDemo(true);
    });
  });

  // FPS mode preview buttons
  document.querySelectorAll("[data-fps]").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-fps]").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      fpsMode = Number(btn.getAttribute("data-fps")) || 60;
      if (demoHudStatus) {
        demoHudStatus.textContent = `${activeChar.name} · 높이 ${heightPct}% · 거리 ${distPct}% · ${fpsMode} FPS`;
      }
      showToast(`애니메이션 모드 미리보기: ${fpsMode} FPS`);
    });
  });

  // Sliders & presets
  if (heightSlider) {
    heightSlider.addEventListener("input", () => {
      heightPct = Number(heightSlider.value) || 20;
      const fhdPx = Math.round((1080 * heightPct) / 100);
      if (heightLabel) heightLabel.textContent = `${heightPct}% (${fhdPx}px @FHD)`;
      document.querySelectorAll("[data-height-preset]").forEach((p) => {
        p.classList.toggle("active", Number(p.getAttribute("data-height-preset")) === heightPct);
      });
      positionActorAndBubble(1, false);
      if (demoHudStatus) demoHudStatus.textContent = `${activeChar.name} · 높이 ${heightPct}% · 거리 ${distPct}% · ${fpsMode} FPS`;
    });
  }

  document.querySelectorAll("[data-height-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = Number(btn.getAttribute("data-height-preset")) || 20;
      heightPct = val;
      if (heightSlider) heightSlider.value = String(val);
      const fhdPx = Math.round((1080 * heightPct) / 100);
      if (heightLabel) heightLabel.textContent = `${heightPct}% (${fhdPx}px @FHD)`;
      document.querySelectorAll("[data-height-preset]").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      positionActorAndBubble(1, false);
    });
  });

  if (distSlider) {
    distSlider.addEventListener("input", () => {
      distPct = Number(distSlider.value) || 10;
      if (distLabel) distLabel.textContent = `${distPct}%`;
      positionActorAndBubble(1, false);
      if (demoHudStatus) demoHudStatus.textContent = `${activeChar.name} · 높이 ${heightPct}% · 거리 ${distPct}% · ${fpsMode} FPS`;
    });
  }

  window.addEventListener("resize", () => {
    if (!animRaf) positionActorAndBubble(1, false);
  });

  // ========================================================================
  // Download Modal & Release Resolver
  // ========================================================================
  const downloadModal = document.getElementById("downloadModal");
  const modalCloseBtn = document.getElementById("modalCloseBtn");
  const modalVersionEl = document.getElementById("modalVersion");
  const modalFileNameEl = document.getElementById("modalFileName");
  const modalFileSizeEl = document.getElementById("modalFileSize");
  const modalShaEl = document.getElementById("modalSha256");
  const modalDirectBtn = document.getElementById("modalDirectDownloadBtn");
  const modalPortableBtn = document.getElementById("modalPortableDownloadBtn");
  const modalPortableInfo = document.getElementById("modalPortableInfo");
  const copyShaBtn = document.getElementById("copyShaBtn");
  const copyEmailBtn = document.getElementById("copyEmailBtn");

  function syncReleaseMetadata() {
    const verLabel = `v${releaseMeta.version}`;
    const setupFile = releaseMeta.fileName || `BreakMateSetup-v${releaseMeta.version}.exe`;
    document.querySelectorAll(".bm-ver").forEach((el) => (el.textContent = verLabel));
    document.querySelectorAll(".bm-filename").forEach((el) => (el.textContent = setupFile));
    document.querySelectorAll(".bm-size").forEach((el) => (el.textContent = formatBytes(releaseMeta.fileSizeBytes)));
    document.querySelectorAll(".bm-zip-size").forEach((el) => (el.textContent = formatBytes(releaseMeta.portableSizeBytes)));

    if (modalVersionEl) modalVersionEl.textContent = `${verLabel} (${releaseMeta.releaseDate})`;
    if (modalFileNameEl) modalFileNameEl.textContent = setupFile;
    if (modalFileSizeEl) modalFileSizeEl.textContent = formatBytes(releaseMeta.fileSizeBytes);
    if (modalShaEl) modalShaEl.textContent = releaseMeta.sha256 || "GitHub Releases 공식 배포본";
    if (modalDirectBtn && releaseMeta.downloadUrl) modalDirectBtn.href = releaseMeta.downloadUrl;
    if (modalPortableBtn && releaseMeta.portableUrl) modalPortableBtn.href = releaseMeta.portableUrl;
    if (modalPortableInfo && releaseMeta.portableFileName) {
      modalPortableInfo.textContent = `${releaseMeta.portableFileName} (${formatBytes(releaseMeta.portableSizeBytes)})`;
    }
  }

  document.querySelectorAll("[data-download-cta]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      if (releaseMeta.downloadUrl) {
        e.preventDefault();
        window.open(releaseMeta.downloadUrl, "_blank", "noopener,noreferrer");
      }
    });
  });

  document.querySelectorAll("[data-portable-cta]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      if (releaseMeta.portableUrl) {
        e.preventDefault();
        window.open(releaseMeta.portableUrl, "_blank", "noopener,noreferrer");
      }
    });
  });

  document.querySelectorAll("[data-open-modal]").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      syncReleaseMetadata();
      if (downloadModal) {
        downloadModal.classList.add("open");
        downloadModal.setAttribute("aria-hidden", "false");
      }
    });
  });

  function closeModal() {
    if (!downloadModal) return;
    downloadModal.classList.remove("open");
    downloadModal.setAttribute("aria-hidden", "true");
  }

  modalCloseBtn?.addEventListener("click", closeModal);
  downloadModal?.addEventListener("click", (e) => {
    if (e.target === downloadModal) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  copyShaBtn?.addEventListener("click", async () => {
    if (!releaseMeta.sha256) return;
    try {
      await navigator.clipboard.writeText(releaseMeta.sha256);
      showToast("설치 파일 SHA-256 체크섬을 복사했습니다.");
    } catch {
      showToast("체크섬 복사에 실패했습니다.");
    }
  });

  copyEmailBtn?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText("ykapp.lab@gmail.com");
      showToast("이메일(ykapp.lab@gmail.com)을 복사했습니다.");
    } catch {
      showToast("이메일 복사에 실패했습니다.");
    }
  });

  // Load version.json + verify latest GitHub Release tag
  fetch("version.json", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (data && data.version) {
        releaseMeta = { ...releaseMeta, ...data };
        syncReleaseMetadata();
      }
    })
    .catch(() => syncReleaseMetadata())
    .finally(() => {
      fetch(GITHUB_LATEST_API, { headers: { Accept: "application/vnd.github+json" } })
        .then((res) => (res.ok ? res.json() : null))
        .then((gh) => {
          if (!gh || !gh.tag_name || !Array.isArray(gh.assets)) return;
          const ghVer = String(gh.tag_name).replace(/^v/i, "");
          const setupAsset = gh.assets.find((a) => /setup.*\.exe$/i.test(a.name)) || gh.assets.find((a) => /\.exe$/i.test(a.name));
          const zipAsset = gh.assets.find((a) => /\.zip$/i.test(a.name));
          if (!setupAsset) return;
          if (compareSemver(ghVer, releaseMeta.version) > 0) {
            releaseMeta = {
              ...releaseMeta,
              version: ghVer,
              releaseDate: gh.published_at ? String(gh.published_at).slice(0, 10) : releaseMeta.releaseDate,
              downloadUrl: setupAsset.browser_download_url,
              fileName: setupAsset.name,
              fileSizeBytes: setupAsset.size || releaseMeta.fileSizeBytes,
              sha256: "",
              portableUrl: zipAsset ? zipAsset.browser_download_url : releaseMeta.portableUrl,
              portableFileName: zipAsset ? zipAsset.name : releaseMeta.portableFileName,
              portableSizeBytes: zipAsset ? zipAsset.size : releaseMeta.portableSizeBytes
            };
            syncReleaseMetadata();
          }
        })
        .catch(() => {});
    });

  // Initialize
  renderCharacterGallery();
  syncReleaseMetadata();
  const yearEl = document.getElementById("currentYear");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  showBreakDemo(false);
})();
