/**
 * 찰나(CHALNA) 기록 작성 / 수정 모달 (Composer)
 * - 글(TEXT + 체크리스트), 다중 사진(PHOTO), 동영상(VIDEO), 실시간 마이크 녹음(VOICE)
 * - 안드로이드 호환 미디어 포맷(audio/mp4 .m4a 우선), 실제 파일 확장자 보존, 📍 위치 줄 왕복 보존
 * - 브라우저 Geolocation + Open-Meteo 현재 날씨/주소 자동 첨부
 */
import { db } from './db.js';
import { t } from './i18n.js';
import { escapeHtml, parseRecordLocationAndContent } from './ui.js';

function generateUUID() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function wmoToEmoji(code) {
  if (code === 0) return '☀️ 맑음';
  if (code <= 3) return '⛅ 구름조금';
  if (code <= 48) return '🌫️ 안개';
  if (code <= 67) return '🌧️ 비';
  if (code <= 77) return '❄️ 눈';
  if (code <= 82) return '🌦️ 소나기';
  return '⛈️ 천둥번개';
}

function pickSupportedAudioRecorderFormat() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return { mimeType: '', ext: 'webm' };
  }
  const candidates = [
    { mimeType: 'audio/mp4', ext: 'm4a' },
    { mimeType: 'audio/mp4;codecs=mp4a.40.2', ext: 'm4a' },
    { mimeType: 'audio/webm;codecs=opus', ext: 'webm' },
    { mimeType: 'audio/webm', ext: 'webm' },
    { mimeType: 'audio/ogg;codecs=opus', ext: 'ogg' }
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
    } catch (_) {}
  }
  return { mimeType: '', ext: 'webm' };
}

function resolveMediaExtension(fileName, blobType, selectedType) {
  const nameMatch = String(fileName || '').match(/\.([a-zA-Z0-9]{2,5})$/);
  if (nameMatch) {
    const ext = nameMatch[1].toLowerCase();
    if (ext === 'jpeg') return 'jpg';
    return ext;
  }
  const mime = String(blobType || '').toLowerCase();
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('heic')) return 'heic';
  if (mime.includes('gif')) return 'gif';
  if (mime.includes('jpeg') || mime.includes('jpg')) return 'jpg';
  if (mime.includes('audio/mp4') || mime.includes('m4a') || mime.includes('aac')) return 'm4a';
  if (mime.includes('mpeg') || mime.includes('mp3')) return 'mp3';
  if (mime.includes('wav')) return 'wav';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('audio/webm')) return 'webm';
  if (mime.includes('quicktime')) return 'mov';
  if (mime.includes('video/webm')) return 'webm';
  if (mime.includes('video/mp4')) return 'mp4';
  if (selectedType === 'PHOTO') return 'jpg';
  if (selectedType === 'VIDEO') return 'mp4';
  return 'm4a';
}

export class RecordComposer {
  constructor(onSaved) {
    this.onSaved = onSaved;
    this.editingRecord = null;
    this.selectedType = 'TEXT';
    this.pendingFiles = []; // { fileName, blob, previewUrl, isExisting }
    this.mediaRecorder = null;
    this.audioChunks = [];
    this.recordingTimer = null;
    this.recordingSeconds = 0;
    this.coords = null;
  }

  open(existingRecord = null, defaultType = 'TEXT') {
    this.editingRecord = existingRecord;
    this.selectedType = existingRecord ? (existingRecord.type || 'TEXT') : defaultType;
    this.pendingFiles = [];
    this.recordingSeconds = existingRecord?.durationSeconds || 0;
    this.coords = existingRecord?.latitude != null ? { lat: existingRecord.latitude, lng: existingRecord.longitude } : null;

    if (existingRecord && Array.isArray(existingRecord.mediaFiles)) {
      existingRecord.mediaFiles.forEach((f) => {
        this.pendingFiles.push({ fileName: f, blob: null, previewUrl: null, isExisting: true });
      });
    }

    this._renderModal();
  }

  close() {
    this._stopRecordingIfActive();
    const modal = document.getElementById('composer-modal');
    if (modal) modal.remove();
  }

  _stopRecordingIfActive() {
    if (this.recordingTimer) {
      clearInterval(this.recordingTimer);
      this.recordingTimer = null;
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try { this.mediaRecorder.stop(); } catch (_) {}
    }
  }

  _renderModal() {
    document.getElementById('composer-modal')?.remove();

    const rec = this.editingRecord;
    const isEdit = Boolean(rec);
    const parsedLoc = rec ? parseRecordLocationAndContent(rec.content, rec.location) : { content: '', location: '' };
    let initialTags = '';
    if (rec?.tags) {
      try {
        const arr = typeof rec.tags === 'string' && rec.tags.trim().startsWith('[')
          ? JSON.parse(rec.tags)
          : (Array.isArray(rec.tags) ? rec.tags : String(rec.tags).split(','));
        initialTags = arr.map((x) => String(x).replace(/^#/, '').trim()).filter(Boolean).join(', ');
      } catch (_) {}
    }

    const dtValue = rec?.timestamp
      ? new Date(rec.timestamp - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16)
      : new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

    const wrapper = document.createElement('div');
    wrapper.id = 'composer-modal';
    wrapper.className = 'fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5';
    wrapper.innerHTML = `
      <div class="t-modal border rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto p-5 sm:p-6 shadow-2xl">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-extrabold t-text">${isEdit ? t('composerEditTitle') : t('composerNewTitle')}</h3>
          <button id="comp-close" class="w-8 h-8 rounded-full t-chip flex items-center justify-center text-sm hover:opacity-80">✕</button>
        </div>

        <!-- 기록 타입 선택 -->
        <div class="grid grid-cols-4 gap-2 mb-4" id="comp-type-tabs">
          ${[
            { id: 'TEXT', icon: '📝', label: t('typeText') },
            { id: 'PHOTO', icon: '📷', label: t('typePhoto') },
            { id: 'VIDEO', icon: '🎥', label: t('typeVideo') },
            { id: 'VOICE', icon: '🎙️', label: t('typeVoice') }
          ].map((tp) => `
            <button type="button" data-type="${tp.id}" class="comp-type-btn py-2 rounded-2xl text-xs font-bold border t-border transition ${this.selectedType === tp.id ? 't-accent-bg' : 't-surface t-text-secondary'}">
              ${tp.icon} ${tp.label}
            </button>
          `).join('')}
        </div>

        <!-- 본문 입력 -->
        <div class="mb-3">
          <textarea id="comp-content" rows="5" placeholder="${escapeHtml(t('composerPlaceholder'))}"
            class="w-full p-3.5 rounded-2xl border t-input text-sm leading-relaxed outline-none focus:ring-2 focus:ring-purple-500 resize-y">${escapeHtml(parsedLoc.content)}</textarea>
          <div class="flex flex-wrap items-center gap-2 mt-2">
            <button type="button" id="comp-add-todo" class="px-3 py-1 rounded-xl t-chip text-xs font-semibold hover:opacity-80">
              ☑️ ${t('addChecklist')}
            </button>
            <button type="button" id="comp-auto-env" class="px-3 py-1 rounded-xl t-chip text-xs font-semibold hover:opacity-80">
              🌤️ ${t('getWeather')}
            </button>
          </div>
        </div>

        <!-- 미디어 첨부 / 녹음 영역 -->
        <div id="comp-media-area" class="mb-4"></div>

        <!-- 메타 정보: 태그, 장소, 날씨, 일시 -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
          <div>
            <label class="block text-[11px] font-semibold t-text-muted mb-1">🏷️ 태그 (쉼표로 구분)</label>
            <input id="comp-tags" type="text" value="${escapeHtml(initialTags)}" placeholder="일상, 카페, 산책"
              class="w-full px-3 py-2 rounded-xl border t-input text-xs outline-none focus:ring-2 focus:ring-purple-500" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold t-text-muted mb-1">📍 장소</label>
            <input id="comp-location" type="text" value="${escapeHtml(parsedLoc.location)}" placeholder="예: 성수동 카페거리"
              class="w-full px-3 py-2 rounded-xl border t-input text-xs outline-none focus:ring-2 focus:ring-purple-500" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold t-text-muted mb-1">🌤️ 날씨</label>
            <input id="comp-weather" type="text" value="${escapeHtml(rec?.weather || '')}" placeholder="예: ☀️ 21°C 맑음"
              class="w-full px-3 py-2 rounded-xl border t-input text-xs outline-none focus:ring-2 focus:ring-purple-500" />
          </div>
          <div>
            <label class="block text-[11px] font-semibold t-text-muted mb-1">🕒 기록 일시</label>
            <input id="comp-datetime" type="datetime-local" value="${dtValue}"
              class="w-full px-3 py-2 rounded-xl border t-input text-xs outline-none focus:ring-2 focus:ring-purple-500" />
          </div>
        </div>

        <div class="flex justify-end gap-2">
          <button type="button" id="comp-cancel" class="px-4 py-2.5 rounded-2xl t-chip text-xs font-bold">${t('cancel')}</button>
          <button type="button" id="comp-save" class="px-6 py-2.5 rounded-2xl t-accent-bg text-xs font-bold shadow-md">✨ ${t('save')}</button>
        </div>
      </div>
    `;

    document.body.appendChild(wrapper);
    this._renderMediaArea();
    this._bindEvents(wrapper);
  }

  _renderMediaArea() {
    const area = document.getElementById('comp-media-area');
    if (!area) return;

    if (this.selectedType === 'TEXT') {
      area.innerHTML = '';
      return;
    }

    if (this.selectedType === 'VOICE') {
      const hasAudio = this.pendingFiles.length > 0;
      area.innerHTML = `
        <div class="p-4 rounded-2xl t-modal-surface border t-border flex flex-col items-center gap-3">
          <div class="flex items-center gap-3">
            <button type="button" id="comp-voice-rec-btn" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold flex items-center gap-1.5">
              🎙️ ${t('recordVoice')}
            </button>
            <span id="comp-voice-timer" class="text-xs font-mono font-bold t-text">${this.recordingSeconds}초</span>
            <label class="px-3 py-2 rounded-xl t-chip text-xs font-semibold cursor-pointer">
              📁 파일 선택
              <input id="comp-file-input" type="file" accept="audio/*" class="hidden" />
            </label>
          </div>
          ${hasAudio ? `<div class="text-xs text-emerald-500 font-semibold">✅ 음성 파일 준비됨 (${escapeHtml(this.pendingFiles[0].fileName)})</div>` : ''}
        </div>
      `;
      this._bindVoiceAndFileInputs();
      return;
    }

    const accept = this.selectedType === 'VIDEO' ? 'video/*' : 'image/*';
    const multiple = this.selectedType === 'PHOTO' ? 'multiple' : '';
    const previews = this.pendingFiles.map((f, idx) => `
      <div class="relative w-20 h-20 rounded-xl overflow-hidden border t-border t-surface flex items-center justify-center text-xs">
        ${f.previewUrl && this.selectedType === 'PHOTO' ? `<img src="${f.previewUrl}" class="w-full h-full object-cover" />` : `<span class="text-lg">${this.selectedType === 'VIDEO' ? '🎥' : '🖼️'}</span>`}
        <button type="button" data-remove-idx="${idx}" class="comp-remove-media absolute top-1 right-1 w-5 h-5 rounded-full bg-black/70 text-white text-[10px]">✕</button>
      </div>
    `).join('');

    area.innerHTML = `
      <div class="p-4 rounded-2xl t-modal-surface border border-dashed t-border">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-semibold t-text-secondary">${this.selectedType === 'VIDEO' ? '🎥 동영상 첨부' : '📷 사진 첨부 (최대 10장)'}</span>
          <label class="px-3 py-1.5 rounded-xl t-accent-bg text-xs font-bold cursor-pointer">
            + 파일 추가
            <input id="comp-file-input" type="file" accept="${accept}" ${multiple} class="hidden" />
          </label>
        </div>
        <div class="flex flex-wrap gap-2">${previews || '<span class="text-xs t-text-muted">선택된 파일이 없습니다.</span>'}</div>
      </div>
    `;
    this._bindVoiceAndFileInputs();
  }

  _bindVoiceAndFileInputs() {
    document.getElementById('comp-file-input')?.addEventListener('change', (e) => {
      const files = Array.from(e.target.files || []);
      if (this.selectedType !== 'PHOTO') this.pendingFiles = [];
      files.slice(0, 10 - this.pendingFiles.length).forEach((file) => {
        this.pendingFiles.push({
          fileName: file.name,
          blob: file,
          previewUrl: URL.createObjectURL(file),
          isExisting: false
        });
      });
      this._renderMediaArea();
    });

    document.querySelectorAll('.comp-remove-media').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = parseInt(btn.dataset.removeIdx, 10);
        this.pendingFiles.splice(idx, 1);
        this._renderMediaArea();
      });
    });

    const recBtn = document.getElementById('comp-voice-rec-btn');
    if (recBtn) {
      recBtn.addEventListener('click', async () => {
        if (this.mediaRecorder && this.mediaRecorder.state === 'recording') {
          this._stopRecordingIfActive();
          return;
        }
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const fmt = pickSupportedAudioRecorderFormat();
          this.audioChunks = [];
          this.recordingSeconds = 0;
          this.mediaRecorder = fmt.mimeType
            ? new MediaRecorder(stream, { mimeType: fmt.mimeType })
            : new MediaRecorder(stream);
          const actualMime = this.mediaRecorder.mimeType || fmt.mimeType || 'audio/webm';
          const actualExt = actualMime.includes('mp4') ? 'm4a' : (actualMime.includes('ogg') ? 'ogg' : 'webm');

          this.mediaRecorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) this.audioChunks.push(ev.data);
          };
          this.mediaRecorder.onstop = () => {
            stream.getTracks().forEach((tr) => tr.stop());
            const blob = new Blob(this.audioChunks, { type: actualMime });
            this.pendingFiles = [{ fileName: `voice_${Date.now()}.${actualExt}`, blob, previewUrl: URL.createObjectURL(blob), isExisting: false }];
            this._renderMediaArea();
          };
          this.mediaRecorder.start();
          recBtn.innerHTML = `⏹️ ${t('stopVoice')}`;
          const timerEl = document.getElementById('comp-voice-timer');
          this.recordingTimer = setInterval(() => {
            this.recordingSeconds++;
            if (timerEl) timerEl.innerText = `${this.recordingSeconds}초`;
          }, 1000);
        } catch (err) {
          alert('마이크 접근 권한이 필요합니다: ' + err.message);
        }
      });
    }
  }

  _bindEvents(wrapper) {
    wrapper.addEventListener('click', (e) => { if (e.target === wrapper) this.close(); });
    document.getElementById('comp-close')?.addEventListener('click', () => this.close());
    document.getElementById('comp-cancel')?.addEventListener('click', () => this.close());

    document.querySelectorAll('.comp-type-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this._stopRecordingIfActive();
        this.selectedType = btn.dataset.type;
        document.querySelectorAll('.comp-type-btn').forEach((b) => {
          const active = b.dataset.type === this.selectedType;
          b.className = `comp-type-btn py-2 rounded-2xl text-xs font-bold border t-border transition ${active ? 't-accent-bg' : 't-surface t-text-secondary'}`;
        });
        this._renderMediaArea();
      });
    });

    document.getElementById('comp-add-todo')?.addEventListener('click', () => {
      const ta = document.getElementById('comp-content');
      if (!ta) return;
      const prefix = ta.value && !ta.value.endsWith('\n') ? '\n' : '';
      ta.value += `${prefix}- [ ] `;
      ta.focus();
    });

    document.getElementById('comp-auto-env')?.addEventListener('click', async () => {
      const btn = document.getElementById('comp-auto-env');
      if (btn) btn.innerText = '⏳ 조회 중...';
      try {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 8000 });
        });
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        this.coords = { lat, lng };

        const [weatherRes, geoRes] = await Promise.all([
          fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current_weather=true`).then((r) => r.json()).catch(() => null),
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ko`).then((r) => r.json()).catch(() => null)
        ]);

        if (weatherRes?.current_weather) {
          const cw = weatherRes.current_weather;
          const wInput = document.getElementById('comp-weather');
          if (wInput) wInput.value = `${wmoToEmoji(cw.weathercode)} ${Math.round(cw.temperature)}°C`;
        }
        if (geoRes?.address) {
          const a = geoRes.address;
          const addr = [a.city || a.province || a.county, a.borough || a.suburb || a.town, a.quarter || a.neighbourhood || a.road]
            .filter(Boolean)
            .slice(0, 3)
            .join(' ');
          const lInput = document.getElementById('comp-location');
          if (lInput && addr) lInput.value = addr;
        }
      } catch (_) {
        alert('위치 정보를 가져올 수 없습니다. 브라우저 위치 권한을 확인하거나 직접 입력해 주세요.');
      } finally {
        if (btn) btn.innerText = `🌤️ ${t('getWeather')}`;
      }
    });

    document.getElementById('comp-save')?.addEventListener('click', () => this._save());
  }

  async _save() {
    const rawContent = (document.getElementById('comp-content')?.value || '').trim();
    const rawTags = (document.getElementById('comp-tags')?.value || '').trim();
    const location = (document.getElementById('comp-location')?.value || '').trim();
    const weather = (document.getElementById('comp-weather')?.value || '').trim();
    const dtVal = document.getElementById('comp-datetime')?.value;

    if (!rawContent && this.pendingFiles.length === 0) {
      alert('내용을 입력하거나 사진/영상/음성을 첨부해 주세요.');
      return;
    }

    // 안드로이드 ChalnaRecord와 완벽 호환: 위치 정보를 본문 📍 라인에 일관되게 기록
    const cleanedBody = rawContent
      .split('\n')
      .filter((line) => !line.trim().startsWith('📍'))
      .join('\n')
      .trim();
    const content = location
      ? (cleanedBody ? `${cleanedBody}\n📍 ${location}` : `📍 ${location}`)
      : cleanedBody;

    const isEdit = Boolean(this.editingRecord);
    const uuid = this.editingRecord?.uuid || generateUUID();
    const timestamp = dtVal ? new Date(dtVal).getTime() : (this.editingRecord?.timestamp || Date.now());
    const now = Math.max(Date.now(), (Number(this.editingRecord?.updatedAt) || 0) + 1);

    const tagArr = rawTags
      ? rawTags.split(',').map((s) => s.replace(/^#/, '').trim()).filter(Boolean)
      : [];

    // 미디어 파일 IndexedDB에 저장
    // - 신규 기록: media_<uuid>_<idx>.<ext> (안드로이드 표준 네이밍)
    // - 기존 기록에서 새 파일로 교체 시: 타임스탬프를 붙여 원격 Drive 캐시 충돌 방지
    const mediaFiles = [];
    for (let i = 0; i < this.pendingFiles.length; i++) {
      const item = this.pendingFiles[i];
      if (item.isExisting) {
        mediaFiles.push(item.fileName);
      } else if (item.blob) {
        const ext = resolveMediaExtension(item.fileName, item.blob.type, this.selectedType);
        const storedName = isEdit ? `media_${uuid}_${i}_${now}.${ext}` : `media_${uuid}_${i}.${ext}`;
        await db.saveMediaBlob(storedName, item.blob);
        mediaFiles.push(storedName);
      }
    }

    const record = {
      ...(this.editingRecord || {}),
      uuid,
      type: this.selectedType,
      timestamp,
      updatedAt: now,
      content,
      weather,
      location,
      tags: JSON.stringify(tagArr),
      comments: this.editingRecord?.comments || '[]',
      durationSeconds: this.recordingSeconds || 0,
      isDeleted: false,
      mediaFiles
    };
    if (this.coords && location) {
      record.latitude = this.coords.lat;
      record.longitude = this.coords.lng;
    } else if (!location) {
      delete record.latitude;
      delete record.longitude;
    }

    await db.saveRecord(record);
    this.close();
    if (this.onSaved) this.onSaved(record);
  }
}
