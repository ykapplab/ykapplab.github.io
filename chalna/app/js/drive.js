/**
 * Google Drive REST API v3 양방향 동기화 모듈 (appDataFolder)
 * - 안드로이드 ChalnaSyncEngine.kt 와 100% 호환되는 LWW + Soft Delete Tombstone 병합
 * - 중복 매니페스트 병합, 위치(📍) 왕복 보존, 미디어 누락 자동 복구, 파일 ID 캐시, 401 감지
 */
import { CONFIG } from './config.js';
import { db } from './db.js';
import { inferMimeFromName } from './backupZip.js';

const ANDROID_TYPES = new Set(['TEXT', 'PHOTO', 'VIDEO', 'VOICE']);

export function normalizeTypeForAndroid(rawType) {
  const upper = String(rawType || 'TEXT').toUpperCase();
  if (ANDROID_TYPES.has(upper)) return upper;
  if (upper === 'AUDIO') return 'VOICE';
  return 'TEXT';
}

export function normalizeJsonStringField(value) {
  if (value == null || value === '') return '[]';
  if (Array.isArray(value)) return JSON.stringify(value);
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return '[]';
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? JSON.stringify(parsed) : '[]';
      } catch (_) {
        return '[]';
      }
    }
    // 쉼표 구분 문자열(예: "#일상,#여행") 호환
    const items = trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    return JSON.stringify(items);
  }
  return '[]';
}

export function extractLocationFromContent(content) {
  if (!content) return '';
  const lines = String(content).split('\n');
  for (const line of lines) {
    if (line.includes('📍')) {
      const idx = line.indexOf('📍');
      const cleaned = line.substring(idx + '📍'.length).replace(/대한민국\s*/g, '').trim();
      if (cleaned) return cleaned;
    }
  }
  return '';
}

export function ensureLocationInContent(content, location) {
  const base = String(content || '');
  const loc = String(location || '').trim();
  if (!loc) return base;
  if (base.includes('📍')) return base;
  return base.trim() ? `${base.trim()}\n📍 ${loc}` : `📍 ${loc}`;
}

export function sanitizeMediaFileName(rawName) {
  const str = String(rawName || '').trim();
  if (!str) return '';
  if (str.includes('://') || str.includes('/') || str.includes('\\')) {
    const parts = str.split(/[/\\]/);
    return parts[parts.length - 1].trim();
  }
  return str;
}

export function normalizeRecordForLocal(raw, existingLocal = null) {
  const uuid = String(raw?.uuid || existingLocal?.uuid || '').trim();
  const type = normalizeTypeForAndroid(raw?.type);
  const timestamp = Number(raw?.timestamp ?? raw?.updatedAt ?? Date.now()) || Date.now();
  const updatedAt = Number(raw?.updatedAt ?? timestamp) || timestamp;
  const content = String(raw?.content ?? '');
  const derivedLoc = String(raw?.location || '').trim() || extractLocationFromContent(content);

  let mediaFiles = [];
  if (Array.isArray(raw?.mediaFiles)) {
    mediaFiles = raw.mediaFiles.map(sanitizeMediaFileName).filter(Boolean);
  } else if (typeof raw?.mediaFiles === 'string' && raw.mediaFiles.trim()) {
    try {
      const parsed = raw.mediaFiles.trim().startsWith('[') ? JSON.parse(raw.mediaFiles) : raw.mediaFiles.split(',');
      mediaFiles = parsed.map(sanitizeMediaFileName).filter(Boolean);
    } catch (_) {
      mediaFiles = [];
    }
  }

  const normalized = {
    uuid,
    type,
    timestamp,
    updatedAt,
    content,
    weather: String(raw?.weather ?? ''),
    tags: normalizeJsonStringField(raw?.tags),
    comments: normalizeJsonStringField(raw?.comments),
    durationSeconds: Math.max(0, parseInt(raw?.durationSeconds, 10) || 0),
    isDeleted: Boolean(raw?.isDeleted),
    mediaFiles: Boolean(raw?.isDeleted) ? [] : mediaFiles
  };

  if (derivedLoc) normalized.location = derivedLoc;

  if (typeof raw?.latitude === 'number' && typeof raw?.longitude === 'number') {
    normalized.latitude = raw.latitude;
    normalized.longitude = raw.longitude;
  } else if (
    existingLocal &&
    typeof existingLocal.latitude === 'number' &&
    typeof existingLocal.longitude === 'number' &&
    (!derivedLoc || derivedLoc === (existingLocal.location || extractLocationFromContent(existingLocal.content)))
  ) {
    // 안드로이드 왕복 시 좌표 필드가 생략되므로 같은 장소라면 기존 좌표 보존
    normalized.latitude = existingLocal.latitude;
    normalized.longitude = existingLocal.longitude;
  }

  return normalized;
}

export function normalizeRecordForRemote(local, remoteMediaNames) {
  const timestamp = Number(local?.timestamp || Date.now());
  const updatedAt = Number(local?.updatedAt || timestamp);
  const loc = String(local?.location || '').trim() || extractLocationFromContent(local?.content);
  const contentWithLoc = local?.isDeleted ? '' : ensureLocationInContent(local?.content || '', loc);

  const normalized = {
    uuid: local.uuid,
    type: normalizeTypeForAndroid(local.type),
    timestamp,
    updatedAt,
    content: contentWithLoc,
    weather: String(local.weather || ''),
    tags: normalizeJsonStringField(local.tags),
    comments: normalizeJsonStringField(local.comments),
    durationSeconds: Math.max(0, parseInt(local.durationSeconds, 10) || 0),
    isDeleted: Boolean(local.isDeleted),
    mediaFiles: Boolean(local.isDeleted) ? [] : remoteMediaNames
  };

  if (!local.isDeleted && loc) normalized.location = loc;
  if (!local.isDeleted && typeof local.latitude === 'number' && typeof local.longitude === 'number') {
    normalized.latitude = local.latitude;
    normalized.longitude = local.longitude;
  }
  return normalized;
}

function escapeDriveQueryValue(val) {
  return String(val || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function isAuthErrorStatus(status) {
  return status === 401;
}

async function createDriveError(res, fallbackMessage) {
  const errJson = await res.json().catch(() => ({}));
  const msg = errJson?.error?.message || fallbackMessage;
  const err = new Error(msg);
  err.status = res.status;
  if (isAuthErrorStatus(res.status)) err.code = 'AUTH_EXPIRED';
  return err;
}

function mergeManifestRecords(targetMap, recordsArray) {
  if (!Array.isArray(recordsArray)) return;
  for (const r of recordsArray) {
    if (!r || !r.uuid) continue;
    const prev = targetMap.get(r.uuid);
    const prevTs = prev ? (Number(prev.updatedAt) || Number(prev.timestamp) || 0) : -1;
    const curTs = Number(r.updatedAt) || Number(r.timestamp) || 0;
    if (!prev || curTs > prevTs || (curTs === prevTs && r.isDeleted && !prev.isDeleted)) {
      targetMap.set(r.uuid, r);
    }
  }
}

function findMatchingLocalRecord(localMap, allLocalList, remoteObj) {
  const direct = localMap.get(remoteObj.uuid);
  if (direct) return direct;

  // 안드로이드 ChalnaSyncEngine.kt 중복 방어 매칭 규칙과 동일
  const remoteTs = Number(remoteObj.timestamp || remoteObj.updatedAt || 0);
  const remoteType = normalizeTypeForAndroid(remoteObj.type);
  const remoteContentTrim = String(remoteObj.content || '').trim();
  if (!remoteTs) return null;

  return allLocalList.find((loc) => {
    if (!loc || loc.uuid === remoteObj.uuid) return false;
    return (
      Number(loc.timestamp || 0) === remoteTs &&
      normalizeTypeForAndroid(loc.type) === remoteType &&
      String(loc.content || '').trim() === remoteContentTrim
    );
  }) || null;
}

class DriveService {
  constructor() {
    this.baseUrl = 'https://www.googleapis.com/drive/v3';
    this.uploadUrl = 'https://www.googleapis.com/upload/drive/v3';
    this.blobUrlCache = new Map(); // fileName -> objectUrl
    this.mediaMetaCache = new Map(); // fileName -> { isVideo, isAudio, isHeic, size, mime }
    this.remoteFileIdCache = new Map(); // fileName -> fileId (최신 동기화 결과 캐시)
    this.isSyncing = false;
    this.pendingSync = false;
  }

  getMediaMeta(fileName) {
    return this.mediaMetaCache.get(fileName) || null;
  }

  evictMediaCache(fileName) {
    if (!fileName) return;
    const url = this.blobUrlCache.get(fileName);
    if (url) {
      try { URL.revokeObjectURL(url); } catch (_) {}
      this.blobUrlCache.delete(fileName);
    }
    this.mediaMetaCache.delete(fileName);
  }

  revokeAllBlobUrls() {
    for (const url of this.blobUrlCache.values()) {
      try { URL.revokeObjectURL(url); } catch (_) {}
    }
    this.blobUrlCache.clear();
  }

  /**
   * 블롭의 매직 넘버를 검사하여 실제 파일 포맷 식별 및 HEIC 호환 변환
   */
  async inspectAndProcessBlob(fileName, rawBlob) {
    if (!rawBlob || rawBlob.size === 0) {
      return { url: null, isVideo: false, isAudio: false, isHeic: false, isEmpty: true };
    }

    const buf = await rawBlob.slice(0, 32).arrayBuffer();
    const arr = new Uint8Array(buf);
    let ascii = '';
    for (let i = 0; i < arr.length; i++) {
      ascii += (arr[i] >= 32 && arr[i] <= 126) ? String.fromCharCode(arr[i]) : '.';
    }

    const lowerName = (fileName || '').toLowerCase();
    const isAudioExt = /\.(m4a|mp3|wav|aac|ogg|flac|weba)$/.test(lowerName);
    const isVideoExt = /\.(mp4|mov|webm|mkv|3gp)$/.test(lowerName);

    let isVideo = false;
    let isAudio = false;
    let isHeic = false;

    if (
      isAudioExt ||
      (rawBlob.type || '').startsWith('audio/') ||
      ascii.includes('ftypM4A') ||
      ascii.includes('M4A ') ||
      ascii.includes('mp4a') ||
      (arr[0] === 0xff && (arr[1] & 0xe0) === 0xe0)
    ) {
      isAudio = true;
    } else if (ascii.includes('heic') || ascii.includes('mif1') || ascii.includes('msf1') || lowerName.endsWith('.heic')) {
      isHeic = true;
    } else if (isVideoExt || (rawBlob.type || '').startsWith('video/') || ascii.includes('ftyp') || ascii.includes('moov')) {
      isVideo = true;
    }

    let finalBlob = rawBlob;
    if (isHeic && typeof window !== 'undefined' && window.heic2any) {
      try {
        const converted = await window.heic2any({ blob: rawBlob, toType: 'image/jpeg', quality: 0.88 });
        finalBlob = Array.isArray(converted) ? converted[0] : converted;
        await db.saveMediaBlob(fileName, finalBlob);
      } catch (err) {
        console.warn(`[Media] ${fileName} HEIC 변환 실패:`, err);
      }
    }

    const url = URL.createObjectURL(finalBlob);
    this.blobUrlCache.set(fileName, url);
    this.mediaMetaCache.set(fileName, { isVideo, isAudio, isHeic, size: finalBlob.size, mime: finalBlob.type });

    return { url, isVideo, isAudio, isHeic };
  }

  /**
   * appDataFolder 전체 파일 목록 일괄 조회
   * - 파일명 -> fileId 맵과 중복 매니페스트 목록을 함께 반환
   */
  async listAllAppDataFiles(token) {
    const fileMap = new Map();
    const fileMetaMap = new Map();
    const manifestFiles = [];
    let pageToken = null;

    do {
      const params = new URLSearchParams({
        spaces: 'appDataFolder',
        q: 'trashed = false',
        fields: 'nextPageToken, files(id, name, modifiedTime, size)',
        pageSize: '1000'
      });
      if (pageToken) params.set('pageToken', pageToken);

      const res = await fetch(`${this.baseUrl}/files?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        throw await createDriveError(res, '구글 드라이브 파일 목록 조회 실패');
      }
      const data = await res.json();
      (data.files || []).forEach((f) => {
        if (!f.name || !f.id) return;
        const modMs = f.modifiedTime ? Date.parse(f.modifiedTime) || 0 : 0;
        const sizeNum = parseInt(f.size, 10) || 0;

        if (f.name === CONFIG.MANIFEST_FILENAME) {
          manifestFiles.push({ id: f.id, modifiedTime: modMs, size: sizeNum });
        }

        const prevMeta = fileMetaMap.get(f.name);
        if (!prevMeta || modMs >= prevMeta.modifiedTime) {
          fileMap.set(f.name, f.id);
          fileMetaMap.set(f.name, { id: f.id, modifiedTime: modMs, size: sizeNum });
        }
      });
      pageToken = data.nextPageToken || null;
    } while (pageToken);

    manifestFiles.sort((a, b) => b.modifiedTime - a.modifiedTime || b.size - a.size);
    this.remoteFileIdCache = new Map(fileMap);

    return { fileMap, manifestFiles };
  }

  /**
   * Multipart 파일 업로드 (신규 생성 또는 기존 파일 덮어쓰기)
   */
  async uploadFileToAppData(token, fileName, blob, mimeType, existingFileId = null) {
    const metadata = existingFileId
      ? { name: fileName }
      : { name: fileName, parents: ['appDataFolder'] };

    const effectiveMime = mimeType || blob.type || inferMimeFromName(fileName);
    const boundary = '-------chalnaBoundary' + Date.now() + '_' + Math.random().toString(36).slice(2, 8);
    const metaPart =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: ${effectiveMime}\r\n\r\n`;
    const endPart = `\r\n--${boundary}--`;

    const body = new Blob([metaPart, blob, endPart], {
      type: `multipart/related; boundary=${boundary}`
    });

    const url = existingFileId
      ? `${this.uploadUrl}/files/${existingFileId}?uploadType=multipart`
      : `${this.uploadUrl}/files?uploadType=multipart`;

    const res = await fetch(url, {
      method: existingFileId ? 'PATCH' : 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': `multipart/related; boundary=${boundary}`
      },
      body
    });

    if (!res.ok) {
      throw await createDriveError(res, `파일 업로드 실패: ${fileName}`);
    }
    const data = await res.json();
    if (data.id) this.remoteFileIdCache.set(fileName, data.id);
    return data.id;
  }

  async deleteDriveFile(token, fileId) {
    if (!fileId) return;
    try {
      const res = await fetch(`${this.baseUrl}/files/${fileId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (isAuthErrorStatus(res.status)) {
        throw await createDriveError(res, '인증이 만료되었습니다.');
      }
    } catch (e) {
      if (e?.code === 'AUTH_EXPIRED') throw e;
      console.warn('Drive file delete warning:', e);
    }
  }

  /**
   * 🔄 안드로이드 ChalnaSyncEngine과 동일한 양방향 LWW 동기화 수행
   */
  async performBidirectionalSync(token) {
    if (!token) throw new Error('인증 토큰이 없습니다.');
    if (this.isSyncing) {
      this.pendingSync = true;
      return { skipped: true, queued: true };
    }
    this.isSyncing = true;
    this.pendingSync = false;

    try {
      // 1. 원격 appDataFolder 전체 파일 목록 조회 (중복 매니페스트 감지 포함)
      const { fileMap: remoteFiles, manifestFiles } = await this.listAllAppDataFiles(token);
      const manifestFileId = manifestFiles[0]?.id || null;

      // 2. 원격 매니페스트 다운로드 (중복 매니페스트 존재 시 안전하게 LWW 병합)
      const remoteRecordsMap = new Map();
      let hadDuplicateManifests = manifestFiles.length > 1;
      for (const mf of manifestFiles) {
        const res = await fetch(`${this.baseUrl}/files/${mf.id}?alt=media`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (isAuthErrorStatus(res.status)) {
          throw await createDriveError(res, '인증이 만료되었습니다.');
        }
        if (res.ok) {
          const json = await res.json().catch(() => ({}));
          mergeManifestRecords(remoteRecordsMap, json.records || []);
        }
      }

      // 3. [PULL] 원격 변경사항 -> 로컬 DB 병합 (LWW + Tombstone + 중복 방어)
      const allLocal = await db.getAllRecordsIncludingDeleted();
      const localMap = new Map(allLocal.map((r) => [r.uuid, r]));
      let pulledCount = 0;
      let pushedCount = 0;
      let uploadedMediaCount = 0;
      let failedMediaCount = 0;
      let manifestDirty = hadDuplicateManifests;

      const toSaveLocal = [];
      for (const [, remoteRaw] of remoteRecordsMap.entries()) {
        const local = findMatchingLocalRecord(localMap, allLocal, remoteRaw);
        const remoteUpdatedAt = Number(remoteRaw.updatedAt || remoteRaw.timestamp || 0);
        const localUpdatedAt = local ? Number(local.updatedAt || local.timestamp || 0) : 0;

        if (!local) {
          const normalized = normalizeRecordForLocal(remoteRaw);
          toSaveLocal.push(normalized);
          localMap.set(normalized.uuid, normalized);
          allLocal.push(normalized);
          pulledCount++;
        } else if (local.isDeleted && localUpdatedAt >= remoteUpdatedAt) {
          // 로컬 삭제가 더 최신 -> 부활 방지
          continue;
        } else if (remoteUpdatedAt > localUpdatedAt || (local.uuid !== remoteRaw.uuid && remoteUpdatedAt >= localUpdatedAt)) {
          const normalized = normalizeRecordForLocal(remoteRaw, local);
          if (local.uuid !== normalized.uuid) {
            // 중복 레코드의 UUID를 원격 UUID로 통합 (기존 로컬 레코드는 삭제 tombstone 처리하지 않고 정리)
            await db.deleteRecordHard(local.uuid);
            localMap.delete(local.uuid);
          }
          toSaveLocal.push(normalized);
          localMap.set(normalized.uuid, normalized);
          pulledCount++;

          if (normalized.isDeleted) {
            const oldMedia = local.mediaFiles || remoteRaw.mediaFiles || [];
            for (const mf of oldMedia) {
              await db.deleteMediaBlob(mf);
              this.evictMediaCache(mf);
            }
          }
        }
      }
      if (toSaveLocal.length > 0) {
        await db.saveRecords(toSaveLocal);
      }

      // 4. [PUSH] 로컬 신규/수정/삭제 레코드 및 누락 미디어 -> 원격 반영
      for (const local of localMap.values()) {
        const remote = remoteRecordsMap.get(local.uuid);
        const remoteUpdatedAt = remote ? Number(remote.updatedAt || remote.timestamp || 0) : 0;
        const localUpdatedAt = Number(local.updatedAt || local.timestamp || 0);
        const remoteMediaSet = new Set(Array.isArray(remote?.mediaFiles) ? remote.mediaFiles : []);
        const localMediaList = Array.isArray(local.mediaFiles)
          ? local.mediaFiles.map(sanitizeMediaFileName).filter(Boolean)
          : [];

        const hasMissingMedia =
          !local.isDeleted &&
          localMediaList.length > 0 &&
          localMediaList.some((mf) => !remoteMediaSet.has(mf) || !remoteFiles.has(mf));

        if (!remote || localUpdatedAt > remoteUpdatedAt || hasMissingMedia) {
          const remoteMediaNames = [];
          let recordChanged = !remote || localUpdatedAt > remoteUpdatedAt;

          if (local.isDeleted) {
            const prevMedia = [...new Set([...(remote?.mediaFiles || []), ...localMediaList])];
            for (const mf of prevMedia) {
              const fid = remoteFiles.get(mf);
              if (fid) {
                await this.deleteDriveFile(token, fid);
                remoteFiles.delete(mf);
                this.remoteFileIdCache.delete(mf);
              }
              await db.deleteMediaBlob(mf);
              this.evictMediaCache(mf);
            }
            recordChanged = true;
          } else if (localMediaList.length > 0) {
            for (const fileName of localMediaList) {
              if (!fileName) continue;
              if (remoteFiles.has(fileName)) {
                remoteMediaNames.push(fileName);
                if (!remoteMediaSet.has(fileName)) recordChanged = true;
              } else {
                const blob = await db.getMediaBlob(fileName);
                if (blob && blob.size > 0) {
                  try {
                    const mime = blob.type || inferMimeFromName(fileName, local.type);
                    const uploadedId = await this.uploadFileToAppData(token, fileName, blob, mime, null);
                    remoteFiles.set(fileName, uploadedId);
                    remoteMediaNames.push(fileName);
                    uploadedMediaCount++;
                    recordChanged = true;
                  } catch (err) {
                    if (err?.code === 'AUTH_EXPIRED') throw err;
                    console.warn(`[Sync] 미디어 업로드 실패 [${fileName}]:`, err);
                    failedMediaCount++;
                    if (remoteMediaSet.has(fileName)) remoteMediaNames.push(fileName);
                  }
                } else if (remoteMediaSet.has(fileName)) {
                  remoteMediaNames.push(fileName);
                } else {
                  failedMediaCount++;
                }
              }
            }
          }

          if (recordChanged) {
            manifestDirty = true;
            pushedCount++;
            const normalizedRemote = normalizeRecordForRemote(local, remoteMediaNames);
            remoteRecordsMap.set(local.uuid, normalizedRemote);
          }
        }
      }

      // 5. 변경사항이 있거나 원격 매니페스트가 아직 없다면 업로드
      const now = Date.now();
      if (manifestDirty || (!manifestFileId && remoteRecordsMap.size > 0)) {
        const manifestPayload = {
          version: 1,
          lastSyncTime: now,
          records: Array.from(remoteRecordsMap.values())
        };
        const manifestBlob = new Blob([JSON.stringify(manifestPayload)], { type: 'application/json' });
        const newManifestId = await this.uploadFileToAppData(
          token,
          CONFIG.MANIFEST_FILENAME,
          manifestBlob,
          'application/json',
          manifestFileId
        );
        await db.setMeta('manifestFileId', newManifestId);

        // 중복 매니페스트 파일이 있었다면 병합 완료 후 구버전 파일 정리
        if (hadDuplicateManifests) {
          for (let i = 1; i < manifestFiles.length; i++) {
            await this.deleteDriveFile(token, manifestFiles[i].id);
          }
        }
      }

      await db.setMeta('lastSyncTime', now);

      const activeRecords = await db.getAllRecords();
      const followUpNeeded = this.pendingSync;
      return {
        pulledCount,
        pushedCount,
        uploadedMediaCount,
        failedMediaCount,
        totalActive: activeRecords.length,
        lastSyncTime: now,
        records: activeRecords,
        followUpNeeded
      };
    } finally {
      this.isSyncing = false;
      this.pendingSync = false;
    }
  }

  /**
   * 이미지/영상/음성 파일 URL 반환 (메모리 캐시 -> IndexedDB -> Google Drive)
   */
  async getMediaUrl(token, fileName) {
    if (!fileName) return null;
    if (this.blobUrlCache.has(fileName)) {
      return this.blobUrlCache.get(fileName);
    }

    let cachedBlob = await db.getMediaBlob(fileName);
    if (cachedBlob && cachedBlob.size === 0) {
      await db.deleteMediaBlob(fileName);
      cachedBlob = null;
    }
    if (cachedBlob && cachedBlob.size > 0) {
      const result = await this.inspectAndProcessBlob(fileName, cachedBlob);
      return result.url;
    }

    if (!token) return null;

    try {
      let fileId = this.remoteFileIdCache.get(fileName) || null;
      if (!fileId) {
        const escapedName = escapeDriveQueryValue(fileName);
        const query = encodeURIComponent(`name = '${escapedName}' and trashed = false`);
        const listRes = await fetch(`${this.baseUrl}/files?spaces=appDataFolder&q=${query}&fields=files(id,name)`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!listRes.ok) return null;

        const listData = await listRes.json();
        const file = listData.files && listData.files[0];
        if (!file) return null;
        fileId = file.id;
        this.remoteFileIdCache.set(fileName, fileId);
      }

      const dlRes = await fetch(`${this.baseUrl}/files/${fileId}?alt=media`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!dlRes.ok) {
        if (dlRes.status === 404) this.remoteFileIdCache.delete(fileName);
        return null;
      }

      const blob = await dlRes.blob();
      if (!blob || blob.size === 0) return null;

      await db.saveMediaBlob(fileName, blob);
      const result = await this.inspectAndProcessBlob(fileName, blob);
      return result.url;
    } catch (e) {
      console.warn(`미디어 다운로드 실패 [${fileName}]:`, e);
      return null;
    }
  }

  async prefetchMediaList(token, records, onProgress) {
    const mediaFiles = [];
    records.forEach((r) => {
      if (Array.isArray(r.mediaFiles)) {
        r.mediaFiles.forEach((f) => {
          if (f && !mediaFiles.includes(f)) mediaFiles.push(f);
        });
      }
    });

    let completed = 0;
    const total = mediaFiles.length;
    for (const fileName of mediaFiles) {
      try {
        await this.getMediaUrl(token, fileName);
      } catch (_) {}
      completed++;
      if (onProgress) onProgress(completed, total);
    }
  }
}

export const drive = new DriveService();
