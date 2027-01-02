/**
 * 찰나(CHALNA) Windows App 메인 컨트롤러
 */
import { CONFIG } from './config.js';
import { auth } from './auth.js';
import { drive } from './drive.js';
import { db } from './db.js';
import { settings, THEMES, FONTS } from './settings.js';
import { t, SUPPORTED_LANGUAGES } from './i18n.js';
import { mapController } from './map.js';
import { RecordComposer } from './composer.js';
import { downloadMarkdownRecap, generateMarkdownRecap, exportPocketbook, exportHighlightMovie } from './studio.js';
import {
  ChalnaUI,
  DEMO_RECORDS,
  isMediaVideo,
  isMediaAudio,
  isTodoRecord,
  parseRecordLocationAndContent,
  parseRecordTags,
  parseRecordComments,
  formatDate,
  toDayKey
} from './ui.js';

class ChalnaApp {
  constructor() {
    this.currentView = 'timeline';
    this.records = [];
    this.filteredRecords = [];
    this.isDemoMode = false;
    this.ui = new ChalnaUI('main-content');
    this.composer = new RecordComposer((savedRecord) => this.handleRecordSaved(savedRecord));

    // 필터 상태
    this.searchQuery = '';
    this.selectedTag = null;
    this.selectedDateFilter = null; // 'YYYY-MM-DD'
    this.typeFilter = 'ALL'; // 'ALL' | 'TEXT' | 'PHOTO' | 'VIDEO' | 'VOICE' | 'TODO'
    this.periodFilter = 'ALL'; // 'ALL' | 'TODAY' | 'WEEK' | 'MONTH'

    // 라이트박스 모달 상태
    this.modalMediaItems = [];
    this.modalMediaIndex = 0;
    this.modalZoom = 1;

    // 자동 동기화 상태
    this.lastSyncAttemptAt = 0;
    this.autoSyncTimer = null;
    this._authRefreshAttempted = false;

    // PWA 설치 프롬프트 및 데스크톱 자동 업데이트 상태
    this.deferredInstallPrompt = null;
    this.updateState = null;
    this.updateBannerDismissedVersion = '';
  }

  async init() {
    // 1. 저장된 테마 / 폰트 / 언어 적용
    settings.applyAll();
    this.applyLocalizedStaticUI();
    this.checkPinLockOnStartup();

    // 2. 미디어 해결자 등록
    this.ui.setMediaResolver(async (fileName) => {
      const token = auth.getAccessToken();
      return await drive.getMediaUrl(token, fileName);
    });

    // 3. 전역 핸들러 바인딩
    this.bindGlobalActions();
    this.bindEvents();

    // 4. 로컬 DB 로드
    const cachedRecords = await db.getAllRecords();
    const lastSyncTime = await db.getMeta('lastSyncTime');
    if (cachedRecords && cachedRecords.length > 0) {
      this.records = cachedRecords;
      this.isDemoMode = false;
      this.updateDemoBadge();
      this.applyFilterAndRender();
      const syncSuffix = lastSyncTime ? ` · 최근 동기화 ${this.formatSyncTime(lastSyncTime)}` : '';
      this.updateSyncStatusText(`로컬 기록 ${cachedRecords.length}개${syncSuffix}`);
    } else {
      this.enableDemoMode();
    }

    // 5. 구글 인증 초기화 및 백그라운드 자동 동기화 리스너
    auth.init(() => this.setupAuthListeners());
    this.setupAutoSyncTriggers();

    // 6. PWA 서비스 워커 등록 (Electron 데스크톱 앱은 asar 내장 파일 직접 사용)
    if ('serviceWorker' in navigator) {
      if (this.isElectronEnv()) {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => r.unregister().catch(() => {}));
        }).catch(() => {});
      } else {
        navigator.serviceWorker.register('./sw.js').then((reg) => {
          reg.addEventListener('updatefound', () => {
            const nw = reg.installing;
            if (!nw) return;
            nw.addEventListener('statechange', () => {
              if (nw.state === 'installed' && navigator.serviceWorker.controller) {
                this.showToast('✨ 새 웹 버전이 준비되었습니다. 새로고침하면 최신 버전으로 적용됩니다.');
              }
            });
          });
        }).catch(() => {});
      }
    }

    // 7. PWA 설치 프롬프트 및 데스크톱 자동 업데이트 브리지 초기화
    this.setupPwaInstallHandlers();
    this.setupDesktopUpdaterBridge();

    // 8. URL 파라미터(?action=new / ?oauthPortFallback=1) 처리
    const params = new URLSearchParams(window.location.search);
    if (params.get('oauthPortFallback') === '1') {
      setTimeout(() => {
        this.showToast('ℹ️ 5173 포트가 사용 중이라 임시 포트로 열렸습니다. Google 연동 대신 ZIP 백업을 이용하거나 5173 앱 종료 후 재실행해 주세요.');
      }, 450);
    }
    if (params.get('action') === 'new') {
      setTimeout(() => this.composer.open(null, 'TEXT'), 250);
    }
  }

  isElectronEnv() {
    return /Electron/i.test(navigator.userAgent || '') || new URLSearchParams(window.location.search).get('mode') === 'win';
  }

  isStandalonePwa() {
    return Boolean(window.matchMedia?.('(display-mode: standalone)').matches || window.navigator?.standalone);
  }

  setupPwaInstallHandlers() {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      this.deferredInstallPrompt = e;
      this.updateInstallButtonVisibility();
    });
    window.addEventListener('appinstalled', () => {
      this.deferredInstallPrompt = null;
      this.updateInstallButtonVisibility();
      this.showToast('✅ 찰나 Windows 앱(PWA) 설치가 완료되었습니다!');
    });
    this.updateInstallButtonVisibility();
  }

  updateInstallButtonVisibility() {
    const btn = document.getElementById('btn-install-app');
    if (!btn) return;
    if (this.isElectronEnv() || this.isStandalonePwa()) {
      btn.classList.add('hidden');
    } else {
      btn.classList.remove('hidden');
    }
  }

  _escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  setupDesktopUpdaterBridge() {
    const bridge = window.chalnaDesktop;
    if (!bridge?.isElectron) return;
    bridge.getUpdateState().then((st) => {
      if (st) this.handleUpdateState(st);
    }).catch(() => {});
    bridge.onUpdateState((st) => {
      if (st) this.handleUpdateState(st);
    });
  }

  getUpdateStatusLabel(st) {
    if (!st) return '업데이트 확인 전';
    if (st.status === 'checking') return '새 버전 확인 중...';
    if (st.status === 'up-to-date') return `최신 버전 (v${st.currentVersion})`;
    if (st.status === 'available') return `새 버전 v${st.latestVersion} 사용 가능`;
    if (st.status === 'downloading') return `업데이트 다운로드 중... ${st.progress || 0}%`;
    if (st.status === 'verifying') return 'SHA-256 무결성 검증 중...';
    if (st.status === 'ready-to-install') return `v${st.latestVersion} 설치 준비 완료 (앱 재시작)`;
    if (st.status === 'error') return `오류: ${st.error || '확인 실패'}`;
    return `현재 버전 v${st.currentVersion}`;
  }

  handleUpdateState(state) {
    this.updateState = state;
    this.renderUpdateBanner(state);

    const statusEl = document.getElementById('set-update-status');
    const actionBtn = document.getElementById('set-update-install');
    const checkBtn = document.getElementById('set-update-check');
    if (statusEl) {
      const checkedSuffix = state.lastCheckedAt ? ` · 최근 확인 ${this.formatSyncTime(new Date(state.lastCheckedAt).getTime())}` : '';
      statusEl.innerText = `${this.getUpdateStatusLabel(state)}${checkedSuffix}`;
    }
    if (checkBtn) {
      checkBtn.disabled = state.status === 'checking' || state.status === 'downloading' || state.status === 'verifying';
    }
    if (actionBtn) {
      if (state.status === 'available') {
        actionBtn.classList.remove('hidden');
        actionBtn.disabled = false;
        actionBtn.innerText = `v${state.latestVersion} 업데이트`;
      } else if (state.status === 'downloading' || state.status === 'verifying') {
        actionBtn.classList.remove('hidden');
        actionBtn.disabled = true;
        actionBtn.innerText = state.status === 'verifying' ? '검증 중...' : `${state.progress || 0}%`;
      } else {
        actionBtn.classList.add('hidden');
      }
    }
  }

  renderUpdateBanner(state) {
    const existing = document.getElementById('chalna-update-banner');
    const showStatuses = new Set(['available', 'downloading', 'verifying', 'ready-to-install']);
    if (!state || !showStatuses.has(state.status) || (state.status === 'available' && this.updateBannerDismissedVersion === state.latestVersion)) {
      existing?.remove();
      return;
    }

    const banner = existing || document.createElement('div');
    banner.id = 'chalna-update-banner';
    banner.className = 'fixed bottom-6 left-6 z-40 w-[330px] max-w-[calc(100vw-2rem)] t-card border-2 t-accent-border rounded-2xl p-4 shadow-2xl space-y-2.5';

    const pct = Math.max(0, Math.min(100, Number(state.progress) || 0));
    const isBusy = state.status === 'downloading' || state.status === 'verifying' || state.status === 'ready-to-install';
    const safeNotes = this._escapeHtml((state.releaseNotes || '').slice(0, 140));

    banner.innerHTML = `
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="text-xs font-black t-text">🚀 찰나 v${this._escapeHtml(state.latestVersion)} 업데이트</div>
          <div class="text-[11px] t-text-muted">${this._escapeHtml(this.getUpdateStatusLabel(state))}</div>
        </div>
        ${state.status === 'available' ? '<button id="upd-banner-dismiss" class="text-xs t-text-muted hover:opacity-80 px-1">✕</button>' : ''}
      </div>
      ${safeNotes ? `<p class="text-[11px] t-text-secondary leading-relaxed">${safeNotes}</p>` : ''}
      ${isBusy ? `<div class="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden"><div class="h-full t-accent-bg transition-all" style="width:${pct}%"></div></div>` : ''}
      ${state.status === 'available' ? `
        <div class="flex gap-2">
          <button id="upd-banner-install" class="flex-1 py-2 rounded-xl t-accent-bg text-xs font-bold">지금 다운로드 &amp; 설치</button>
          <button id="upd-banner-release" class="px-3 py-2 rounded-xl t-chip text-xs font-semibold">정보</button>
        </div>
      ` : ''}
    `;

    if (!existing) document.body.appendChild(banner);
    banner.querySelector('#upd-banner-dismiss')?.addEventListener('click', () => {
      this.updateBannerDismissedVersion = state.latestVersion;
      banner.remove();
    });
    banner.querySelector('#upd-banner-install')?.addEventListener('click', () => {
      window.chalnaDesktop?.downloadAndInstallUpdate();
    });
    banner.querySelector('#upd-banner-release')?.addEventListener('click', () => {
      window.chalnaDesktop?.openReleasePage();
    });
  }

  showToast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'px-4 py-2.5 rounded-2xl bg-slate-900/90 text-white text-xs font-semibold shadow-xl backdrop-blur-md transition-opacity';
    el.innerText = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 300);
    }, 2400);
  }

  applyLocalizedStaticUI() {
    document.querySelectorAll('[data-i18n]').forEach((el) => {
      const key = el.getAttribute('data-i18n');
      if (key) el.innerText = t(key);
    });
    const searchInput = document.getElementById('search-input');
    if (searchInput) searchInput.placeholder = t('searchPlaceholder');
    const sub = document.getElementById('header-subtitle');
    if (sub) sub.innerText = t('appSubtitle');
    const isElectron = this.isElectronEnv();
    const badge = document.getElementById('platform-badge');
    if (badge) badge.innerText = isElectron ? 'WIN' : t('desktopBadge');
    this.updateInstallButtonVisibility();
  }

  checkPinLockOnStartup() {
    if (!settings.isPinLocked()) return;
    const overlay = document.getElementById('pin-lock-overlay');
    const input = document.getElementById('pin-unlock-input');
    const err = document.getElementById('pin-unlock-error');
    const btn = document.getElementById('btn-pin-unlock');
    if (!overlay) return;

    overlay.classList.remove('hidden');
    input?.focus();

    const tryUnlock = () => {
      if (settings.verifyPin(input?.value || '')) {
        overlay.classList.add('hidden');
        if (input) input.value = '';
        if (err) err.innerText = '';
      } else {
        if (err) err.innerText = t('pinWrong');
        if (input) { input.value = ''; input.focus(); }
      }
    };

    btn?.addEventListener('click', tryUnlock);
    input?.addEventListener('keydown', (e) => { if (e.key === 'Enter') tryUnlock(); });
  }

  bindGlobalActions() {
    window.openRecordModal = (uuid, initialIndex = 0) => this.openRecordModal(uuid, initialIndex);
    window.filterByTag = (tag) => {
      this.selectedTag = tag;
      this.switchView('timeline');
      this.applyFilterAndRender();
    };
    window.selectCalendarDay = (dayKey) => {
      this.ui.calSelectedDayKey = dayKey;
      this.ui.renderCalendar(this.records);
    };
    window.jumpToTimelineDate = (dayKey) => {
      this.selectedDateFilter = dayKey;
      this.switchView('timeline');
      this.applyFilterAndRender();
    };
    window.editRecord = (uuid) => {
      if (this.isDemoMode) {
        this.showToast('데모 모드 기록은 편집할 수 없습니다. 새 찰나를 작성해보세요!');
        return;
      }
      const rec = this.records.find((r) => r.uuid === uuid);
      if (rec) this.composer.open(rec);
    };
    window.deleteRecord = async (uuid) => {
      if (this.isDemoMode) {
        this.showToast('데모 샘플은 삭제할 수 없습니다.');
        return;
      }
      if (!confirm(t('deleteConfirm'))) return;
      await db.softDeleteRecord(uuid);
      this.records = await db.getAllRecords();
      this.applyFilterAndRender();
      this.showToast('찰나 기록이 삭제되었습니다.');
      this.triggerSilentSyncIfSignedIn();
    };
    window.copyRecordText = async (uuid) => {
      const rec = this.records.find((r) => r.uuid === uuid);
      if (!rec) return;
      try {
        await navigator.clipboard.writeText(rec.content || '');
        this.showToast(t('copied'));
      } catch (_) {}
    };
    window.toggleTodoLine = async (uuid, lineIdx) => {
      const rec = this.records.find((r) => r.uuid === uuid);
      if (!rec || !rec.content) return;
      const lines = rec.content.split('\n');
      const line = lines[lineIdx];
      if (!line) return;

      if (/\[ \]/.test(line)) lines[lineIdx] = line.replace('[ ]', '[x]');
      else if (/\[[xX]\]/.test(line)) lines[lineIdx] = line.replace(/\[[xX]\]/, '[ ]');
      else if (line.includes('☐')) lines[lineIdx] = line.replace('☐', '☑');
      else if (line.includes('☑')) lines[lineIdx] = line.replace('☑', '☐');

      const updated = { ...rec, content: lines.join('\n'), updatedAt: Math.max(Date.now(), (Number(rec.updatedAt) || 0) + 1) };
      if (!this.isDemoMode) {
        await db.saveRecord(updated);
        this.records = await db.getAllRecords();
        this.triggerSilentSyncIfSignedIn();
      } else {
        const idx = this.records.findIndex((r) => r.uuid === uuid);
        if (idx >= 0) this.records[idx] = updated;
      }
      this.applyFilterAndRender();
    };
    window.addComment = async (event, uuid) => {
      event.preventDefault();
      const input = event.target.querySelector('input[name="commentText"]');
      const text = (input?.value || '').trim();
      if (!text) return;
      const rec = this.records.find((r) => r.uuid === uuid);
      if (!rec) return;

      const comments = parseRecordComments(rec);
      comments.push({ id: 'c_' + Date.now(), text, timestamp: Date.now() });
      const updated = { ...rec, comments: JSON.stringify(comments), updatedAt: Math.max(Date.now(), (Number(rec.updatedAt) || 0) + 1) };

      if (!this.isDemoMode) {
        await db.saveRecord(updated);
        this.records = await db.getAllRecords();
        this.triggerSilentSyncIfSignedIn();
      } else {
        const idx = this.records.findIndex((r) => r.uuid === uuid);
        if (idx >= 0) this.records[idx] = updated;
      }
      this.applyFilterAndRender();
    };
    window.deleteComment = async (uuid, commentId) => {
      const rec = this.records.find((r) => r.uuid === uuid);
      if (!rec) return;
      const comments = parseRecordComments(rec).filter((c) => c.id !== commentId);
      const updated = { ...rec, comments: JSON.stringify(comments), updatedAt: Math.max(Date.now(), (Number(rec.updatedAt) || 0) + 1) };

      if (!this.isDemoMode) {
        await db.saveRecord(updated);
        this.records = await db.getAllRecords();
        this.triggerSilentSyncIfSignedIn();
      } else {
        const idx = this.records.findIndex((r) => r.uuid === uuid);
        if (idx >= 0) this.records[idx] = updated;
      }
      this.applyFilterAndRender();
    };
    window.runStudioExport = (type, opts) => this.handleStudioExport(type, opts);
  }

  bindEvents() {
    // 탭 전환
    document.querySelectorAll('.tab-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const view = e.currentTarget.dataset.view;
        this.switchView(view);
      });
    });

    // 새 찰나 작성 버튼 (헤더 + FAB + Alt+N 단축키)
    document.getElementById('btn-new-record')?.addEventListener('click', () => this.composer.open(null, 'TEXT'));
    document.getElementById('fab-new-record')?.addEventListener('click', () => this.composer.open(null, 'TEXT'));

    // 검색창
    document.getElementById('search-input')?.addEventListener('input', (e) => {
      this.searchQuery = e.target.value.trim().toLowerCase();
      this.applyFilterAndRender();
    });

    // 타임라인 타입 필터
    document.querySelectorAll('.type-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.typeFilter = btn.dataset.typeFilter;
        document.querySelectorAll('.type-filter-btn').forEach((b) => {
          const active = b.dataset.typeFilter === this.typeFilter;
          b.className = `type-filter-btn px-3 py-1 rounded-xl text-xs transition ${active ? 'font-bold t-accent-bg' : 'font-semibold t-chip'}`;
        });
        this.applyFilterAndRender();
      });
    });

    // 기간 필터
    document.getElementById('period-filter-select')?.addEventListener('change', (e) => {
      this.periodFilter = e.target.value;
      this.applyFilterAndRender();
    });

    // 필터 초기화
    document.getElementById('btn-clear-filters')?.addEventListener('click', () => {
      this.selectedDateFilter = null;
      this.selectedTag = null;
      this.applyFilterAndRender();
    });

    // 로그인 / 로그아웃 / 동기화
    document.getElementById('btn-google-login')?.addEventListener('click', () => auth.signIn());
    document.getElementById('btn-logout')?.addEventListener('click', () => {
      if (confirm(t('logoutConfirm'))) auth.logout();
    });
    document.getElementById('btn-sync')?.addEventListener('click', () => this.syncWithDrive());

    // 데모 전환
    document.getElementById('btn-toggle-demo')?.addEventListener('click', () => {
      if (this.isDemoMode) this.disableDemoMode();
      else this.enableDemoMode();
    });

    // 빠른 테마 전환 & 설정 모달
    document.getElementById('btn-theme-toggle')?.addEventListener('click', () => {
      settings.toggleDarkQuick();
      if (this.currentView === 'map') this.renderCurrentView();
    });
    document.getElementById('btn-settings')?.addEventListener('click', () => this.openSettingsModal());
    document.getElementById('btn-install-app')?.addEventListener('click', () => this.openInstallModal());

    // 라이트박스 모달 제어 (닫기, 슬라이드, 줌, 다운로드)
    const modal = document.getElementById('image-modal');
    const closeModal = () => {
      if (!modal) return;
      modal.classList.add('hidden');
      const v = document.getElementById('modal-video');
      if (v) { v.pause(); v.src = ''; }
      const a = document.getElementById('modal-audio');
      if (a) { a.pause(); a.src = ''; }
      this.setModalZoom(1);
    };
    document.getElementById('modal-close')?.addEventListener('click', closeModal);
    modal?.addEventListener('click', (e) => { if (e.target === modal) closeModal(); });
    document.getElementById('modal-prev-btn')?.addEventListener('click', (e) => { e.stopPropagation(); this.modalPrev(); });
    document.getElementById('modal-next-btn')?.addEventListener('click', (e) => { e.stopPropagation(); this.modalNext(); });
    document.getElementById('modal-zoom-in')?.addEventListener('click', () => this.setModalZoom(this.modalZoom + 0.25));
    document.getElementById('modal-zoom-out')?.addEventListener('click', () => this.setModalZoom(this.modalZoom - 0.25));
    document.getElementById('modal-zoom-reset')?.addEventListener('click', () => this.setModalZoom(1));
    document.getElementById('modal-download')?.addEventListener('click', () => this.downloadCurrentModalMedia());

    document.getElementById('modal-img')?.addEventListener('wheel', (e) => {
      e.preventDefault();
      this.setModalZoom(this.modalZoom + (e.deltaY < 0 ? 0.15 : -0.15));
    }, { passive: false });

    // 전역 키보드 단축키
    window.addEventListener('keydown', (e) => {
      if (e.altKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        this.composer.open(null, 'TEXT');
        return;
      }
      if (!modal || modal.classList.contains('hidden')) return;
      if (e.key === 'ArrowLeft') this.modalPrev();
      else if (e.key === 'ArrowRight') this.modalNext();
      else if (e.key === 'Escape') closeModal();
      else if (e.key === '+' || e.key === '=') this.setModalZoom(this.modalZoom + 0.25);
      else if (e.key === '-') this.setModalZoom(this.modalZoom - 0.25);
    });
  }

  setupAuthListeners() {
    auth.onAuthStateChanged(async ({ isSignedIn, user, token }) => {
      const loginSection = document.getElementById('auth-logged-out');
      const userSection = document.getElementById('auth-logged-in');
      const userEmail = document.getElementById('user-email');
      const userAvatar = document.getElementById('user-avatar');

      if (isSignedIn && token) {
        loginSection?.classList.add('hidden');
        userSection?.classList.remove('hidden');
        if (userEmail) userEmail.innerText = user?.email || user?.name || '연결됨';
        if (userAvatar && user?.picture) userAvatar.src = user.picture;
        await this.syncWithDrive();
      } else {
        loginSection?.classList.remove('hidden');
        userSection?.classList.add('hidden');
      }
    });
  }

  async handleRecordSaved() {
    this.isDemoMode = false;
    this.records = await db.getAllRecords();
    this.updateDemoBadge();
    this.applyFilterAndRender();
    this.showToast('✨ 새 찰나가 저장되었습니다.');
    this.triggerSilentSyncIfSignedIn();
  }

  formatSyncTime(ts) {
    if (!ts) return '기록 없음';
    const d = new Date(Number(ts));
    if (Number.isNaN(d.getTime())) return '기록 없음';
    return `${String(d.getMonth() + 1).padStart(2, '0')}/${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }

  setupAutoSyncTriggers() {
    const maybeSyncOnReturn = () => {
      if (!auth.isAuthenticated() || !settings.get('autoSyncPeriodic')) return;
      if (document.visibilityState === 'hidden') return;
      if (Date.now() - this.lastSyncAttemptAt < CONFIG.FOCUS_SYNC_COOLDOWN_MS) return;
      this.syncWithDrive(true);
    };

    window.addEventListener('focus', maybeSyncOnReturn);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') maybeSyncOnReturn();
    });
    window.addEventListener('online', () => {
      if (auth.isAuthenticated() && settings.get('autoSyncPeriodic')) {
        this.syncWithDrive(true);
      }
    });

    if (this.autoSyncTimer) clearInterval(this.autoSyncTimer);
    this.autoSyncTimer = setInterval(() => {
      if (!auth.isAuthenticated() || !settings.get('autoSyncPeriodic')) return;
      if (document.visibilityState === 'hidden') return;
      this.syncWithDrive(true);
    }, CONFIG.AUTO_SYNC_INTERVAL_MS);
  }

  triggerSilentSyncIfSignedIn() {
    if (auth.isAuthenticated() && settings.get('autoSyncOnEdit')) {
      this.syncWithDrive(true);
    }
  }

  async syncWithDrive(silent = false) {
    const token = auth.getAccessToken();
    if (!token) {
      if (!silent) {
        this.showToast('구글 계정으로 먼저 로그인해 주세요.');
        auth.signIn();
      }
      return;
    }

    if (drive.isSyncing) {
      drive.pendingSync = true;
      return;
    }

    this.lastSyncAttemptAt = Date.now();
    const syncIcon = document.getElementById('sync-icon');
    syncIcon?.classList.add('animate-spin');
    this.updateSyncStatusText(t('syncing'));

    try {
      const res = await drive.performBidirectionalSync(token);
      if (res.skipped) return;
      this._authRefreshAttempted = false;
      this.records = res.records || (await db.getAllRecords());
      this.isDemoMode = false;
      this.updateDemoBadge();
      const timeTag = this.formatSyncTime(res.lastSyncTime || Date.now());
      const failNote = res.failedMediaCount > 0 ? ` · 미디어 누락 ${res.failedMediaCount}` : '';
      this.updateSyncStatusText(`동기화 완료 ${timeTag} (${this.records.length}개 · ↓${res.pulledCount} ↑${res.pushedCount}${failNote})`);
      this.applyFilterAndRender();
      if (!silent) {
        const warnSuffix = res.failedMediaCount > 0 ? ` (미디어 ${res.failedMediaCount}건 미업로드)` : '';
        this.showToast(`☁️ 양방향 동기화 완료 (가져옴 ${res.pulledCount}, 올림 ${res.pushedCount})${warnSuffix}`);
      }

      drive.prefetchMediaList(token, this.records);

      // 동기화 도중 편집이 있었다면 1회 후속 동기화 실행
      if (res.followUpNeeded) {
        setTimeout(() => this.syncWithDrive(true), 300);
      }
    } catch (e) {
      if (e?.code === 'AUTH_EXPIRED' && !this._authRefreshAttempted) {
        this._authRefreshAttempted = true;
        try {
          await auth.trySilentRefresh();
          return await this.syncWithDrive(silent);
        } catch (_) {
          auth.clearSession();
          this.updateSyncStatusText('구글 재연결 필요');
          if (!silent) this.showToast('구글 인증이 만료되었습니다. 다시 연결해 주세요.');
          return;
        }
      }
      console.error('Sync failed:', e);
      this.updateSyncStatusText('동기화 실패');
      if (!silent) alert('구글 드라이브 동기화 실패: ' + e.message);
    } finally {
      syncIcon?.classList.remove('animate-spin');
    }
  }

  enableDemoMode() {
    this.isDemoMode = true;
    this.records = [...DEMO_RECORDS];
    this.updateDemoBadge();
    this.applyFilterAndRender();
    this.updateSyncStatusText('데모 샘플 모드');
  }

  async disableDemoMode() {
    this.isDemoMode = false;
    this.records = await db.getAllRecords();
    this.updateDemoBadge();
    this.applyFilterAndRender();
    this.updateSyncStatusText(`내 기록 (${this.records.length}개)`);
  }

  updateDemoBadge() {
    const badge = document.getElementById('demo-mode-indicator');
    const toggleBtn = document.getElementById('btn-toggle-demo');
    if (this.isDemoMode) {
      badge?.classList.remove('hidden');
      if (toggleBtn) toggleBtn.innerText = t('viewRealData');
    } else {
      badge?.classList.add('hidden');
      if (toggleBtn) toggleBtn.innerText = t('viewDemo');
    }
  }

  updateSyncStatusText(text) {
    const el = document.getElementById('sync-status-text');
    if (el) el.innerText = text;
  }

  switchView(view) {
    if (this.currentView === 'map' && view !== 'map') {
      mapController.destroy();
    }
    this.currentView = view;

    document.querySelectorAll('.tab-btn').forEach((btn) => {
      const active = btn.dataset.view === view;
      btn.classList.toggle('tab-btn-active', active);
      btn.classList.toggle('t-text-muted', !active);
    });

    const filterBar = document.getElementById('timeline-filter-bar');
    if (filterBar) filterBar.classList.toggle('hidden', view !== 'timeline');

    window.scrollTo({ top: 0, behavior: 'instant' });
    this.renderCurrentView();
  }

  applyFilterAndRender() {
    let list = [...this.records];

    // 검색어 (본문 + 태그 + 장소 + 댓글)
    if (this.searchQuery) {
      list = list.filter((r) => {
        const q = this.searchQuery;
        const contentMatch = (r.content || '').toLowerCase().includes(q);
        const tagMatch = parseRecordTags(r).some((tg) => tg.toLowerCase().includes(q.replace(/^#/, '')));
        const locMatch = (r.location || '').toLowerCase().includes(q);
        const commentMatch = parseRecordComments(r).some((c) => (c.text || '').toLowerCase().includes(q));
        return contentMatch || tagMatch || locMatch || commentMatch;
      });
    }

    // 타입 필터
    if (this.typeFilter !== 'ALL') {
      if (this.typeFilter === 'TODO') list = list.filter((r) => isTodoRecord(r));
      else list = list.filter((r) => (r.type || 'TEXT') === this.typeFilter);
    }

    // 기간 필터
    if (this.periodFilter !== 'ALL') {
      const now = new Date();
      const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
      if (this.periodFilter === 'TODAY') {
        list = list.filter((r) => r.timestamp >= startOfToday);
      } else if (this.periodFilter === 'WEEK') {
        list = list.filter((r) => r.timestamp >= startOfToday - 6 * 86400000);
      } else if (this.periodFilter === 'MONTH') {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
        list = list.filter((r) => r.timestamp >= startOfMonth);
      }
    }

    // 태그 필터
    if (this.selectedTag) {
      list = list.filter((r) => parseRecordTags(r).includes(this.selectedTag));
    }

    // 특정 날짜 필터
    if (this.selectedDateFilter) {
      list = list.filter((r) => toDayKey(r.timestamp) === this.selectedDateFilter);
    }

    // 활성 필터 배너 표시
    const banner = document.getElementById('active-filter-banner');
    const label = document.getElementById('active-filter-label');
    const parts = [];
    if (this.selectedDateFilter) parts.push(`📅 ${this.selectedDateFilter}`);
    if (this.selectedTag) parts.push(`🏷️ #${this.selectedTag}`);
    if (parts.length > 0 && banner && label) {
      banner.classList.remove('hidden');
      label.innerText = `활성 필터: ${parts.join(' · ')} (${list.length}건)`;
    } else {
      banner?.classList.add('hidden');
    }

    this.filteredRecords = list;
    this.renderCurrentView();
  }

  renderCurrentView() {
    switch (this.currentView) {
      case 'timeline':
        this.ui.renderTimeline(this.filteredRecords);
        break;
      case 'map':
        mapController.render(
          document.getElementById('main-content'),
          this.records,
          this.ui.mediaResolver,
          parseRecordLocationAndContent,
          formatDate
        );
        break;
      case 'calendar':
        this.ui.renderCalendar(this.records);
        break;
      case 'gallery':
        this.ui.renderGallery(this.filteredRecords);
        break;
      case 'recap':
        this.ui.renderRecap(this.records);
        break;
    }
  }

  // ── 스튜디오 내보내기 처리 ──
  async handleStudioExport(type, opts = {}) {
    try {
      if (type === 'PDF') {
        this.showToast('📚 감성 포켓북 PDF 인쇄 창을 준비 중...');
        await exportPocketbook(this.records, this.ui.mediaResolver, parseRecordTags, parseRecordLocationAndContent, { theme: opts.theme, mode: 'PRINT_PDF' });
      } else if (type === 'HTML') {
        this.showToast('🌐 HTML 웹북 파일을 생성 중...');
        await exportPocketbook(this.records, this.ui.mediaResolver, parseRecordTags, parseRecordLocationAndContent, { theme: opts.theme, mode: 'HTML_FILE' });
        this.showToast('✅ HTML 포켓북 저장 완료!');
      } else if (type === 'MD_DOWNLOAD') {
        downloadMarkdownRecap(this.records, parseRecordTags, parseRecordLocationAndContent);
        this.showToast('✅ 마크다운 리캡(.md) 저장 완료!');
      } else if (type === 'MD_COPY') {
        const md = generateMarkdownRecap(this.records, parseRecordTags, parseRecordLocationAndContent);
        await navigator.clipboard.writeText(md);
        this.showToast('✅ 마크다운 리캡이 클립보드에 복사되었습니다!');
      } else if (type === 'MOVIE') {
        const statusEl = document.getElementById('studio-movie-status');
        await exportHighlightMovie(this.records, this.ui.mediaResolver, parseRecordLocationAndContent, (msg) => {
          if (statusEl) statusEl.innerText = msg;
        });
        if (statusEl) statusEl.innerText = '✅ 영상 저장 완료!';
        this.showToast('🎬 하이라이트 영상(WebM) 다운로드 완료!');
      }
    } catch (e) {
      alert('내보내기 오류: ' + e.message);
    }
  }

  // ── 설정 모달 (7종 테마, 폰트, 다국어, PIN 잠금, 백업/복원, 캐시 관리) ──
  async openSettingsModal() {
    document.getElementById('settings-modal')?.remove();
    const stats = await db.getCacheStats();
    const mb = (stats.mediaBytes / (1024 * 1024)).toFixed(2);
    const curTheme = settings.get('theme');
    const curFont = settings.get('font');
    const curLang = settings.get('language');
    const pinEnabled = settings.get('pinEnabled');
    const autoSyncOnEdit = Boolean(settings.get('autoSyncOnEdit'));
    const autoSyncPeriodic = Boolean(settings.get('autoSyncPeriodic'));
    const lastSyncTime = await db.getMeta('lastSyncTime');
    const lastSyncLabel = lastSyncTime ? this.formatSyncTime(lastSyncTime) : '아직 없음';

    const wrapper = document.createElement('div');
    wrapper.id = 'settings-modal';
    wrapper.className = 'fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5';
    wrapper.innerHTML = `
      <div class="t-modal border rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-6">
        <div class="flex items-center justify-between">
          <h3 class="text-lg font-extrabold t-text">⚙️ ${t('settings')}</h3>
          <button id="set-close" class="w-8 h-8 rounded-full t-chip flex items-center justify-center text-sm">✕</button>
        </div>

        <!-- 1. 7종 감성 테마 -->
        <div>
          <h4 class="text-xs font-extrabold t-text-muted uppercase mb-2.5">🎨 ${t('settingsTheme')}</h4>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            ${THEMES.map((th) => `
              <button data-set-theme="${th.id}" class="set-theme-btn p-2.5 rounded-2xl border text-left transition ${curTheme === th.id ? 'ring-2 ring-purple-500 t-accent-border' : 't-border t-surface'}">
                <div class="flex gap-1 mb-1.5">
                  ${th.swatch.map((c) => `<span class="w-4 h-4 rounded-full border border-black/10" style="background:${c}"></span>`).join('')}
                </div>
                <div class="text-xs font-bold t-text truncate">${th.name}</div>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- 2. 폰트 선택 -->
        <div>
          <h4 class="text-xs font-extrabold t-text-muted uppercase mb-2.5">🔤 ${t('settingsFont')}</h4>
          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
            ${FONTS.map((f) => `
              <button data-set-font="${f.id}" class="set-font-btn p-2.5 rounded-2xl border text-left transition ${curFont === f.id ? 'ring-2 ring-purple-500 t-accent-border' : 't-border t-surface'}">
                <div class="text-xs font-bold t-text">${f.name}</div>
              </button>
            `).join('')}
          </div>
        </div>

        <!-- 3. 언어 선택 -->
        <div>
          <h4 class="text-xs font-extrabold t-text-muted uppercase mb-2.5">🌐 ${t('settingsLang')}</h4>
          <div class="flex gap-2">
            ${SUPPORTED_LANGUAGES.map((l) => `
              <button data-set-lang="${l.code}" class="set-lang-btn px-4 py-2 rounded-xl text-xs font-bold transition ${curLang === l.code ? 't-accent-bg' : 't-chip'}">${l.label}</button>
            `).join('')}
          </div>
        </div>

        <!-- 4. PIN 잠금 보안 -->
        <div class="p-4 rounded-2xl t-modal-surface border t-border">
          <div class="flex items-center justify-between mb-2">
            <div>
              <h4 class="text-xs font-extrabold t-text">🔒 ${t('settingsSecurity')}</h4>
              <p class="text-[11px] t-text-muted">앱 실행 시 4자리 PIN 번호로 기록을 보호합니다.</p>
            </div>
            <label class="inline-flex items-center gap-2 text-xs font-bold t-text cursor-pointer">
              <input id="set-pin-toggle" type="checkbox" ${pinEnabled ? 'checked' : ''} class="accent-purple-600" />
              <span>사용</span>
            </label>
          </div>
          <div class="flex items-center gap-2 mt-2">
            <input id="set-pin-code" type="password" maxlength="4" inputmode="numeric" placeholder="새 4자리 PIN"
              value="${settings.get('pinCode') || ''}"
              class="w-36 px-3 py-1.5 rounded-xl border t-input text-xs text-center tracking-widest outline-none" />
            <button id="set-pin-save" class="px-3.5 py-1.5 rounded-xl t-accent-bg text-xs font-bold">PIN 저장</button>
          </div>
        </div>

        <!-- 5. 안드로이드 동기화 설정 -->
        <div class="p-4 rounded-2xl t-modal-surface border t-border space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <div>
              <h4 class="text-xs font-extrabold t-text">☁️ 안드로이드 양방향 동기화 (Google Drive AppData)</h4>
              <p class="text-[11px] t-text-muted">최근 동기화: ${lastSyncLabel} · ${auth.isAuthenticated() ? '구글 연결됨' : '미연결'}</p>
            </div>
            <button id="set-sync-now" class="px-3 py-1.5 rounded-xl t-accent-bg text-xs font-bold shrink-0">🔄 지금 동기화</button>
          </div>
          <div class="flex flex-wrap gap-4 text-xs t-text pt-1">
            <label class="inline-flex items-center gap-2 cursor-pointer">
              <input id="set-autosync-edit" type="checkbox" ${autoSyncOnEdit ? 'checked' : ''} class="accent-purple-600" />
              <span>저장·수정·삭제 시 즉시 동기화</span>
            </label>
            <label class="inline-flex items-center gap-2 cursor-pointer">
              <input id="set-autosync-periodic" type="checkbox" ${autoSyncPeriodic ? 'checked' : ''} class="accent-purple-600" />
              <span>창 복귀·2분 주기 자동 동기화</span>
            </label>
          </div>
        </div>

        <!-- 6. 로컬 백업/복원 (안드로이드 ZIP + JSON) & 캐시 관리 -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="p-4 rounded-2xl t-modal-surface border t-border space-y-2">
            <h4 class="text-xs font-extrabold t-text">💾 ${t('settingsBackup')} (Android 호환)</h4>
            <div class="flex gap-2">
              <button id="set-zip-export" class="flex-1 py-2 rounded-xl t-accent-bg text-xs font-bold">📦 ZIP 백업</button>
              <label class="flex-1 py-2 rounded-xl t-chip text-xs font-bold text-center cursor-pointer">
                📂 ZIP 복원
                <input id="set-zip-import" type="file" accept=".zip" class="hidden" />
              </label>
            </div>
            <div class="flex gap-2">
              <button id="set-backup-export" class="flex-1 py-1.5 rounded-xl t-chip text-[11px] font-bold">⬇️ JSON 저장</button>
              <label class="flex-1 py-1.5 rounded-xl t-chip text-[11px] font-bold text-center cursor-pointer">
                ⬆️ JSON 복원
                <input id="set-backup-import" type="file" accept=".json" class="hidden" />
              </label>
            </div>
          </div>

          <div class="p-4 rounded-2xl t-modal-surface border t-border space-y-2">
            <h4 class="text-xs font-extrabold t-text">🧹 ${t('settingsCache')}</h4>
            <p class="text-[11px] t-text-muted">기록 ${stats.recordCount}개 · 캐시 미디어 ${stats.mediaCount}개 (${mb} MB)</p>
            <button id="set-clear-cache" class="w-full py-2 rounded-xl bg-rose-500/15 text-rose-500 text-xs font-bold hover:bg-rose-500/25">미디어 캐시 비우기</button>
          </div>
        </div>

        <!-- 7. 앱 버전 및 자동 업데이트 / Windows 설치 안내 -->
        <div class="p-4 rounded-2xl t-modal-surface border t-border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div>
            <h4 class="text-xs font-extrabold t-text">${this.isElectronEnv() ? `🪟 찰나 Windows 데스크톱 앱 v2.2.1 ${this.updateState?.isPortable ? '(Portable)' : '(설치형)'}` : '💻 Windows 데스크톱 앱 설치 / 다운로드 (v2.2.1)'}</h4>
            <p id="set-update-status" class="text-[11px] t-text-muted">${this.isElectronEnv() ? `${this._escapeHtml(this.getUpdateStatusLabel(this.updateState))} · 트레이 상주 & Ctrl+Shift+N` : '초경량 PWA 설치 또는 트레이·자동 업데이트 포함 독립 .exe 버전을 선택할 수 있습니다.'}</p>
          </div>
          ${this.isElectronEnv()
            ? `<div class="flex gap-2 shrink-0">
                 <button id="set-update-check" class="px-3 py-2 rounded-xl t-chip text-xs font-bold">업데이트 확인</button>
                 <button id="set-update-install" class="${this.updateState?.status === 'available' ? '' : 'hidden'} px-3 py-2 rounded-xl t-accent-bg text-xs font-bold">${this.updateState?.status === 'available' ? `v${this._escapeHtml(this.updateState.latestVersion)} 업데이트` : '업데이트'}</button>
               </div>`
            : '<button id="set-open-install" class="px-3.5 py-2 rounded-xl t-accent-bg text-xs font-bold shrink-0">설치 방법 보기</button>'}
        </div>
      </div>
    `;

    document.body.appendChild(wrapper);
    wrapper.addEventListener('click', (e) => { if (e.target === wrapper) wrapper.remove(); });
    document.getElementById('set-close')?.addEventListener('click', () => wrapper.remove());

    wrapper.querySelectorAll('.set-theme-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.set('theme', btn.dataset.setTheme);
        wrapper.remove();
        this.openSettingsModal();
        if (this.currentView === 'map') this.renderCurrentView();
      });
    });

    wrapper.querySelectorAll('.set-font-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.set('font', btn.dataset.setFont);
        wrapper.remove();
        this.openSettingsModal();
      });
    });

    wrapper.querySelectorAll('.set-lang-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        settings.set('language', btn.dataset.setLang);
        this.applyLocalizedStaticUI();
        this.renderCurrentView();
        wrapper.remove();
        this.openSettingsModal();
      });
    });

    document.getElementById('set-pin-save')?.addEventListener('click', () => {
      const enabled = document.getElementById('set-pin-toggle')?.checked;
      const code = (document.getElementById('set-pin-code')?.value || '').trim();
      if (enabled && !/^\d{4}$/.test(code)) {
        alert('4자리 숫자로 PIN 번호를 입력해 주세요.');
        return;
      }
      settings.set('pinEnabled', Boolean(enabled));
      settings.set('pinCode', code);
      this.showToast(enabled ? '🔒 PIN 잠금이 활성화되었습니다.' : '🔓 PIN 잠금이 해제되었습니다.');
    });

    document.getElementById('set-sync-now')?.addEventListener('click', async () => {
      wrapper.remove();
      await this.syncWithDrive(false);
    });
    document.getElementById('set-autosync-edit')?.addEventListener('change', (e) => {
      settings.set('autoSyncOnEdit', Boolean(e.target.checked));
    });
    document.getElementById('set-autosync-periodic')?.addEventListener('change', (e) => {
      settings.set('autoSyncPeriodic', Boolean(e.target.checked));
    });

    document.getElementById('set-zip-export')?.addEventListener('click', async () => {
      try {
        this.showToast('📦 Android 호환 전체 백업 ZIP 생성 중...');
        const blob = await db.exportFullBackupZip();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `CHALNA_Backup_${new Date().toISOString().slice(0, 10)}.zip`;
        a.click();
        URL.revokeObjectURL(url);
        this.showToast('✅ 전체 백업 ZIP 저장 완료! (안드로이드 앱 복원 호환)');
      } catch (err) {
        alert('ZIP 백업 실패: ' + err.message);
      }
    });

    document.getElementById('set-zip-import')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        this.showToast('📂 Android 백업 ZIP 복원 중...');
        const buf = await file.arrayBuffer();
        const result = await db.importFullBackupZip(buf);
        this.isDemoMode = false;
        this.records = await db.getAllRecords();
        this.updateDemoBadge();
        this.applyFilterAndRender();
        this.showToast(`✅ ZIP 복원 완료 (기록 ${result.imported}건, 미디어 ${result.restoredMedia}건)`);
        this.triggerSilentSyncIfSignedIn();
        wrapper.remove();
      } catch (err) {
        alert('ZIP 복원 실패: ' + err.message);
      }
    });

    document.getElementById('set-backup-export')?.addEventListener('click', async () => {
      const json = await db.exportBackupJson();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `CHALNA_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      this.showToast('✅ 로컬 백업 JSON 저장 완료!');
    });

    document.getElementById('set-backup-import')?.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const result = await db.importBackupJson(text);
        const count = typeof result === 'object' ? result.imported : result;
        this.isDemoMode = false;
        this.records = await db.getAllRecords();
        this.updateDemoBadge();
        this.applyFilterAndRender();
        this.showToast(`✅ ${count}개의 기록이 복원되었습니다!`);
        this.triggerSilentSyncIfSignedIn();
        wrapper.remove();
      } catch (err) {
        alert('복원 실패: ' + err.message);
      }
    });

    document.getElementById('set-open-install')?.addEventListener('click', () => {
      wrapper.remove();
      this.openInstallModal();
    });
    document.getElementById('set-update-check')?.addEventListener('click', async () => {
      if (!window.chalnaDesktop?.checkForUpdates) return;
      const st = await window.chalnaDesktop.checkForUpdates();
      if (st?.status === 'up-to-date') this.showToast(`✅ 현재 최신 버전(v${st.currentVersion})입니다.`);
      else if (st?.status === 'available') this.showToast(`🚀 새 버전 v${st.latestVersion}을 찾았습니다!`);
      else if (st?.status === 'error') this.showToast(`⚠️ 업데이트 확인 실패: ${st.error || '네트워크 확인'}`);
    });
    document.getElementById('set-update-install')?.addEventListener('click', () => {
      window.chalnaDesktop?.downloadAndInstallUpdate();
    });

    document.getElementById('set-clear-cache')?.addEventListener('click', async () => {
      if (!confirm('로컬 미디어 캐시를 비우시겠습니까? (구글 드라이브 동기화 시 다시 불러옵니다)')) return;
      await db.clearMediaBlobs();
      drive.revokeAllBlobUrls();
      this.showToast('🧹 미디어 캐시가 정리되었습니다.');
      wrapper.remove();
    });
  }

  // ── Windows 앱 설치 / .exe 다운로드 모달 ──
  openInstallModal() {
    document.getElementById('install-modal')?.remove();
    const canPrompt = Boolean(this.deferredInstallPrompt);
    const wrapper = document.createElement('div');
    wrapper.id = 'install-modal';
    wrapper.className = 'fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4';
    wrapper.innerHTML = `
      <div class="t-card border rounded-3xl w-full max-w-lg p-6 shadow-2xl space-y-4">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <img src="assets/icon-192.png" alt="CHALNA" class="w-11 h-11 rounded-2xl shadow-sm border t-border" />
            <div>
              <h3 class="text-base font-black t-text">${t('installModalTitle')}</h3>
              <p class="text-xs t-text-muted">${t('installModalDesc')}</p>
            </div>
          </div>
          <button id="install-close" class="w-8 h-8 rounded-full t-chip text-sm font-bold shrink-0">✕</button>
        </div>

        <!-- 옵션 1: 경량 PWA -->
        <div class="p-4 rounded-2xl t-modal-surface border-2 t-accent-border space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <h4 class="text-sm font-extrabold t-text">⚡ 경량 Windows 앱 설치 (PWA · 권장)</h4>
            <span class="text-[10px] font-extrabold px-2 py-0.5 rounded-full t-accent-soft">보안 경고 없음</span>
          </div>
          <p class="text-xs t-text-muted leading-relaxed">수 MB 초경량 용량으로 시작 메뉴·작업 표시줄에 추가되며 항상 최신 버전으로 자동 유지됩니다.</p>
          ${canPrompt
            ? '<button id="btn-trigger-pwa-install" class="w-full py-2.5 rounded-xl t-accent-bg text-xs font-bold shadow-sm">지금 Windows에 설치하기</button>'
            : '<p class="text-[11px] t-text-secondary bg-black/5 dark:bg-white/5 rounded-xl p-2.5 leading-relaxed">Edge 또는 Chrome 주소창 오른쪽의 <strong>앱 설치(🖥️/⊕)</strong> 아이콘을 클릭하거나, 메뉴 → <strong>앱 → 이 사이트를 앱으로 설치</strong>를 선택해 주세요.</p>'
          }
        </div>

        <!-- 옵션 2: Electron 독립 .exe -->
        <div class="p-4 rounded-2xl t-modal-surface border t-border space-y-2.5">
          <div class="flex items-center justify-between gap-2">
            <h4 class="text-sm font-extrabold t-text">🪟 독립 Windows 앱 (.exe · 설치/무설치)</h4>
            <span class="text-[10px] font-bold px-2 py-0.5 rounded-full t-chip">v2.2.1</span>
          </div>
          <p class="text-xs t-text-muted leading-relaxed">시스템 트레이 상주, 전역 빠른 기록 단축키(<strong>Ctrl+Shift+N</strong>), <strong>자동 업데이트</strong>, 오프라인 라이브러리가 포함된 데스크톱 앱입니다.</p>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <a href="https://github.com/ykapplab/ykapplab.github.io/releases/download/chalna-v2.2.1/CHALNA-2.2.1-Setup.exe" target="_blank" rel="noopener noreferrer"
              class="block w-full text-center py-2.5 rounded-xl t-accent-bg text-xs font-bold hover:opacity-90 transition">
              설치형 받기 (Setup.exe) ↗
            </a>
            <a href="https://github.com/ykapplab/ykapplab.github.io/releases/download/chalna-v2.2.1/CHALNA-2.2.1-Portable.exe" target="_blank" rel="noopener noreferrer"
              class="block w-full text-center py-2.5 rounded-xl t-chip text-xs font-bold hover:opacity-85 transition">
              무설치 받기 (Portable.exe) ↗
            </a>
          </div>
          <p class="text-[10px] t-text-muted leading-relaxed">※ 미서명 배포 파일은 최초 실행 시 Windows SmartScreen 안내가 뜰 수 있으며, <em>추가 정보 → 실행</em>으로 실행할 수 있습니다.</p>
        </div>
      </div>
    `;
    document.body.appendChild(wrapper);
    wrapper.addEventListener('click', (e) => { if (e.target === wrapper) wrapper.remove(); });
    document.getElementById('install-close')?.addEventListener('click', () => wrapper.remove());
    document.getElementById('btn-trigger-pwa-install')?.addEventListener('click', async () => {
      if (!this.deferredInstallPrompt) return;
      this.deferredInstallPrompt.prompt();
      try {
        const choice = await this.deferredInstallPrompt.userChoice;
        if (choice?.outcome === 'accepted') {
          this.showToast('✨ 찰나 Windows 앱 설치를 시작합니다.');
        }
      } catch (_err) {}
      this.deferredInstallPrompt = null;
      this.updateInstallButtonVisibility();
      wrapper.remove();
    });
  }

  // ── 라이트박스 모달 ──
  setModalZoom(z) {
    this.modalZoom = Math.min(Math.max(z, 0.5), 4);
    const img = document.getElementById('modal-img');
    const lbl = document.getElementById('modal-zoom-reset');
    if (img) img.style.transform = `scale(${this.modalZoom})`;
    if (lbl) lbl.innerText = `${Math.round(this.modalZoom * 100)}%`;
  }

  downloadCurrentModalMedia() {
    const item = this.modalMediaItems[this.modalMediaIndex];
    if (!item?.url) return;
    const a = document.createElement('a');
    a.href = item.url;
    a.download = item.fileName || `chalna_media_${Date.now()}`;
    a.click();
  }

  async openRecordModal(uuid, initialIndex = 0) {
    const record = this.records.find((r) => r.uuid === uuid);
    if (!record) return;

    const modal = document.getElementById('image-modal');
    modal?.classList.remove('hidden');
    this.setModalZoom(1);

    const parsed = parseRecordLocationAndContent(record.content, record.location);
    const modalCaption = document.getElementById('modal-caption');
    const modalMeta = document.getElementById('modal-meta');
    if (modalCaption) modalCaption.innerText = parsed.content || '';
    if (modalMeta) {
      modalMeta.innerText = [formatDate(record.timestamp), parsed.location ? `📍 ${parsed.location}` : '', record.weather].filter(Boolean).join(' • ');
    }

    this.modalMediaItems = [];
    this.modalMediaIndex = 0;

    if (record.demoImg) {
      this.modalMediaItems.push({ url: record.demoImg, isVideo: false, isAudio: false, fileName: 'chalna_demo.jpg' });
      this.renderModalItem();
    } else if (Array.isArray(record.mediaFiles) && record.mediaFiles.length > 0) {
      const token = auth.getAccessToken();
      const targetFirst = record.mediaFiles[initialIndex] || record.mediaFiles[0];
      const ordered = [targetFirst, ...record.mediaFiles.filter((f) => f !== targetFirst)];

      for (const fileName of ordered) {
        const url = await drive.getMediaUrl(token, fileName);
        if (url) {
          const isAudio = isMediaAudio(fileName, record);
          const isVideo = !isAudio && isMediaVideo(fileName, record);
          this.modalMediaItems.push({ url, isVideo, isAudio, fileName });
          this.renderModalItem();
        }
      }
    }
  }

  renderModalItem() {
    const item = this.modalMediaItems[this.modalMediaIndex];
    if (!item) return;

    const img = document.getElementById('modal-img');
    const video = document.getElementById('modal-video');
    const audioBox = document.getElementById('modal-audio-container');
    const audio = document.getElementById('modal-audio');
    const counter = document.getElementById('modal-counter');
    const prevBtn = document.getElementById('modal-prev-btn');
    const nextBtn = document.getElementById('modal-next-btn');

    this.setModalZoom(1);
    img?.classList.add('hidden');
    video?.classList.add('hidden');
    audioBox?.classList.add('hidden');
    if (video) { video.pause(); video.src = ''; }
    if (audio) { audio.pause(); audio.src = ''; }

    if (item.isVideo && video) {
      video.src = item.url;
      video.classList.remove('hidden');
      video.play().catch(() => {});
    } else if (item.isAudio && audioBox && audio) {
      audioBox.classList.remove('hidden');
      audio.src = item.url;
      audio.play().catch(() => {});
    } else if (img) {
      img.src = item.url;
      img.classList.remove('hidden');
    }

    const total = this.modalMediaItems.length;
    if (total > 1) {
      prevBtn?.classList.remove('hidden');
      nextBtn?.classList.remove('hidden');
      if (counter) { counter.innerText = `${this.modalMediaIndex + 1} / ${total}`; counter.classList.remove('hidden'); }
    } else {
      prevBtn?.classList.add('hidden');
      nextBtn?.classList.add('hidden');
      counter?.classList.add('hidden');
    }
  }

  modalPrev() {
    if (this.modalMediaItems.length <= 1) return;
    this.modalMediaIndex = (this.modalMediaIndex - 1 + this.modalMediaItems.length) % this.modalMediaItems.length;
    this.renderModalItem();
  }

  modalNext() {
    if (this.modalMediaItems.length <= 1) return;
    this.modalMediaIndex = (this.modalMediaIndex + 1) % this.modalMediaItems.length;
    this.renderModalItem();
  }
}

const app = new ChalnaApp();
window.app = app;
document.addEventListener('DOMContentLoaded', () => app.init());
