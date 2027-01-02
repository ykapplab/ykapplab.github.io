/**
 * Google Identity Services (GIS) OAuth 2.0 인증 모듈
 * - 오프라인/차단 타임아웃 방어
 * - 무음 토큰 갱신(trySilentRefresh) 및 401 만료 감지
 */
import { CONFIG } from './config.js';

class AuthManager {
  constructor() {
    this.tokenClient = null;
    this.accessToken = localStorage.getItem('chalna_access_token') || null;
    this.tokenExpiresAt = parseInt(localStorage.getItem('chalna_token_expires_at') || '0', 10);
    this.userProfile = null;
    this.onAuthStateChangedCallbacks = [];
    this._pendingRefresh = null;
  }

  init(onReady) {
    // Google Identity Services 스크립트 로드 대기 (최대 15초 타임아웃)
    let elapsed = 0;
    const maxWait = 15000;
    const checkGsi = setInterval(() => {
      if (window.google?.accounts?.oauth2) {
        clearInterval(checkGsi);
        this._setupTokenClient();
        if (onReady) onReady();
        return;
      }
      elapsed += 100;
      if (elapsed >= maxWait) {
        clearInterval(checkGsi);
        console.warn('Google Identity Services 스크립트 로드 시간 초과');
        if (onReady) onReady();
        this._notifyState(this.isAuthenticated());
      }
    }, 100);
  }

  _resolveRefresh(token, err = null) {
    if (!this._pendingRefresh) return;
    const { resolve, reject } = this._pendingRefresh;
    this._pendingRefresh = null;
    if (token) resolve(token);
    else reject(err || new Error('토큰 갱신 실패'));
  }

  _setupTokenClient() {
    this.tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: CONFIG.CLIENT_ID,
      scope: CONFIG.SCOPES + ' https://www.googleapis.com/auth/userinfo.profile https://www.googleapis.com/auth/userinfo.email',
      callback: (tokenResponse) => {
        if (tokenResponse && tokenResponse.access_token) {
          this.accessToken = tokenResponse.access_token;
          const expiresIn = parseInt(tokenResponse.expires_in, 10) || 3600;
          this.tokenExpiresAt = Date.now() + Math.max(expiresIn - 30, 60) * 1000;
          localStorage.setItem('chalna_access_token', this.accessToken);
          localStorage.setItem('chalna_token_expires_at', this.tokenExpiresAt.toString());

          const wasRefresh = Boolean(this._pendingRefresh);
          this._resolveRefresh(this.accessToken);

          this.fetchUserProfile()
            .then(() => {
              if (!wasRefresh) this._notifyState(true);
            })
            .catch(() => {
              if (!wasRefresh) this._notifyState(true);
            });
        } else {
          const err = new Error(tokenResponse?.error || '토큰을 받지 못했습니다.');
          if (this._pendingRefresh) {
            this._resolveRefresh(null, err);
          }
        }
      },
      error_callback: (err) => {
        console.error('Google Auth Error:', err);
        if (this._pendingRefresh) {
          this._resolveRefresh(null, new Error(err?.message || err?.type || '무음 토큰 갱신 실패'));
          return;
        }
        if (err?.type !== 'popup_closed') {
          alert('구글 로그인 중 오류가 발생했습니다: ' + (err.message || err.type || JSON.stringify(err)));
        }
      }
    });

    // 기존 토큰 유효성 확인
    if (this.isAuthenticated()) {
      this.fetchUserProfile()
        .then(() => {
          this._notifyState(true);
        })
        .catch((err) => {
          if (err?.code === 'AUTH_EXPIRED') {
            this.clearSession();
          } else {
            this._notifyState(true);
          }
        });
    } else if (this.accessToken) {
      // 만료된 세션 정리
      this.clearSession();
    } else {
      this._notifyState(false);
    }
  }

  isAuthenticated() {
    return !!this.accessToken && Date.now() < this.tokenExpiresAt;
  }

  getAccessToken() {
    if (this.isAuthenticated()) {
      return this.accessToken;
    }
    return null;
  }

  signIn() {
    if (!this.tokenClient) {
      alert('구글 인증 라이브러리가 아직 준비되지 않았습니다. 네트워크 연결을 확인한 뒤 다시 시도해 주세요.');
      return;
    }
    this.tokenClient.requestAccessToken({ prompt: 'consent' });
  }

  /**
   * 401 만료 시 팝업 동의 없이 무음 토큰 갱신 시도
   */
  trySilentRefresh() {
    if (!this.tokenClient) {
      return Promise.reject(new Error('Google 인증 클라이언트 미초기화'));
    }
    if (this._pendingRefresh) {
      return this._pendingRefresh.promise;
    }
    let resolveFn, rejectFn;
    const promise = new Promise((resolve, reject) => {
      resolveFn = resolve;
      rejectFn = reject;
    });
    this._pendingRefresh = { promise, resolve: resolveFn, reject: rejectFn };
    try {
      this.tokenClient.requestAccessToken({ prompt: '' });
    } catch (e) {
      this._resolveRefresh(null, e);
    }
    return promise;
  }

  clearSession() {
    this.accessToken = null;
    this.tokenExpiresAt = 0;
    this.userProfile = null;
    localStorage.removeItem('chalna_access_token');
    localStorage.removeItem('chalna_token_expires_at');
    this._notifyState(false);
  }

  logout() {
    if (this.accessToken && window.google?.accounts?.oauth2) {
      window.google.accounts.oauth2.revoke(this.accessToken, () => {
        console.log('Google token revoked');
      });
    }
    this.clearSession();
  }

  async fetchUserProfile() {
    if (!this.accessToken) return null;
    const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${this.accessToken}` }
    });
    if (res.status === 401 || res.status === 403) {
      const err = new Error('Google 세션이 만료되었습니다.');
      err.code = 'AUTH_EXPIRED';
      throw err;
    }
    if (!res.ok) throw new Error('User profile fetch failed');
    this.userProfile = await res.json();
    return this.userProfile;
  }

  onAuthStateChanged(callback) {
    this.onAuthStateChangedCallbacks.push(callback);
  }

  _notifyState(isSignedIn) {
    this.onAuthStateChangedCallbacks.forEach((cb) => {
      try {
        cb({ isSignedIn, user: this.userProfile, token: this.accessToken });
      } catch (e) {
        console.error(e);
      }
    });
  }
}

export const auth = new AuthManager();
