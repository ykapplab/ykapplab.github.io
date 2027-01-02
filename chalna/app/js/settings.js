/**
 * 찰나(CHALNA) 설정 · 테마 · 폰트 · PIN 잠금 관리 모듈
 */
import { setLang } from './i18n.js';

export const THEMES = [
  { id: 'LIGHT', name: '라이트 (기본)', swatch: ['#f1f5f9', '#ffffff', '#7c3aed'], isDark: false },
  { id: 'DARK', name: '다크 나이트', swatch: ['#030712', '#131c31', '#8b5cf6'], isDark: true },
  { id: 'SAGE_MOSS', name: '세이지 모스', swatch: ['#f4f7f4', '#eaf1eb', '#2e7d32'], isDark: false },
  { id: 'LINEN_PAPER', name: '리넨 페이퍼', swatch: ['#fdfbf7', '#f6f1e7', '#b46a3c'], isDark: false },
  { id: 'SAKURA_BLOSSOM', name: '사쿠라 블라썸', swatch: ['#fff7f9', '#fdeef2', '#e84375'], isDark: false },
  { id: 'RETRO', name: '레트로 필름', swatch: ['#1c1917', '#3f3833', '#f59e0b'], isDark: true },
  { id: 'WATERCOLOR', name: '수채화 라벤더', swatch: ['#faf5ff', '#f3e8ff', '#d946ef'], isDark: false }
];

export const FONTS = [
  { id: 'PRETENDARD', name: 'Pretendard (기본)', sample: '오늘의 소중한 찰나를 기록해요' },
  { id: 'GOWUN_BATANG', name: '고운 바탕 (감성 명조)', sample: '오늘의 소중한 찰나를 기록해요' },
  { id: 'NOTO_SERIF', name: '노토 세리프 (매거진)', sample: '오늘의 소중한 찰나를 기록해요' },
  { id: 'NANUM_GOTHIC', name: '나눔 고딕 (단정함)', sample: '오늘의 소중한 찰나를 기록해요' },
  { id: 'NANUM_PEN', name: '손글씨 감성체', sample: '오늘의 소중한 찰나를 기록해요' },
  { id: 'SYSTEM', name: '윈도우 시스템 기본', sample: '오늘의 소중한 찰나를 기록해요' }
];

class SettingsManager {
  constructor() {
    this.defaults = {
      theme: 'LIGHT',
      font: 'PRETENDARD',
      language: 'KO',
      calendarViewMode: 'GRASS', // 'GRASS' | 'PHOTO'
      pinEnabled: false,
      pinCode: '',
      lockTimeoutSec: 300,
      autoSyncOnEdit: true,
      autoSyncPeriodic: true
    };
    this.state = this._load();
  }

  _load() {
    try {
      const raw = localStorage.getItem('chalna_settings_v2');
      if (raw) return { ...this.defaults, ...JSON.parse(raw) };
    } catch (_) {}
    // 레거시 다크모드 설정 마이그레이션
    const legacyTheme = localStorage.getItem('chalna_theme');
    const theme = legacyTheme === 'dark' ? 'DARK' : (legacyTheme === 'light' ? 'LIGHT' : this.defaults.theme);
    const language = localStorage.getItem('chalna_language') || 'KO';
    return { ...this.defaults, theme, language };
  }

  _save() {
    localStorage.setItem('chalna_settings_v2', JSON.stringify(this.state));
  }

  get(key) {
    return this.state[key];
  }

  set(key, value) {
    this.state[key] = value;
    this._save();
    if (key === 'theme') this.applyTheme();
    if (key === 'font') this.applyFont();
    if (key === 'language') setLang(value);
  }

  applyAll() {
    this.applyTheme();
    this.applyFont();
    setLang(this.state.language || 'KO');
  }

  applyTheme() {
    const themeId = this.state.theme || 'LIGHT';
    const meta = THEMES.find((t) => t.id === themeId) || THEMES[0];
    document.documentElement.setAttribute('data-theme', meta.id);
    if (meta.isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('chalna_theme', meta.isDark ? 'dark' : 'light');
  }

  toggleDarkQuick() {
    const current = THEMES.find((t) => t.id === this.state.theme) || THEMES[0];
    this.set('theme', current.isDark ? 'LIGHT' : 'DARK');
  }

  applyFont() {
    document.documentElement.setAttribute('data-font', this.state.font || 'PRETENDARD');
  }

  isPinLocked() {
    return Boolean(this.state.pinEnabled && this.state.pinCode && this.state.pinCode.length === 4);
  }

  verifyPin(input) {
    return String(input) === String(this.state.pinCode);
  }
}

export const settings = new SettingsManager();
