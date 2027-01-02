/**
 * 찰나(CHALNA) 머문곳 (Places Map) 모듈
 * - Leaflet 지도 + 한국 주요 지역 좌표 사전 + EXIF GPS 추출 + 이동 경로 아크 + 거리 계산
 */
import { db } from './db.js';
import { t } from './i18n.js';
import { escapeHtml } from './ui.js';

function escapeJsAttr(str) {
  return escapeHtml(String(str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
}

// 한국 주요 도시/구/명소 기본 좌표 매핑 (EXIF GPS 없을 때 주소 텍스트 기반 매핑)
const KNOWN_COORDS = {
  '성수동': [37.5445, 127.0560],
  '성수': [37.5445, 127.0560],
  '여의도': [37.5219, 126.9245],
  '한강공원': [37.5284, 126.9343],
  '연남동': [37.5661, 126.9254],
  '홍대': [37.5563, 126.9236],
  '강남': [37.4979, 127.0276],
  '잠실': [37.5133, 127.1001],
  '명동': [37.5636, 126.9826],
  '광화문': [37.5759, 126.9768],
  '이태원': [37.5345, 126.9946],
  '한남동': [37.5347, 127.0024],
  '삼청동': [37.5824, 126.9817],
  '북촌': [37.5826, 126.9830],
  '종로': [37.5704, 126.9922],
  '마포': [37.5663, 126.9019],
  '서초': [37.4837, 127.0324],
  '송파': [37.5145, 127.1059],
  '판교': [37.3948, 127.1112],
  '분당': [37.3827, 127.1189],
  '수원': [37.2636, 127.0286],
  '인천': [37.4563, 126.7052],
  '송도': [37.3826, 126.6565],
  '춘천': [37.8813, 127.7298],
  '강릉': [37.7519, 128.8761],
  '속초': [38.2070, 128.5918],
  '양양': [38.0754, 128.6189],
  '경주': [35.8562, 129.2247],
  '대구': [35.8714, 128.6014],
  '대전': [36.3504, 127.3845],
  '광주': [35.1595, 126.8526],
  '전주': [35.8242, 127.1480],
  '여수': [34.7604, 127.6622],
  '부산': [35.1796, 129.0756],
  '해운대': [35.1631, 129.1636],
  '광안리': [35.1532, 129.1189],
  '제주': [33.4996, 126.5312],
  '서귀포': [33.2541, 126.5601],
  '서울': [37.5665, 126.9780]
};

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function generateCurvedArc(start, end, segments = 20) {
  const [lat1, lng1] = start;
  const [lat2, lng2] = end;
  const midLat = (lat1 + lat2) / 2;
  const midLng = (lng1 + lng2) / 2;
  const dLat = lat2 - lat1;
  const dLng = lng2 - lng1;
  const dist = Math.sqrt(dLat * dLat + dLng * dLng);
  const curveOffset = Math.min(dist * 0.18, 0.35);
  const ctrlLat = midLat - dLng * (curveOffset / (dist || 1));
  const ctrlLng = midLng + dLat * (curveOffset / (dist || 1));

  const pts = [];
  for (let i = 0; i <= segments; i++) {
    const tVal = i / segments;
    const lat = (1 - tVal) ** 2 * lat1 + 2 * (1 - tVal) * tVal * ctrlLat + tVal ** 2 * lat2;
    const lng = (1 - tVal) ** 2 * lng1 + 2 * (1 - tVal) * tVal * ctrlLng + tVal ** 2 * lng2;
    pts.push([lat, lng]);
  }
  return pts;
}

export class ChalnaMapController {
  constructor() {
    this.mapInstance = null;
    this.routeLayer = null;
    this.showRoute = true;
    this.exifCoordCache = new Map();
  }

  destroy() {
    if (this.mapInstance) {
      try { this.mapInstance.remove(); } catch (_) {}
      this.mapInstance = null;
    }
    this.routeLayer = null;
  }

  async resolveRecordCoords(record, parseLocationFn) {
    if (typeof record.latitude === 'number' && typeof record.longitude === 'number') {
      return { lat: record.latitude, lng: record.longitude, label: parseLocationFn(record.content, record.location).location || 'GPS 위치' };
    }

    // 1) EXIF GPS 추출 시도 (로컬 캐시 Blob이 있는 경우)
    if (window.exifr && Array.isArray(record.mediaFiles) && record.mediaFiles.length > 0) {
      const firstFile = record.mediaFiles[0];
      if (this.exifCoordCache.has(firstFile)) {
        const cached = this.exifCoordCache.get(firstFile);
        if (cached) {
          return { ...cached, label: parseLocationFn(record.content, record.location).location || '사진 GPS' };
        }
      } else {
        try {
          const blob = await db.getMediaBlob(firstFile);
          if (blob && blob.type.startsWith('image/')) {
            const gps = await window.exifr.gps(blob);
            if (gps && typeof gps.latitude === 'number' && typeof gps.longitude === 'number') {
              const found = { lat: gps.latitude, lng: gps.longitude };
              this.exifCoordCache.set(firstFile, found);
              return { ...found, label: parseLocationFn(record.content, record.location).location || '사진 GPS' };
            }
          }
          this.exifCoordCache.set(firstFile, null);
        } catch (_) {
          this.exifCoordCache.set(firstFile, null);
        }
      }
    }

    // 2) 주소 텍스트 매칭
    const parsed = parseLocationFn(record.content, record.location);
    const loc = parsed.location || '';
    if (!loc) return null;

    for (const [keyword, coords] of Object.entries(KNOWN_COORDS)) {
      if (loc.includes(keyword)) {
        // 같은 키워드 마커가 완전히 겹치지 않도록 결정적 미세 오프셋 부여
        let hash = 0;
        for (let i = 0; i < (record.uuid || '').length; i++) {
          hash = (hash * 31 + record.uuid.charCodeAt(i)) % 1000;
        }
        const jitterLat = ((hash % 30) - 15) * 0.0004;
        const jitterLng = ((Math.floor(hash / 30) % 30) - 15) * 0.0004;
        return { lat: coords[0] + jitterLat, lng: coords[1] + jitterLng, label: loc };
      }
    }
    return null;
  }

  async render(container, records, mediaResolver, parseLocationFn, formatDateFn) {
    this.destroy();

    const points = [];
    for (const r of records) {
      const coords = await this.resolveRecordCoords(r, parseLocationFn);
      if (coords) {
        points.push({ record: r, ...coords });
      }
    }

    // 시간순 정렬 (이동 경로 계산용)
    const chronological = [...points].sort((a, b) => (a.record.timestamp || 0) - (b.record.timestamp || 0));
    let totalKm = 0;
    for (let i = 1; i < chronological.length; i++) {
      totalKm += haversineKm(
        chronological[i - 1].lat,
        chronological[i - 1].lng,
        chronological[i].lat,
        chronological[i].lng
      );
    }

    // 지역별 집계
    const regionCounts = {};
    points.forEach((p) => {
      const region = p.label.split(' ')[0] || p.label;
      regionCounts[region] = (regionCounts[region] || 0) + 1;
    });
    const topRegions = Object.entries(regionCounts).sort((a, b) => b[1] - a[1]).slice(0, 6);

    container.innerHTML = `
      <div class="space-y-5">
        <div class="t-card border rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 class="text-xl font-extrabold t-text flex items-center gap-2">🗺️ ${t('mapTitle')}</h2>
            <p class="text-xs t-text-muted mt-1">${t('mapSubtitle')}</p>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <div class="px-3.5 py-2 rounded-2xl t-surface border t-border text-xs">
              <span class="t-text-muted">${t('mapTotalPlaces')}</span>
              <span class="font-extrabold t-accent-text ml-1.5">${points.length}곳</span>
            </div>
            <div class="px-3.5 py-2 rounded-2xl t-surface border t-border text-xs">
              <span class="t-text-muted">${t('mapTotalDist')}</span>
              <span class="font-extrabold t-text ml-1.5">${totalKm.toFixed(1)} km</span>
            </div>
            <label class="inline-flex items-center gap-2 text-xs font-semibold t-text-secondary cursor-pointer px-3 py-2 rounded-2xl t-surface border t-border">
              <input id="map-toggle-route" type="checkbox" ${this.showRoute ? 'checked' : ''} class="accent-purple-600" />
              <span>${t('mapShowRoute')}</span>
            </label>
          </div>
        </div>

        ${points.length === 0 ? `
          <div class="t-card border rounded-3xl p-12 text-center">
            <div class="text-4xl mb-3">📍</div>
            <p class="text-sm font-medium t-text-muted max-w-md mx-auto">${t('mapNoLocations')}</p>
          </div>
        ` : `
          <div class="t-card border rounded-3xl p-3 relative">
            <div id="chalna-leaflet-map" class="chalna-map-container"></div>
          </div>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div class="t-card border rounded-3xl p-5">
              <h3 class="text-sm font-bold t-text mb-3">📌 자주 머문 장소</h3>
              <div class="flex flex-wrap gap-2">
                ${topRegions.map(([region, cnt]) => `
                  <span class="px-3 py-1.5 rounded-xl t-chip text-xs font-semibold">
                    📍 ${escapeHtml(region)} <span class="t-accent-text font-bold ml-1">${cnt}</span>
                  </span>
                `).join('')}
              </div>
            </div>
            <div class="lg:col-span-2 t-card border rounded-3xl p-5">
              <h3 class="text-sm font-bold t-text mb-3">🧭 최근 머문 찰나</h3>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-60 overflow-y-auto pr-1">
                ${points.slice(0, 8).map((p) => {
                  const parsed = parseLocationFn(p.record.content, p.record.location);
                  const safeUuid = escapeJsAttr(p.record.uuid);
                  return `
                    <div class="p-3 rounded-2xl t-surface border t-border cursor-pointer hover:opacity-90 transition"
                         onclick="window.focusMapPoint(${Number(p.lat)}, ${Number(p.lng)}, '${safeUuid}')">
                      <div class="flex items-center justify-between text-[11px] t-text-muted mb-1">
                        <span class="font-bold t-accent-text truncate">📍 ${escapeHtml(p.label)}</span>
                        <span>${escapeHtml(formatDateFn(p.record.timestamp))}</span>
                      </div>
                      <p class="text-xs t-text line-clamp-2">${escapeHtml(parsed.content || '(미디어 기록)')}</p>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        `}
      </div>
    `;

    if (points.length === 0 || typeof window.L === 'undefined') return;

    const L = window.L;
    const isDark = document.documentElement.classList.contains('dark');
    const map = L.map('chalna-leaflet-map', { zoomControl: true }).setView([points[0].lat, points[0].lng], 11);
    this.mapInstance = map;

    const tileUrl = isDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    L.tileLayer(tileUrl, {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(map);

    const bounds = [];
    const markerMap = new Map();

    for (const p of points) {
      let thumbUrl = p.record.demoImg || null;
      if (!thumbUrl && Array.isArray(p.record.mediaFiles) && p.record.mediaFiles.length > 0 && mediaResolver) {
        thumbUrl = await mediaResolver(p.record.mediaFiles[0]);
      }

      const typeEmoji = p.record.type === 'PHOTO' ? '📷' : p.record.type === 'VIDEO' ? '🎥' : p.record.type === 'VOICE' ? '🎙️' : '📝';
      const safeThumb = thumbUrl ? escapeHtml(thumbUrl) : '';
      const safeUuid = escapeJsAttr(p.record.uuid);
      const iconHtml = safeThumb && p.record.type !== 'VOICE' && p.record.type !== 'VIDEO'
        ? `<div class="chalna-pin" style="width:42px;height:42px;background:#fff;"><img src="${safeThumb}" style="width:100%;height:100%;object-fit:cover;" /></div>`
        : `<div class="chalna-pin" style="width:36px;height:36px;background:var(--accent);color:#fff;font-size:16px;">${typeEmoji}</div>`;

      const icon = L.divIcon({
        html: iconHtml,
        className: '',
        iconSize: [42, 42],
        iconAnchor: [21, 21]
      });

      const parsed = parseLocationFn(p.record.content, p.record.location);
      const popupHtml = `
        <div style="min-width:190px;max-width:240px;font-family:Pretendard,sans-serif;">
          <div style="font-weight:700;font-size:12px;margin-bottom:4px;color:#7c3aed;">📍 ${escapeHtml(p.label)}</div>
          <div style="font-size:11px;color:#64748b;margin-bottom:6px;">${escapeHtml(formatDateFn(p.record.timestamp))}</div>
          ${safeThumb && p.record.type === 'PHOTO' ? `<img src="${safeThumb}" style="width:100%;height:110px;object-fit:cover;border-radius:10px;margin-bottom:6px;cursor:pointer;" onclick="window.openRecordModal('${safeUuid}', 0)" />` : ''}
          <div style="font-size:12px;color:#1e293b;line-height:1.4;">${escapeHtml((parsed.content || '').slice(0, 90))}</div>
        </div>
      `;

      const marker = L.marker([p.lat, p.lng], { icon }).addTo(map).bindPopup(popupHtml);
      markerMap.set(p.record.uuid, marker);
      bounds.push([p.lat, p.lng]);
    }

    // 이동 경로 곡선 아크 렌더링
    const routeLayer = L.layerGroup();
    for (let i = 1; i < chronological.length; i++) {
      const arcPts = generateCurvedArc(
        [chronological[i - 1].lat, chronological[i - 1].lng],
        [chronological[i].lat, chronological[i].lng]
      );
      L.polyline(arcPts, {
        color: '#8b5cf6',
        weight: 2.5,
        opacity: 0.75,
        dashArray: '6, 6'
      }).addTo(routeLayer);
    }
    this.routeLayer = routeLayer;
    if (this.showRoute) routeLayer.addTo(map);

    if (bounds.length > 1) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
    }

    document.getElementById('map-toggle-route')?.addEventListener('change', (e) => {
      this.showRoute = e.target.checked;
      if (this.showRoute) {
        routeLayer.addTo(map);
      } else {
        map.removeLayer(routeLayer);
      }
    });

    window.focusMapPoint = (lat, lng, uuid) => {
      map.flyTo([lat, lng], 14, { duration: 0.7 });
      const m = markerMap.get(uuid);
      if (m) m.openPopup();
    };
  }
}

export const mapController = new ChalnaMapController();
