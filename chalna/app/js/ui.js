/**
 * 찰나(CHALNA) Windows App UI 렌더링 컴포넌트
 * - 타임라인 (체크리스트 토글, URL 자동 링크, 태그 클릭, 인라인 댓글, 수정/삭제/복사)
 * - 캘린더 (5단계 잔디 농도 히트맵, 포토 캘린더 모드, 연/월 선택기, 그날의 하이라이트 패널, 스트릭)
 * - 갤러리 (타입 필터링, 오디오 이퀄라이저, 비디오 호버 재생)
 * - 리캡 & 감성 스튜디오 (6대 지표, 24시간 활동 차트, 포켓북 PDF/HTML, 마크다운, 하이라이트 영상)
 */
import { drive } from './drive.js';
import { t } from './i18n.js';
import { settings } from './settings.js';

export function formatDate(timestamp) {
  const d = new Date(timestamp);
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  return `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일 (${dayNames[d.getDay()]})`;
}

export function formatTime(timestamp) {
  const d = new Date(timestamp);
  let hours = d.getHours();
  const minutes = d.getMinutes().toString().padStart(2, '0');
  const ampm = hours >= 12 ? '오후' : '오전';
  hours = hours % 12 || 12;
  return `${ampm} ${hours}:${minutes}`;
}

export function toDayKey(timestamp) {
  const d = new Date(timestamp);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * 안드로이드 ChalnaRecord.getTagsList() 와 동일한 통합 태그 파서
 * (JSON 배열 + 쉼표 구분 문자열 + 본문 내 #해시태그 모두 지원)
 */
export function parseRecordTags(record) {
  const set = new Set();
  const raw = record?.tags || '';
  if (raw) {
    try {
      if (typeof raw === 'string' && raw.trim().startsWith('[')) {
        JSON.parse(raw).forEach((x) => {
          const clean = String(x).replace(/^#/, '').trim();
          if (clean) set.add(clean);
        });
      } else if (Array.isArray(raw)) {
        raw.forEach((x) => {
          const clean = String(x).replace(/^#/, '').trim();
          if (clean) set.add(clean);
        });
      } else {
        String(raw).split(',').forEach((x) => {
          const clean = x.replace(/^#/, '').trim();
          if (clean) set.add(clean);
        });
      }
    } catch (_) {}
  }
  if (record?.content) {
    const matches = record.content.match(/#([a-zA-Z0-9가-힣_]+)/g) || [];
    matches.forEach((m) => {
      const clean = m.replace(/^#/, '').trim();
      if (clean) set.add(clean);
    });
  }
  return Array.from(set);
}

export function parseRecordComments(record) {
  if (!record?.comments) return [];
  try {
    const arr = typeof record.comments === 'string' ? JSON.parse(record.comments) : record.comments;
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

export function isTodoRecord(record) {
  if (!record?.content) return false;
  return record.content.split('\n').some((line) => /^\s*(-|\*)?\s*\[([ xX])\]\s+|^\s*[☐☑✅]\s+/.test(line));
}

export function getRecordTypeBadge(type, isTodo = false) {
  if (isTodo) {
    return `<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">☑️ 할 일</span>`;
  }
  switch (type) {
    case 'PHOTO':
      return `<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">📷 사진</span>`;
    case 'VIDEO':
      return `<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25">🎥 영상</span>`;
    case 'VOICE':
    case 'AUDIO':
      return `<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/25">🎙️ 음성</span>`;
    case 'HABIT':
      return `<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/25">⚡ 습관</span>`;
    default:
      return `<span class="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/25">📝 글</span>`;
  }
}

export function isMediaAudio(fileName, record) {
  if (record && (record.type === 'VOICE' || record.type === 'AUDIO')) return true;
  if (fileName && drive.getMediaMeta(fileName)?.isAudio) return true;
  if (!fileName) return false;
  return /\.(m4a|mp3|wav|aac|ogg|flac|weba)$/i.test(fileName);
}

export function isMediaVideo(fileName, record) {
  if (isMediaAudio(fileName, record)) return false;
  if (record && record.type === 'VIDEO') return true;
  if (fileName && drive.getMediaMeta(fileName)?.isVideo) return true;
  if (!fileName) return false;
  return /\.(mp4|mov|webm|mkv)$/i.test(fileName);
}

export function parseRecordLocationAndContent(rawContent, existingLocation) {
  let location = (existingLocation || '').trim();
  if (!rawContent) return { content: '', location };

  const lines = rawContent.split('\n');
  const cleanLines = [];
  for (const line of lines) {
    if (line.includes('📍')) {
      const idx = line.indexOf('📍');
      const textBefore = line.substring(0, idx).trim();
      const locText = line.substring(idx + '📍'.length).replace(/대한민국\s*/g, '').trim();
      if (locText && !location) location = locText;
      if (textBefore) cleanLines.push(textBefore);
    } else {
      cleanLines.push(line);
    }
  }
  return { content: cleanLines.join('\n').trim(), location };
}

function linkifyAndFormatLine(text) {
  const escaped = escapeHtml(text);
  // URL 자동 링크 (ChalnaLinkedText)
  return escaped.replace(
    /(https?:\/\/[^\s<]+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" class="t-accent-text underline hover:opacity-80 break-all">$1</a>'
  );
}

/**
 * 본문 렌더링: 체크리스트 항목은 클릭 가능한 체크박스로, 일반 줄은 링크/해시태그 강조
 */
function renderFormattedContent(content, recordUuid) {
  if (!content) return '';
  const lines = content.split('\n');
  return lines.map((line, lineIdx) => {
    const mdCheck = line.match(/^(\s*(?:-|\*)?\s*)\[([ xX])\]\s+(.*)$/);
    if (mdCheck) {
      const checked = mdCheck[2].toLowerCase() === 'x';
      return `
        <label class="todo-line cursor-pointer">
          <input type="checkbox" class="todo-checkbox" ${checked ? 'checked' : ''}
            onchange="window.toggleTodoLine('${recordUuid}', ${lineIdx})" />
          <span class="text-sm sm:text-base leading-relaxed ${checked ? 'todo-done' : ''}">${linkifyAndFormatLine(mdCheck[3])}</span>
        </label>
      `;
    }
    const symCheck = line.match(/^(\s*)([☐☑✅])\s+(.*)$/);
    if (symCheck) {
      const checked = symCheck[2] !== '☐';
      return `
        <label class="todo-line cursor-pointer">
          <input type="checkbox" class="todo-checkbox" ${checked ? 'checked' : ''}
            onchange="window.toggleTodoLine('${recordUuid}', ${lineIdx})" />
          <span class="text-sm sm:text-base leading-relaxed ${checked ? 'todo-done' : ''}">${linkifyAndFormatLine(symCheck[3])}</span>
        </label>
      `;
    }
    return `<div class="leading-relaxed text-sm sm:text-base min-h-[1.35rem]">${linkifyAndFormatLine(line)}</div>`;
  }).join('');
}

export function getNodeDotBorderColor(type) {
  switch (type) {
    case 'PHOTO': return 'border-emerald-500';
    case 'VIDEO': return 'border-indigo-500';
    case 'VOICE':
    case 'AUDIO': return 'border-purple-500';
    default: return 'border-blue-500';
  }
}

export function computeStreak(records) {
  const days = new Set(records.map((r) => toDayKey(r.timestamp)));
  if (days.size === 0) return 0;
  let streak = 0;
  const cursor = new Date();
  if (!days.has(toDayKey(cursor.getTime()))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  while (days.has(toDayKey(cursor.getTime()))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export const DEMO_RECORDS = [
  {
    uuid: 'demo-1',
    type: 'PHOTO',
    timestamp: Date.now() - 1000 * 60 * 45,
    updatedAt: Date.now() - 1000 * 60 * 45,
    content: '주말 아침 단골 카페에서 조용히 독서와 코딩 중 ☕ 창밖 햇살이 너무 따스하다.',
    weather: '☀️ 21°C 맑음',
    location: '성수동 카페거리',
    latitude: 37.5445,
    longitude: 127.0560,
    tags: '["일상", "카페", "독서"]',
    comments: JSON.stringify([{ id: 'c1', text: '아메리카노 산미가 딱 좋았다!', timestamp: Date.now() - 1000 * 60 * 20 }]),
    mediaFiles: ['demo_coffee.jpg'],
    demoImg: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?w=800&auto=format&fit=crop&q=80',
    isDeleted: false
  },
  {
    uuid: 'demo-2',
    type: 'TEXT',
    timestamp: Date.now() - 1000 * 60 * 60 * 3,
    updatedAt: Date.now() - 1000 * 60 * 60 * 3,
    content: '오늘의 찰나 윈도우즈 앱 체크리스트 ✨\n- [x] 양방향 Google Drive 동기화 적용\n- [x] 7종 감성 테마 & 폰트 시스템\n- [ ] 저녁 산책 30분 다녀오기\n참고: https://chalna.app',
    weather: '⛅ 19°C 구름조금',
    location: '서울 광화문',
    latitude: 37.5759,
    longitude: 126.9768,
    tags: '["개발", "찰나", "할일"]',
    comments: '[]',
    mediaFiles: [],
    isDeleted: false
  },
  {
    uuid: 'demo-3',
    type: 'PHOTO',
    timestamp: Date.now() - 1000 * 60 * 60 * 24,
    updatedAt: Date.now() - 1000 * 60 * 60 * 24,
    content: '퇴근길 한강 노을. 바쁜 하루 끝에 잠시 걸으며 숨을 고르는 시간.',
    weather: '🌅 17°C 노을',
    location: '여의도 한강공원',
    latitude: 37.5284,
    longitude: 126.9343,
    tags: '["산책", "노을", "힐링"]',
    comments: '[]',
    mediaFiles: ['demo_sunset.jpg'],
    demoImg: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80',
    isDeleted: false
  },
  {
    uuid: 'demo-4',
    type: 'PHOTO',
    timestamp: Date.now() - 1000 * 60 * 60 * 48,
    updatedAt: Date.now() - 1000 * 60 * 60 * 48,
    content: '오랜만에 친구들과 연남동 저녁 식사. 맛있는 음식과 좋은 대화는 언제나 최고의 충전이다.',
    weather: '🌙 15°C 맑은 밤',
    location: '연남동',
    latitude: 37.5661,
    longitude: 126.9254,
    tags: '["친구", "맛집", "충전"]',
    comments: '[]',
    mediaFiles: ['demo_food.jpg'],
    demoImg: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=80',
    isDeleted: false
  }
];

export class ChalnaUI {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.mediaResolver = null;
    this.galleryFilter = 'ALL';
    this.calYear = new Date().getFullYear();
    this.calMonth = new Date().getMonth();
    this.calSelectedDayKey = toDayKey(Date.now());
  }

  setMediaResolver(resolver) {
    this.mediaResolver = resolver;
  }

  // ── 1. 타임라인 렌더링 ──
  async renderTimeline(records) {
    if (!records || records.length === 0) {
      this.container.innerHTML = `
        <div class="text-center py-20 t-card rounded-3xl border p-8">
          <div class="w-16 h-16 t-accent-soft rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">✍️</div>
          <h3 class="text-lg font-bold t-text">${t('noRecordsTitle')}</h3>
          <p class="text-sm t-text-muted mt-1 max-w-sm mx-auto">${t('noRecordsDesc')}</p>
        </div>
      `;
      return;
    }

    const groups = {};
    records.forEach((r) => {
      const key = formatDate(r.timestamp);
      if (!groups[key]) groups[key] = [];
      groups[key].push(r);
    });

    let html = '<div class="space-y-10">';

    for (const [dateStr, items] of Object.entries(groups)) {
      html += `
        <div class="relative">
          <div class="sticky top-16 z-20 mb-5 flex items-center gap-3 t-bg/95 backdrop-blur-md py-2">
            <div class="flex items-center gap-2 px-4 py-1.5 rounded-full t-accent-bg shadow-md text-xs font-bold tracking-tight">
              <span>📅</span>
              <span>${dateStr}</span>
            </div>
            <div class="h-px flex-1 t-border bg-current opacity-15"></div>
            <span class="text-xs font-semibold px-2.5 py-0.5 rounded-full t-chip">${items.length}개의 찰나</span>
          </div>

          <div class="relative pl-7 sm:pl-10 space-y-5 before:absolute before:left-3 sm:before:left-4 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-300/60 dark:before:bg-slate-700/70">
      `;

      for (const item of items) {
        const { content, location } = parseRecordLocationAndContent(item.content, item.location);
        const dotColorClass = getNodeDotBorderColor(item.type);
        const tagList = parseRecordTags(item);
        const comments = parseRecordComments(item);
        const isTodo = isTodoRecord(item);

        const tagsHtml = tagList.map((tg) =>
          `<button type="button" onclick="window.filterByTag('${escapeHtml(tg)}')" class="text-xs t-accent-soft px-2.5 py-0.5 rounded-lg font-semibold hover:opacity-80 transition">#${escapeHtml(tg)}</button>`
        ).join(' ');

        let mediaHtml = '';
        if (item.demoImg) {
          mediaHtml = `
            <div class="mt-3 overflow-hidden rounded-2xl border t-border">
              <img src="${item.demoImg}" alt="사진" class="w-full max-h-96 object-cover hover:scale-[1.02] transition-transform duration-300 cursor-pointer" onclick="window.openRecordModal('${item.uuid}', 0)" />
            </div>
          `;
        } else if (Array.isArray(item.mediaFiles) && item.mediaFiles.length > 0 && this.mediaResolver) {
          const firstFile = item.mediaFiles[0];
          const mediaUrl = await this.mediaResolver(firstFile);
          if (mediaUrl) {
            if (isMediaVideo(firstFile, item)) {
              mediaHtml = `
                <div class="mt-3 overflow-hidden rounded-2xl border t-border bg-black cursor-pointer" onclick="window.openRecordModal('${item.uuid}', 0)">
                  <video src="${mediaUrl}" controls playsinline preload="metadata" class="w-full max-h-96 object-contain rounded-2xl"></video>
                </div>
              `;
            } else if (isMediaAudio(firstFile, item)) {
              mediaHtml = `
                <div class="mt-3 p-4 bg-gradient-to-r from-purple-900/35 via-indigo-900/25 to-slate-900/40 rounded-2xl border border-purple-500/30 flex flex-col gap-3">
                  <div class="flex items-center justify-between text-xs font-semibold text-purple-300">
                    <span>🎙️ 음성 찰나 기록</span>
                    ${item.durationSeconds ? `<span class="bg-purple-500/25 px-2 py-0.5 rounded-full text-[10px]">${item.durationSeconds}초</span>` : ''}
                  </div>
                  <audio src="${mediaUrl}" controls class="w-full"></audio>
                </div>
              `;
            } else if (item.mediaFiles.length === 1) {
              mediaHtml = `
                <div class="mt-3 overflow-hidden rounded-2xl border t-border">
                  <img src="${mediaUrl}" alt="사진" class="w-full max-h-96 object-cover hover:scale-[1.02] transition-transform duration-300 cursor-pointer" onclick="window.openRecordModal('${item.uuid}', 0)" />
                </div>
              `;
            } else {
              let gridHtml = '';
              for (let idx = 0; idx < item.mediaFiles.length; idx++) {
                const mUrl = await this.mediaResolver(item.mediaFiles[idx]);
                if (mUrl) {
                  gridHtml += `
                    <div class="relative aspect-square overflow-hidden rounded-xl border t-border">
                      <img src="${mUrl}" alt="사진" class="w-full h-full object-cover hover:scale-105 transition-transform duration-300 cursor-pointer" onclick="window.openRecordModal('${item.uuid}', ${idx})" />
                    </div>
                  `;
                }
              }
              const cols = item.mediaFiles.length === 2 ? 'grid-cols-2' : 'grid-cols-3';
              mediaHtml = `<div class="mt-3 grid ${cols} gap-2">${gridHtml}</div>`;
            }
          }
        }

        const commentsHtml = `
          <div class="mt-4 pt-3 border-t t-border">
            ${comments.length > 0 ? `
              <div class="space-y-1.5 mb-2.5">
                ${comments.map((c) => `
                  <div class="flex items-start justify-between gap-2 px-3 py-1.5 rounded-xl t-surface text-xs">
                    <div class="t-text-secondary">
                      <span class="mr-1">💬</span>${escapeHtml(c.text)}
                      <span class="text-[10px] t-text-muted ml-1.5">${formatTime(c.timestamp || Date.now())}</span>
                    </div>
                    <button type="button" onclick="window.deleteComment('${item.uuid}', '${c.id}')" class="text-[10px] t-text-muted hover:text-rose-500 shrink-0">✕</button>
                  </div>
                `).join('')}
              </div>
            ` : ''}
            <form onsubmit="window.addComment(event, '${item.uuid}')" class="flex items-center gap-2">
              <input name="commentText" type="text" placeholder="${t('commentPlaceholder')}"
                class="flex-1 px-3 py-1.5 rounded-xl border t-input text-xs outline-none focus:ring-1 focus:ring-purple-500" />
              <button type="submit" class="px-3 py-1.5 rounded-xl t-chip text-xs font-bold hover:opacity-80">${t('addComment')}</button>
            </form>
          </div>
        `;

        html += `
          <div class="relative group">
            <div class="absolute -left-7 sm:-left-10 top-5 w-6 sm:w-8 flex items-center justify-center pointer-events-none">
              <div class="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full t-bg border-[3px] ${dotColorClass} shadow-md"></div>
            </div>

            <div class="t-card rounded-2xl sm:rounded-3xl p-5 sm:p-6 border transition-all">
              <div class="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b t-border">
                <div class="flex items-center gap-2">
                  ${getRecordTypeBadge(item.type, isTodo)}
                  <span class="text-xs font-semibold t-text-muted">${formatTime(item.timestamp)}</span>
                </div>

                <div class="flex items-center gap-1.5 text-xs flex-wrap">
                  ${item.weather ? `<span class="px-2.5 py-0.5 rounded-full t-chip font-medium">${escapeHtml(item.weather)}</span>` : ''}
                  ${location ? `<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full t-chip max-w-[220px] truncate font-medium" title="${escapeHtml(location)}">📍 ${escapeHtml(location)}</span>` : ''}

                  <!-- 카드 액션 버튼 -->
                  <div class="flex items-center gap-1 ml-1">
                    <button type="button" onclick="window.copyRecordText('${item.uuid}')" title="${t('copy')}" class="w-7 h-7 rounded-lg t-chip flex items-center justify-center text-xs hover:opacity-80">📋</button>
                    <button type="button" onclick="window.editRecord('${item.uuid}')" title="${t('edit')}" class="w-7 h-7 rounded-lg t-chip flex items-center justify-center text-xs hover:opacity-80">✏️</button>
                    <button type="button" onclick="window.deleteRecord('${item.uuid}')" title="${t('delete')}" class="w-7 h-7 rounded-lg t-chip flex items-center justify-center text-xs hover:text-rose-500">🗑️</button>
                  </div>
                </div>
              </div>

              ${content ? `<div class="t-text select-text mb-2">${renderFormattedContent(content, item.uuid)}</div>` : (!mediaHtml ? `<p class="t-text-muted text-sm italic">(내용 없음)</p>` : '')}

              ${mediaHtml}

              ${tagsHtml ? `<div class="mt-3.5 flex flex-wrap gap-1.5">${tagsHtml}</div>` : ''}

              ${commentsHtml}
            </div>
          </div>
        `;
      }

      html += '</div></div>';
    }

    html += '</div>';
    this.container.innerHTML = html;
  }

  // ── 2. 캘린더(그날들) 렌더링: 5단계 잔디 히트맵 + 포토 캘린더 + 그날의 하이라이트 ──
  async renderCalendar(records, yearArg, monthArg) {
    if (yearArg !== undefined) this.calYear = yearArg;
    if (monthArg !== undefined) this.calMonth = monthArg;

    const year = this.calYear;
    const month = this.calMonth;
    const isPhotoMode = settings.get('calendarViewMode') === 'PHOTO';
    const todayKey = toDayKey(Date.now());

    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();

    const byDay = {};
    records.forEach((r) => {
      const k = toDayKey(r.timestamp);
      if (!byDay[k]) byDay[k] = [];
      byDay[k].push(r);
    });

    let activeDaysThisMonth = 0;
    for (let d = 1; d <= daysInMonth; d++) {
      const k = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (byDay[k]?.length > 0) activeDaysThisMonth++;
    }
    const streak = computeStreak(records);

    // 포토 캘린더 모드일 때 각 날짜의 대표 썸네일 미리 해결
    const dayThumbs = {};
    if (isPhotoMode) {
      for (let d = 1; d <= daysInMonth; d++) {
        const k = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const list = byDay[k] || [];
        const photoRec = list.find((r) => r.demoImg || (r.type === 'PHOTO' && Array.isArray(r.mediaFiles) && r.mediaFiles.length > 0));
        if (photoRec) {
          dayThumbs[k] = photoRec.demoImg || (this.mediaResolver ? await this.mediaResolver(photoRec.mediaFiles[0]) : null);
        }
      }
    }

    const monthInputVal = `${year}-${String(month + 1).padStart(2, '0')}`;
    const selectedRecords = (byDay[this.calSelectedDayKey] || []).sort((a, b) => a.timestamp - b.timestamp);

    let cellsHtml = '';
    for (let i = 0; i < firstDay.getDay(); i++) {
      cellsHtml += `<div class="h-16 sm:h-20 rounded-2xl t-surface opacity-40"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dayKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const list = byDay[dayKey] || [];
      const count = list.length;
      const isSelected = dayKey === this.calSelectedDayKey;
      const isToday = dayKey === todayKey;

      // 5단계 잔디 농도 계산 (0, 1, 2~3, 4~5, 6+)
      const grassLevel = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 5 ? 3 : 4;
      const thumbUrl = dayThumbs[dayKey];

      cellsHtml += `
        <div onclick="window.selectCalendarDay('${dayKey}')"
             class="relative h-16 sm:h-20 rounded-2xl p-2 flex flex-col justify-between cursor-pointer transition-all overflow-hidden border ${isSelected ? 'ring-2 ring-purple-500 t-accent-border' : 't-border'} ${!thumbUrl ? `grass-${grassLevel}` : 'bg-black'}">
          ${thumbUrl ? `<img src="${thumbUrl}" class="absolute inset-0 w-full h-full object-cover opacity-80" /><div class="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/60"></div>` : ''}
          <div class="relative z-10 flex items-center justify-between">
            <span class="text-xs font-bold ${thumbUrl ? 'text-white' : ''} ${isToday ? 'underline decoration-2' : ''}">${day}</span>
            ${isToday ? `<span class="w-1.5 h-1.5 rounded-full bg-purple-400"></span>` : ''}
          </div>
          <div class="relative z-10">
            ${count > 0 ? `<span class="inline-block px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${thumbUrl ? 'bg-black/60 text-white' : 'bg-black/15'}">${count}</span>` : ''}
          </div>
        </div>
      `;
    }

    // 선택된 날짜의 하이라이트 카드 HTML
    let highlightCardsHtml = '';
    if (selectedRecords.length === 0) {
      highlightCardsHtml = `<div class="py-10 text-center text-xs t-text-muted">${t('calNoDayRecords')}</div>`;
    } else {
      for (const rec of selectedRecords) {
        const parsed = parseRecordLocationAndContent(rec.content, rec.location);
        let thumb = rec.demoImg || null;
        if (!thumb && rec.type === 'PHOTO' && Array.isArray(rec.mediaFiles) && rec.mediaFiles[0] && this.mediaResolver) {
          thumb = await this.mediaResolver(rec.mediaFiles[0]);
        }
        highlightCardsHtml += `
          <div class="p-3.5 rounded-2xl t-surface border t-border hover:opacity-95 transition cursor-pointer"
               onclick="${thumb || (rec.mediaFiles && rec.mediaFiles.length) ? `window.openRecordModal('${rec.uuid}', 0)` : `window.editRecord('${rec.uuid}')`}">
            <div class="flex items-center justify-between text-[11px] t-text-muted mb-1.5">
              <div class="flex items-center gap-1.5">
                ${getRecordTypeBadge(rec.type, isTodoRecord(rec))}
                <span>${formatTime(rec.timestamp)}</span>
              </div>
              ${rec.weather ? `<span>${escapeHtml(rec.weather)}</span>` : ''}
            </div>
            ${thumb ? `<img src="${thumb}" class="w-full h-36 object-cover rounded-xl mb-2" />` : ''}
            ${parsed.content ? `<p class="text-xs t-text line-clamp-3 leading-relaxed">${escapeHtml(parsed.content)}</p>` : ''}
            ${parsed.location ? `<div class="text-[11px] t-text-muted mt-1.5">📍 ${escapeHtml(parsed.location)}</div>` : ''}
          </div>
        `;
      }
    }

    this.container.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <!-- 좌측 캘린더 카드 -->
        <div class="lg:col-span-8 t-card rounded-3xl p-5 sm:p-6 border">
          <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div class="flex items-center gap-2">
              <button id="cal-prev" class="w-9 h-9 rounded-xl t-chip font-bold hover:opacity-80">◀</button>
              <input id="cal-month-picker" type="month" value="${monthInputVal}"
                class="px-3 py-1.5 rounded-xl border t-input text-sm font-extrabold outline-none cursor-pointer" />
              <button id="cal-next" class="w-9 h-9 rounded-xl t-chip font-bold hover:opacity-80">▶</button>
              <button id="cal-today" class="px-3 py-1.5 rounded-xl t-accent-soft text-xs font-bold">${t('calToday')}</button>
            </div>

            <div class="flex items-center gap-2">
              <span class="text-xs font-semibold px-2.5 py-1 rounded-xl t-chip">📅 ${t('calActiveDays')} <b>${activeDaysThisMonth}일</b></span>
              <span class="text-xs font-semibold px-2.5 py-1 rounded-xl t-chip">🔥 ${t('calStreak')} <b>${streak}일</b></span>
              <button id="cal-mode-toggle" class="px-3 py-1.5 rounded-xl t-accent-bg text-xs font-bold">
                ${isPhotoMode ? `🌿 ${t('calGrassMode')}` : `🖼️ ${t('calPhotoMode')}`}
              </button>
            </div>
          </div>

          <div class="grid grid-cols-7 gap-2 text-center text-xs font-bold t-text-muted mb-2">
            <span class="text-rose-500">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span class="text-blue-500">토</span>
          </div>

          <div class="grid grid-cols-7 gap-2">${cellsHtml}</div>

          <!-- 5단계 잔디 농도 범례 -->
          <div class="mt-5 pt-4 border-t t-border flex items-center justify-between text-xs t-text-muted">
            <span class="font-semibold">${t('calLegendTitle')}</span>
            <div class="flex items-center gap-2">
              <span>${t('calLess')}</span>
              <div class="flex items-center gap-1.5">
                ${[
                  { cls: 'grass-0', lbl: '0' },
                  { cls: 'grass-1', lbl: '1' },
                  { cls: 'grass-2', lbl: '2~3' },
                  { cls: 'grass-3', lbl: '4~5' },
                  { cls: 'grass-4', lbl: '6+' }
                ].map((g) => `
                  <div class="flex flex-col items-center">
                    <span class="w-4 h-3 rounded border t-border ${g.cls}"></span>
                    <span class="text-[9px] font-bold mt-0.5">${g.lbl}</span>
                  </div>
                `).join('')}
              </div>
              <span>${t('calMore')}</span>
            </div>
          </div>
        </div>

        <!-- 우측 그날의 하이라이트 패널 -->
        <div class="lg:col-span-4 t-card rounded-3xl p-5 border">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h3 class="text-sm font-extrabold t-text">${this.calSelectedDayKey === todayKey ? t('calTodayHighlight') : t('calHighlightTitle')}</h3>
              <p class="text-xs t-accent-text font-bold mt-0.5">${this.calSelectedDayKey} (${selectedRecords.length}개)</p>
            </div>
            <div class="flex items-center gap-1">
              <button id="cal-day-prev" class="w-8 h-8 rounded-xl t-chip text-xs font-bold">◀</button>
              <button id="cal-day-next" class="w-8 h-8 rounded-xl t-chip text-xs font-bold">▶</button>
            </div>
          </div>

          <div class="space-y-3 max-h-[480px] overflow-y-auto pr-1">${highlightCardsHtml}</div>

          ${selectedRecords.length > 0 ? `
            <button onclick="window.jumpToTimelineDate('${this.calSelectedDayKey}')" class="mt-4 w-full py-2 rounded-2xl t-accent-soft text-xs font-bold hover:opacity-85">
              ⏱️ 타임라인에서 이 날만 보기
            </button>
          ` : ''}
        </div>
      </div>
    `;

    document.getElementById('cal-prev')?.addEventListener('click', () => {
      const prev = new Date(year, month - 1, 1);
      this.renderCalendar(records, prev.getFullYear(), prev.getMonth());
    });
    document.getElementById('cal-next')?.addEventListener('click', () => {
      const next = new Date(year, month + 1, 1);
      this.renderCalendar(records, next.getFullYear(), next.getMonth());
    });
    document.getElementById('cal-month-picker')?.addEventListener('change', (e) => {
      const [yStr, mStr] = (e.target.value || '').split('-');
      if (yStr && mStr) this.renderCalendar(records, parseInt(yStr, 10), parseInt(mStr, 10) - 1);
    });
    document.getElementById('cal-today')?.addEventListener('click', () => {
      const now = new Date();
      this.calSelectedDayKey = toDayKey(now.getTime());
      this.renderCalendar(records, now.getFullYear(), now.getMonth());
    });
    document.getElementById('cal-mode-toggle')?.addEventListener('click', () => {
      settings.set('calendarViewMode', isPhotoMode ? 'GRASS' : 'PHOTO');
      this.renderCalendar(records, year, month);
    });
    document.getElementById('cal-day-prev')?.addEventListener('click', () => this._shiftSelectedDay(records, -1));
    document.getElementById('cal-day-next')?.addEventListener('click', () => this._shiftSelectedDay(records, 1));
  }

  _shiftSelectedDay(records, delta) {
    const [y, m, d] = this.calSelectedDayKey.split('-').map(Number);
    const dt = new Date(y, m - 1, d + delta);
    this.calSelectedDayKey = toDayKey(dt.getTime());
    this.renderCalendar(records, dt.getFullYear(), dt.getMonth());
  }

  // ── 3. 갤러리 렌더링 ──
  async renderGallery(records) {
    const allMedia = records.filter((r) => r.demoImg || (Array.isArray(r.mediaFiles) && r.mediaFiles.length > 0));
    const filtered = allMedia.filter((r) => {
      if (this.galleryFilter === 'ALL') return true;
      const firstFile = r.mediaFiles?.[0];
      const isAud = isMediaAudio(firstFile, r);
      const isVid = !isAud && isMediaVideo(firstFile, r);
      if (this.galleryFilter === 'PHOTO') return !isAud && !isVid;
      if (this.galleryFilter === 'VIDEO') return isVid;
      if (this.galleryFilter === 'VOICE') return isAud;
      return true;
    });

    const filterBar = `
      <div class="flex items-center gap-2 mb-5">
        ${[
          { id: 'ALL', label: `전체 (${allMedia.length})` },
          { id: 'PHOTO', label: '📷 사진' },
          { id: 'VIDEO', label: '🎥 영상' },
          { id: 'VOICE', label: '🎙️ 음성' }
        ].map((f) => `
          <button data-gal-filter="${f.id}" class="gal-filter-btn px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${this.galleryFilter === f.id ? 't-accent-bg' : 't-chip'}">
            ${f.label}
          </button>
        `).join('')}
      </div>
    `;

    if (filtered.length === 0) {
      this.container.innerHTML = `${filterBar}
        <div class="text-center py-20 t-card rounded-3xl border p-8">
          <div class="text-3xl mb-3">🖼️</div>
          <h3 class="text-base font-bold t-text">표시할 미디어 찰나가 없습니다</h3>
        </div>
      `;
      this._bindGalleryFilters(records);
      return;
    }

    let gridHtml = '<div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">';
    for (const r of filtered) {
      const firstFile = r.mediaFiles?.[0];
      let src = r.demoImg;
      if (!src && this.mediaResolver && firstFile) {
        src = await this.mediaResolver(firstFile);
      }
      if (!src) continue;

      const isAud = isMediaAudio(firstFile, r);
      const isVid = !isAud && isMediaVideo(firstFile, r);
      const durationText = r.durationSeconds > 0 ? `${r.durationSeconds}초` : (isAud ? '음성' : '영상');

      let mediaTag = '';
      let badgeHtml = '';

      if (isVid) {
        mediaTag = `<video src="${src}" class="w-full h-full object-cover" muted playsinline preload="metadata" onmouseover="this.play()" onmouseout="this.pause()"></video>`;
        badgeHtml = `<div class="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-black/65 text-white text-[11px] font-semibold">🎥 ${durationText}</div>`;
      } else if (isAud) {
        mediaTag = `
          <div class="w-full h-full bg-gradient-to-br from-[#1e1b4b] via-[#2e1065] to-[#0f172a] flex flex-col items-center justify-center p-3">
            <div class="w-11 h-11 rounded-2xl bg-purple-500/25 border border-purple-300/40 flex items-center justify-center text-xl mb-2">🎙️</div>
            <div class="flex items-end gap-1 h-10">
              <div class="w-1.5 bg-purple-400 rounded-full h-4 eq-bar"></div>
              <div class="w-1.5 bg-pink-400 rounded-full h-9 eq-bar" style="animation-delay:0.2s"></div>
              <div class="w-1.5 bg-cyan-400 rounded-full h-10 eq-bar" style="animation-delay:0.35s"></div>
              <div class="w-1.5 bg-purple-300 rounded-full h-6 eq-bar" style="animation-delay:0.15s"></div>
              <div class="w-1.5 bg-indigo-400 rounded-full h-8 eq-bar" style="animation-delay:0.4s"></div>
            </div>
          </div>
        `;
        badgeHtml = `<div class="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-purple-900/90 text-purple-100 text-[11px] font-bold">🎙️ ${durationText}</div>`;
      } else {
        mediaTag = `<img src="${src}" alt="" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />`;
        if (Array.isArray(r.mediaFiles) && r.mediaFiles.length > 1) {
          badgeHtml = `<div class="absolute top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-black/65 text-white text-[11px] font-semibold">📷 +${r.mediaFiles.length}</div>`;
        }
      }

      const parsed = parseRecordLocationAndContent(r.content, r.location);
      gridHtml += `
        <div class="relative group aspect-square overflow-hidden rounded-2xl t-card border cursor-pointer"
             onclick="window.openRecordModal('${r.uuid}', 0)">
          ${badgeHtml}
          ${mediaTag}
          <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-end text-white pointer-events-none">
            <span class="text-[11px] font-semibold">${formatDate(r.timestamp)}</span>
            ${parsed.content ? `<p class="text-xs line-clamp-2 mt-0.5 text-slate-200">${escapeHtml(parsed.content)}</p>` : ''}
          </div>
        </div>
      `;
    }
    gridHtml += '</div>';

    this.container.innerHTML = filterBar + gridHtml;
    this._bindGalleryFilters(records);
  }

  _bindGalleryFilters(records) {
    document.querySelectorAll('.gal-filter-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.galleryFilter = btn.dataset.galFilter;
        this.renderGallery(records);
      });
    });
  }

  // ── 4. 이음 (리캡 & CHALNA 감성 스튜디오) ──
  renderRecap(records) {
    const totalCount = records.length;
    let textCount = 0, photoCount = 0, videoCount = 0, voiceCount = 0, todoCount = 0, totalChars = 0;
    const hourDist = Array(24).fill(0);
    const tagCount = {};

    records.forEach((r) => {
      if (r.type === 'PHOTO' || r.demoImg) photoCount++;
      else if (r.type === 'VIDEO') videoCount++;
      else if (r.type === 'VOICE' || r.type === 'AUDIO') voiceCount++;
      else textCount++;

      if (isTodoRecord(r)) todoCount++;
      if (r.content) totalChars += r.content.length;

      const h = new Date(r.timestamp).getHours();
      hourDist[h]++;

      parseRecordTags(r).forEach((tg) => {
        tagCount[tg] = (tagCount[tg] || 0) + 1;
      });
    });

    const streak = computeStreak(records);
    const maxHourVal = Math.max(...hourDist, 1);
    let peakHour = 0;
    hourDist.forEach((cnt, h) => { if (cnt > hourDist[peakHour]) peakHour = h; });
    const topTags = Object.entries(tagCount).sort((a, b) => b[1] - a[1]).slice(0, 8);

    this.container.innerHTML = `
      <div class="max-w-5xl mx-auto space-y-6">
        <!-- 헤더 -->
        <div class="t-card border rounded-3xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 class="text-xl font-extrabold t-text">🌌 ${t('recapTitle')}</h2>
            <p class="text-xs t-text-muted mt-1">${t('recapSubtitle')}</p>
          </div>
          <div class="flex items-center gap-2 text-xs">
            <span class="px-3 py-1.5 rounded-xl t-accent-soft font-extrabold">🔥 연속 ${streak}일</span>
            <span class="px-3 py-1.5 rounded-xl t-chip font-bold">총 ${totalChars.toLocaleString()}자</span>
          </div>
        </div>

        <!-- 6대 핵심 수치 -->
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          ${[
            { icon: '✨', label: '총 찰나', val: `${totalCount}개` },
            { icon: '📝', label: '글 기록', val: `${textCount}개` },
            { icon: '📷', label: '사진', val: `${photoCount}개` },
            { icon: '🎥', label: '영상', val: `${videoCount}개` },
            { icon: '🎙️', label: '음성', val: `${voiceCount}개` },
            { icon: '☑️', label: '할 일', val: `${todoCount}개` }
          ].map((s) => `
            <div class="t-card border rounded-2xl p-4">
              <div class="text-xl mb-2">${s.icon}</div>
              <div class="text-[11px] t-text-muted font-medium">${s.label}</div>
              <div class="text-lg font-extrabold t-text mt-0.5">${s.val}</div>
            </div>
          `).join('')}
        </div>

        <!-- ✨ CHALNA 감성 스튜디오 (포켓북 PDF/HTML · 마크다운 · 하이라이트 영상) -->
        <div class="t-card border rounded-3xl p-6">
          <div class="mb-4">
            <h3 class="text-base font-extrabold t-text flex items-center gap-2">✨ ${t('studioTitle')}</h3>
            <p class="text-xs t-text-muted mt-0.5">${t('studioSubtitle')}</p>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <!-- 1. 감성 포켓북 PDF/HTML -->
            <div class="p-5 rounded-2xl t-surface border t-border flex flex-col justify-between gap-4">
              <div>
                <div class="text-2xl mb-2">📚</div>
                <h4 class="font-extrabold text-sm t-text">${t('exportPocketbook')}</h4>
                <p class="text-xs t-text-muted mt-1 leading-relaxed">4가지 감성 테마로 완성하는 인쇄용 PDF 매거진 & 영구 소장 HTML 웹북</p>
                <div class="mt-3">
                  <select id="studio-pb-theme" class="w-full px-2.5 py-1.5 rounded-xl border t-input text-xs font-semibold">
                    <option value="IVORY">클래식 아이보리</option>
                    <option value="CINEMA">다크 시네마</option>
                    <option value="SAGE">세이지 저널</option>
                    <option value="SAKURA">사쿠라 노트</option>
                  </select>
                </div>
              </div>
              <div class="flex gap-2">
                <button id="btn-export-pdf" class="flex-1 py-2 rounded-xl t-accent-bg text-xs font-bold">🖨️ PDF 인쇄</button>
                <button id="btn-export-html" class="flex-1 py-2 rounded-xl t-chip text-xs font-bold">🌐 HTML 저장</button>
              </div>
            </div>

            <!-- 2. 마크다운 리캡 -->
            <div class="p-5 rounded-2xl t-surface border t-border flex flex-col justify-between gap-4">
              <div>
                <div class="text-2xl mb-2">📄</div>
                <h4 class="font-extrabold text-sm t-text">${t('exportMarkdown')}</h4>
                <p class="text-xs t-text-muted mt-1 leading-relaxed">Notion, Obsidian 등에 바로 붙여넣을 수 있는 날짜별 마크다운 아카이브</p>
              </div>
              <div class="flex gap-2">
                <button id="btn-export-md" class="flex-1 py-2 rounded-xl t-accent-bg text-xs font-bold">⬇️ .md 저장</button>
                <button id="btn-copy-md" class="flex-1 py-2 rounded-xl t-chip text-xs font-bold">📋 복사</button>
              </div>
            </div>

            <!-- 3. 하이라이트 영상 -->
            <div class="p-5 rounded-2xl t-surface border t-border flex flex-col justify-between gap-4">
              <div>
                <div class="text-2xl mb-2">🎬</div>
                <h4 class="font-extrabold text-sm t-text">${t('exportMovie')}</h4>
                <p class="text-xs t-text-muted mt-1 leading-relaxed">사진 찰나를 Ken Burns 줌 + 감성 자막 + 앰비언트 BGM 영상(WebM)으로 렌더링</p>
                <p id="studio-movie-status" class="text-[11px] t-accent-text font-semibold mt-2 min-h-[1rem]"></p>
              </div>
              <button id="btn-export-movie" class="w-full py-2 rounded-xl t-accent-bg text-xs font-bold">🎬 하이라이트 영상 제작</button>
            </div>
          </div>
        </div>

        <!-- 24시간 활동 분포 차트 & 태그 랭킹 -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div class="t-card border rounded-3xl p-6">
            <div class="flex items-center justify-between mb-4">
              <h4 class="font-extrabold text-sm t-text">⏰ 시간대별 찰나 활동 (피크: ${peakHour}시)</h4>
            </div>
            <div class="flex items-end gap-1 h-36 pt-4">
              ${hourDist.map((cnt, h) => {
                const pct = Math.max(Math.round((cnt / maxHourVal) * 100), cnt > 0 ? 14 : 6);
                return `
                  <div class="flex-1 h-full flex flex-col items-center justify-end gap-1 group" title="${h}시: ${cnt}개">
                    <div class="w-full flex-1 flex items-end">
                      <div class="w-full rounded-t-md transition-all ${cnt > 0 ? 't-accent-bg' : 't-chip opacity-40'}" style="height:${pct}%"></div>
                    </div>
                    <span class="text-[9px] t-text-muted leading-none">${h % 6 === 0 ? h : ''}</span>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="t-card border rounded-3xl p-6">
            <h4 class="font-extrabold text-sm t-text mb-4">🏷️ 자주 등장한 태그 (클릭하여 필터)</h4>
            <div class="flex flex-wrap gap-2">
              ${topTags.length === 0 ? '<p class="text-xs t-text-muted">등록된 태그가 없습니다.</p>' : topTags.map(([tg, cnt]) => `
                <button type="button" onclick="window.filterByTag('${escapeHtml(tg)}')"
                  class="px-3 py-1.5 rounded-xl t-accent-soft text-xs font-bold hover:opacity-80 transition">
                  #${escapeHtml(tg)} <span class="opacity-70 ml-1">${cnt}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    document.getElementById('btn-export-pdf')?.addEventListener('click', () => {
      const theme = document.getElementById('studio-pb-theme')?.value || 'IVORY';
      window.runStudioExport('PDF', { theme });
    });
    document.getElementById('btn-export-html')?.addEventListener('click', () => {
      const theme = document.getElementById('studio-pb-theme')?.value || 'IVORY';
      window.runStudioExport('HTML', { theme });
    });
    document.getElementById('btn-export-md')?.addEventListener('click', () => window.runStudioExport('MD_DOWNLOAD'));
    document.getElementById('btn-copy-md')?.addEventListener('click', () => window.runStudioExport('MD_COPY'));
    document.getElementById('btn-export-movie')?.addEventListener('click', () => window.runStudioExport('MOVIE'));
  }
}
