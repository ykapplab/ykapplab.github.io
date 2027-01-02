/**
 * 찰나(CHALNA) 로컬 IndexedDB 스토리지
 * - 레코드 CRUD + Soft Delete(Tombstone) 지원
 * - 미디어 Blob 로컬 캐시 + 용량 조회
 * - 로컬 JSON 백업 & 복원 지원
 */
import { CONFIG } from './config.js';
import { buildZip, parseZip, inferMimeFromName } from './backupZip.js';

class ChalnaDB {
  constructor() {
    this.db = null;
  }

  async init() {
    if (this.db) return this.db;

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(CONFIG.DB_NAME, CONFIG.DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = event.target.result;
        if (!db.objectStoreNames.contains('records')) {
          const recordStore = db.createObjectStore('records', { keyPath: 'uuid' });
          recordStore.createIndex('timestamp', 'timestamp', { unique: false });
          recordStore.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains('mediaBlobs')) {
          db.createObjectStore('mediaBlobs', { keyPath: 'fileName' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      };

      request.onsuccess = (event) => {
        this.db = event.target.result;
        resolve(this.db);
      };

      request.onerror = (event) => {
        console.error('IndexedDB open error:', event.target.error);
        reject(event.target.error);
      };
    });
  }

  async saveRecord(record) {
    return this.saveRecords([record]);
  }

  async saveRecords(records) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['records'], 'readwrite');
      const store = tx.objectStore('records');
      records.forEach((record) => {
        if (record && record.uuid) {
          store.put(record);
        }
      });
      tx.oncomplete = () => resolve();
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async getRecord(uuid) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['records'], 'readonly');
      const req = tx.objectStore('records').get(uuid);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async getAllRecordsIncludingDeleted() {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['records'], 'readonly');
      const req = tx.objectStore('records').getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async getAllRecords() {
    const list = await this.getAllRecordsIncludingDeleted();
    return list
      .filter((r) => !r.isDeleted)
      .sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  }

  async softDeleteRecord(uuid) {
    const rec = await this.getRecord(uuid);
    if (!rec) return null;
    const updated = {
      ...rec,
      isDeleted: true,
      updatedAt: Math.max(Date.now(), (Number(rec.updatedAt) || 0) + 1)
    };
    await this.saveRecord(updated);
    return updated;
  }

  async deleteRecordHard(uuid) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['records'], 'readwrite');
      tx.objectStore('records').delete(uuid);
      tx.oncomplete = () => resolve();
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async saveMediaBlob(fileName, blob) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['mediaBlobs'], 'readwrite');
      tx.objectStore('mediaBlobs').put({ fileName, blob, savedAt: Date.now() });
      tx.oncomplete = () => resolve();
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async getMediaBlob(fileName) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['mediaBlobs'], 'readonly');
      const req = tx.objectStore('mediaBlobs').get(fileName);
      req.onsuccess = () => resolve(req.result?.blob || null);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async deleteMediaBlob(fileName) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['mediaBlobs'], 'readwrite');
      tx.objectStore('mediaBlobs').delete(fileName);
      tx.oncomplete = () => resolve();
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async getCacheStats() {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['records', 'mediaBlobs'], 'readonly');
      let recordCount = 0;
      let mediaCount = 0;
      let mediaBytes = 0;

      const recReq = tx.objectStore('records').getAll();
      recReq.onsuccess = () => {
        recordCount = (recReq.result || []).filter((r) => !r.isDeleted).length;
      };

      const medReq = tx.objectStore('mediaBlobs').getAll();
      medReq.onsuccess = () => {
        const items = medReq.result || [];
        mediaCount = items.length;
        items.forEach((item) => {
          if (item.blob && item.blob.size) mediaBytes += item.blob.size;
        });
      };

      tx.oncomplete = () => resolve({ recordCount, mediaCount, mediaBytes });
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async clearMediaBlobs() {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['mediaBlobs'], 'readwrite');
      tx.objectStore('mediaBlobs').clear();
      tx.oncomplete = () => resolve();
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async setMeta(key, value) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['meta'], 'readwrite');
      tx.objectStore('meta').put({ key, value });
      tx.oncomplete = () => resolve();
      tx.onerror = (e) => reject(e.target.error);
    });
  }

  async getMeta(key) {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['meta'], 'readonly');
      const req = tx.objectStore('meta').get(key);
      req.onsuccess = () => resolve(req.result?.value || null);
      req.onerror = (e) => reject(e.target.error);
    });
  }

  async exportBackupJson() {
    const records = await this.getAllRecordsIncludingDeleted();
    return JSON.stringify(
      {
        version: 1,
        exportedAt: Date.now(),
        app: 'ChalnaWindows',
        records
      },
      null,
      2
    );
  }

  async importBackupJson(jsonText) {
    const parsed = JSON.parse(jsonText);
    const list = Array.isArray(parsed) ? parsed : parsed.records;
    if (!Array.isArray(list)) {
      throw new Error('올바른 찰나 백업 JSON 형식이 아닙니다.');
    }
    return this._mergeBackupRecords(list, new Map());
  }

  _extractAndroidMediaPaths(rec) {
    const out = [];
    if (Array.isArray(rec.mediaFiles)) {
      rec.mediaFiles.forEach((u) => { if (u) out.push(String(u).trim()); });
    }
    if (out.length === 0 && typeof rec.mediaUris === 'string' && rec.mediaUris.trim()) {
      try {
        const arr = rec.mediaUris.trim().startsWith('[')
          ? JSON.parse(rec.mediaUris)
          : rec.mediaUris.split(',');
        arr.forEach((u) => { if (u && String(u).trim()) out.push(String(u).trim()); });
      } catch (_) {}
    }
    if (out.length === 0 && rec.mediaUri && String(rec.mediaUri).trim()) {
      out.push(String(rec.mediaUri).trim());
    }
    return out;
  }

  async _mergeBackupRecords(list, zipMediaMap) {
    const existing = await this.getAllRecordsIncludingDeleted();
    const map = new Map(existing.map((r) => [r.uuid, r]));
    let imported = 0;
    let restoredMedia = 0;

    for (const raw of list) {
      if (!raw) continue;
      const uuid = String(raw.uuid || '').trim() || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `rec_${Date.now()}_${imported}`);
      const type = String(raw.type || 'TEXT').toUpperCase() === 'AUDIO' ? 'VOICE' : (['TEXT', 'PHOTO', 'VIDEO', 'VOICE'].includes(String(raw.type || 'TEXT').toUpperCase()) ? String(raw.type).toUpperCase() : 'TEXT');
      const timestamp = Number(raw.timestamp || raw.updatedAt || Date.now());
      const updatedAt = Number(raw.updatedAt || timestamp);
      const rawContent = String(raw.content || '');
      const rawMediaPaths = this._extractAndroidMediaPaths(raw);

      const prev = map.get(uuid) || existing.find((e) =>
        e.uuid !== uuid &&
        Number(e.timestamp || 0) === timestamp &&
        e.type === type &&
        String(e.content || '').trim() === rawContent.trim()
      );
      const prevUpdated = prev ? Number(prev.updatedAt || prev.timestamp || 0) : -1;

      if (!prev || updatedAt >= prevUpdated) {
        const mediaFiles = [];
        for (let idx = 0; idx < rawMediaPaths.length; idx++) {
          const pathKey = rawMediaPaths[idx];
          const zipBytes = zipMediaMap.get(pathKey) || zipMediaMap.get(pathKey.replace(/^\/+/, ''));
          if (zipBytes && zipBytes.length > 0) {
            const origName = pathKey.split(/[/\\]/).pop() || '';
            const extMatch = origName.match(/\.([a-zA-Z0-9]+)$/);
            const ext = extMatch ? extMatch[1].toLowerCase() : (type === 'PHOTO' ? 'jpg' : type === 'VIDEO' ? 'mp4' : 'm4a');
            const storedName = `media_${uuid}_${idx}.${ext}`;
            const mime = inferMimeFromName(storedName, type);
            await this.saveMediaBlob(storedName, new Blob([zipBytes], { type: mime }));
            mediaFiles.push(storedName);
            restoredMedia++;
          } else {
            const fallbackName = pathKey.split(/[/\\]/).pop() || pathKey;
            if (fallbackName && !fallbackName.includes('://')) {
              mediaFiles.push(fallbackName);
            }
          }
        }

        const tags = Array.isArray(raw.tags) ? JSON.stringify(raw.tags) : (typeof raw.tags === 'string' && raw.tags.trim() ? raw.tags : '[]');
        const comments = Array.isArray(raw.comments) ? JSON.stringify(raw.comments) : (typeof raw.comments === 'string' && raw.comments.trim() ? raw.comments : '[]');

        const merged = {
          uuid: prev && prev.uuid !== uuid ? prev.uuid : uuid,
          type,
          timestamp,
          updatedAt,
          content: rawContent,
          weather: String(raw.weather || ''),
          tags,
          comments,
          durationSeconds: Math.max(0, parseInt(raw.durationSeconds, 10) || 0),
          isDeleted: Boolean(raw.isDeleted),
          mediaFiles: Boolean(raw.isDeleted) ? [] : mediaFiles
        };
        if (raw.location) merged.location = raw.location;
        if (typeof raw.latitude === 'number' && typeof raw.longitude === 'number') {
          merged.latitude = raw.latitude;
          merged.longitude = raw.longitude;
        }
        map.set(merged.uuid, merged);
        imported++;
      }
    }

    await this.saveRecords(Array.from(map.values()));
    return { imported, restoredMedia };
  }

  /**
   * 안드로이드 CHALNA_Backup_*.zip 전체 백업(records.json + media/*) 내보내기
   */
  async exportFullBackupZip() {
    const records = await this.getAllRecords();
    const encoder = new TextEncoder();
    const entries = [];
    const androidRecords = [];

    for (let i = 0; i < records.length; i++) {
      const r = records[i];
      const remappedPaths = [];
      const mediaFiles = Array.isArray(r.mediaFiles) ? r.mediaFiles : [];

      for (let m = 0; m < mediaFiles.length; m++) {
        const mf = mediaFiles[m];
        const blob = await this.getMediaBlob(mf);
        if (blob && blob.size > 0) {
          const extMatch = String(mf).match(/\.([a-zA-Z0-9]+)$/);
          const ext = extMatch ? extMatch[1].toLowerCase() : (r.type === 'PHOTO' ? 'jpg' : r.type === 'VIDEO' ? 'mp4' : 'm4a');
          const entryName = `media/chalna_${i}_${r.timestamp}_${m}.${ext}`;
          const bytes = new Uint8Array(await blob.arrayBuffer());
          entries.push({ name: entryName, data: bytes });
          remappedPaths.push(entryName);
        }
      }

      let content = String(r.content || '');
      if (r.location && !content.includes('📍')) {
        content = content.trim() ? `${content.trim()}\n📍 ${r.location}` : `📍 ${r.location}`;
      }

      androidRecords.push({
        id: i + 1,
        timestamp: r.timestamp || Date.now(),
        updatedAt: r.updatedAt || r.timestamp || Date.now(),
        type: ['TEXT', 'PHOTO', 'VIDEO', 'VOICE'].includes(r.type) ? r.type : (r.type === 'AUDIO' ? 'VOICE' : 'TEXT'),
        content,
        mediaUri: remappedPaths[0] || '',
        durationSeconds: r.durationSeconds || 0,
        tags: typeof r.tags === 'string' ? r.tags : JSON.stringify(r.tags || []),
        comments: typeof r.comments === 'string' ? r.comments : JSON.stringify(r.comments || []),
        mediaUris: remappedPaths.length > 0 ? JSON.stringify(remappedPaths) : '',
        weather: r.weather || '',
        uuid: r.uuid
      });
    }

    const manifest = {
      version: 2,
      appName: 'CHALNA',
      exportedAt: Date.now(),
      count: androidRecords.length,
      records: androidRecords
    };
    entries.unshift({
      name: 'records.json',
      data: encoder.encode(JSON.stringify(manifest, null, 2))
    });

    const zipBytes = buildZip(entries);
    return new Blob([zipBytes], { type: 'application/zip' });
  }

  /**
   * 안드로이드 CHALNA_Backup_*.zip 전체 백업(records.json + media/*) 가져오기
   */
  async importFullBackupZip(arrayBuffer) {
    const files = await parseZip(arrayBuffer);
    const jsonBytes = files.get('records.json');
    if (!jsonBytes) {
      throw new Error('ZIP 파일 안에 records.json이 없습니다. 찰나 전체 백업 ZIP 파일을 선택해 주세요.');
    }
    const text = new TextDecoder('utf-8').decode(jsonBytes);
    const parsed = JSON.parse(text);
    const list = Array.isArray(parsed) ? parsed : parsed.records;
    if (!Array.isArray(list)) {
      throw new Error('records.json 형식이 올바르지 않습니다.');
    }
    return this._mergeBackupRecords(list, files);
  }

  async clearAll() {
    await this.init();
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction(['records', 'mediaBlobs', 'meta'], 'readwrite');
      tx.objectStore('records').clear();
      tx.objectStore('mediaBlobs').clear();
      tx.objectStore('meta').clear();
      tx.oncomplete = () => resolve();
      tx.onerror = (e) => reject(e.target.error);
    });
  }
}

export const db = new ChalnaDB();
