/**
 * 찰나(CHALNA) 감성 스튜디오 내보내기 모듈
 * 1. 감성 포켓북 / 매거진 (HTML 웹북 & PDF 인쇄)
 * 2. 마크다운(Markdown) 리캡 내보내기
 * 3. 하이라이트 영상(WebM Movie) 렌더링 (Canvas + Web Audio BGM + MediaRecorder)
 */

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDateFull(ts) {
  const d = new Date(ts);
  const days = ['일', '월', '화', '수', '목', '금', '토'];
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')} (${days[d.getDay()]}) ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

/**
 * 1. 마크다운 리캡 생성
 */
export function generateMarkdownRecap(records, parseTagsFn, parseLocFn) {
  const sorted = [...records].sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
  const lines = [
    `# ✨ 나의 찰나(CHALNA) 아카이브 리캡`,
    ``,
    `- 생성일시: ${formatDateFull(Date.now())}`,
    `- 총 기록 수: **${sorted.length}개**`,
    ``,
    `---`,
    ``
  ];

  let lastDate = '';
  for (const r of sorted) {
    const d = new Date(r.timestamp);
    const dateKey = `${d.getFullYear()}년 ${d.getMonth() + 1}월 ${d.getDate()}일`;
    if (dateKey !== lastDate) {
      lines.push(`## 📅 ${dateKey}`, ``);
      lastDate = dateKey;
    }

    const parsed = parseLocFn(r.content, r.location);
    const tags = parseTagsFn(r);
    const timeStr = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    const metaParts = [
      `**[${r.type || 'TEXT'}]**`,
      timeStr,
      r.weather || '',
      parsed.location ? `📍 ${parsed.location}` : ''
    ].filter(Boolean);

    lines.push(`### ${metaParts.join(' · ')}`);
    if (parsed.content) {
      lines.push(``, parsed.content);
    }
    if (tags.length > 0) {
      lines.push(``, tags.map((tg) => `\`#${tg}\``).join(' '));
    }
    try {
      const comments = JSON.parse(r.comments || '[]');
      if (Array.isArray(comments) && comments.length > 0) {
        lines.push(``, `> 💬 댓글:`);
        comments.forEach((c) => lines.push(`> - ${c.text}`));
      }
    } catch (_) {}
    lines.push(``, `---`, ``);
  }

  return lines.join('\n');
}

export function downloadMarkdownRecap(records, parseTagsFn, parseLocFn) {
  const md = generateMarkdownRecap(records, parseTagsFn, parseLocFn);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const stamp = new Date().toISOString().slice(0, 10);
  downloadBlob(blob, `CHALNA_Recap_${stamp}.md`);
  return md;
}

/**
 * 2. 감성 포켓북 HTML 웹북 / PDF 매거진 생성
 */
const POCKETBOOK_THEMES = {
  IVORY: { name: '클래식 아이보리', bg: '#fdfbf7', card: '#ffffff', text: '#2e241b', muted: '#7c6b5a', accent: '#b46a3c', border: '#e5dac6' },
  CINEMA: { name: '다크 시네마', bg: '#0b0f19', card: '#141b2d', text: '#f8fafc', muted: '#94a3b8', accent: '#8b5cf6', border: '#243047' },
  SAGE: { name: '세이지 저널', bg: '#f4f7f4', card: '#ffffff', text: '#1e3a2b', muted: '#5f8571', accent: '#2e7d32', border: '#d4e2d5' },
  SAKURA: { name: '사쿠라 노트', bg: '#fff7f9', card: '#ffffff', text: '#4a1a2d', muted: '#b55d7f', accent: '#e84375', border: '#f9cfdc' }
};

async function blobUrlToDataUrl(url) {
  if (!url) return '';
  if (url.startsWith('data:')) return url;
  try {
    const res = await fetch(url);
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result || '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(blob);
    });
  } catch (_) {
    return url;
  }
}

export async function exportPocketbook(records, mediaResolver, parseTagsFn, parseLocFn, options = {}) {
  const theme = POCKETBOOK_THEMES[options.theme || 'IVORY'] || POCKETBOOK_THEMES.IVORY;
  const title = options.title || '나의 찰나 포켓북';
  const mode = options.mode || 'PRINT_PDF'; // 'PRINT_PDF' | 'HTML_FILE'
  const sorted = [...records].sort((a, b) => (a.timestamp || 0) - (b.timestamp || 0)).slice(-40);

  let cardsHtml = '';
  for (const r of sorted) {
    const parsed = parseLocFn(r.content, r.location);
    const tags = parseTagsFn(r);
    let imgData = '';
    if (r.demoImg) {
      imgData = mode === 'HTML_FILE' ? await blobUrlToDataUrl(r.demoImg) : r.demoImg;
    } else if (Array.isArray(r.mediaFiles) && r.mediaFiles.length > 0 && r.type === 'PHOTO' && mediaResolver) {
      const url = await mediaResolver(r.mediaFiles[0]);
      if (url) imgData = await blobUrlToDataUrl(url);
    }

    cardsHtml += `
      <article class="page-card">
        <div class="meta">
          <span>${formatDateFull(r.timestamp)}</span>
          <span>${[r.weather, parsed.location ? '📍 ' + escapeHtml(parsed.location) : ''].filter(Boolean).join(' · ')}</span>
        </div>
        ${imgData ? `<img class="photo" src="${imgData}" alt="" />` : ''}
        ${parsed.content ? `<p class="content">${escapeHtml(parsed.content).replace(/\n/g, '<br/>')}</p>` : ''}
        ${tags.length ? `<div class="tags">${tags.map((tg) => `<span>#${escapeHtml(tg)}</span>`).join('')}</div>` : ''}
      </article>
    `;
  }

  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(title)} - CHALNA Pocketbook</title>
<style>
  @page { size: A4; margin: 16mm; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 32px 20px; background: ${theme.bg}; color: ${theme.text}; font-family: 'Pretendard', 'Malgun Gothic', sans-serif; }
  .book { max-width: 760px; margin: 0 auto; }
  .cover { text-align: center; padding: 64px 28px; border: 1.5px solid ${theme.border}; border-radius: 28px; background: ${theme.card}; margin-bottom: 36px; page-break-after: always; }
  .cover-badge { display: inline-block; padding: 6px 14px; border-radius: 999px; background: ${theme.accent}22; color: ${theme.accent}; font-size: 12px; font-weight: 800; letter-spacing: 1px; }
  .cover h1 { font-size: 32px; margin: 18px 0 8px; }
  .cover p { color: ${theme.muted}; font-size: 14px; }
  .page-card { background: ${theme.card}; border: 1px solid ${theme.border}; border-radius: 22px; padding: 24px; margin-bottom: 22px; break-inside: avoid; }
  .meta { display: flex; justify-content: space-between; font-size: 12px; color: ${theme.muted}; margin-bottom: 14px; gap: 10px; flex-wrap: wrap; }
  .photo { width: 100%; max-height: 420px; object-fit: cover; border-radius: 16px; margin-bottom: 14px; }
  .content { font-size: 15px; line-height: 1.75; margin: 0 0 12px; }
  .tags { display: flex; flex-wrap: wrap; gap: 6px; }
  .tags span { font-size: 11px; padding: 3px 9px; border-radius: 8px; background: ${theme.accent}18; color: ${theme.accent}; font-weight: 600; }
  @media print { body { padding: 0; } }
</style>
</head>
<body>
  <div class="book">
    <section class="cover">
      <div class="cover-badge">CHALNA STUDIO POCKETBOOK</div>
      <h1>${escapeHtml(title)}</h1>
      <p>${sorted.length}개의 소중한 찰나 · ${new Date().toLocaleDateString('ko-KR')}</p>
    </section>
    ${cardsHtml}
  </div>
  ${mode === 'PRINT_PDF' ? '<script>window.onload = () => setTimeout(() => window.print(), 400);</script>' : ''}
</body>
</html>`;

  if (mode === 'HTML_FILE') {
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    downloadBlob(blob, `CHALNA_Pocketbook_${new Date().toISOString().slice(0, 10)}.html`);
  } else {
    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    } else {
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      downloadBlob(blob, `CHALNA_Pocketbook_${new Date().toISOString().slice(0, 10)}.html`);
    }
  }
}

/**
 * 3. 하이라이트 슬라이드쇼 영상 (WebM) 제작
 * - Canvas 1280x720 30fps + Ken Burns 줌 애니메이션 + 감성 자막 + Web Audio 합성 피아노 패드 BGM
 */
export async function exportHighlightMovie(records, mediaResolver, parseLocFn, onProgress) {
  const photoRecords = records
    .filter((r) => r.demoImg || (r.type === 'PHOTO' && Array.isArray(r.mediaFiles) && r.mediaFiles.length > 0))
    .slice(0, 12);

  if (photoRecords.length === 0) {
    throw new Error('영상으로 만들 사진 찰나가 최소 1개 이상 필요합니다.');
  }

  // 이미지 사전 로드
  const slides = [];
  for (let i = 0; i < photoRecords.length; i++) {
    const r = photoRecords[i];
    if (onProgress) onProgress(`사진 불러오는 중 (${i + 1}/${photoRecords.length})...`);
    const url = r.demoImg || (mediaResolver ? await mediaResolver(r.mediaFiles[0]) : null);
    if (!url) continue;
    try {
      const img = await new Promise((resolve, reject) => {
        const el = new Image();
        el.crossOrigin = 'anonymous';
        el.onload = () => resolve(el);
        el.onerror = reject;
        el.src = url;
      });
      const parsed = parseLocFn(r.content, r.location);
      slides.push({
        img,
        date: formatDateFull(r.timestamp),
        caption: (parsed.content || parsed.location || '소중한 찰나').slice(0, 60)
      });
    } catch (_) {}
  }

  if (slides.length === 0) {
    throw new Error('이미지를 불러올 수 없어 영상을 생성하지 못했습니다.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');

  // Web Audio 잔잔한 앰비언트 코드 BGM 생성
  const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  const dest = audioCtx.createMediaStreamDestination();
  const masterGain = audioCtx.createGain();
  masterGain.gain.value = 0.12;
  masterGain.connect(dest);

  const chordFreqs = [261.63, 329.63, 392.0, 493.88]; // Cmaj7
  const oscs = chordFreqs.map((freq) => {
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    osc.connect(masterGain);
    osc.start();
    return osc;
  });

  const videoStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...videoStream.getVideoTracks(),
    ...dest.stream.getAudioTracks()
  ]);

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : 'video/webm';
  const recorder = new MediaRecorder(combinedStream, { mimeType, videoBitsPerSecond: 3500000 });
  const chunks = [];
  recorder.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };

  const donePromise = new Promise((resolve) => {
    recorder.onstop = () => {
      oscs.forEach((o) => { try { o.stop(); } catch (_) {} });
      audioCtx.close().catch(() => {});
      resolve(new Blob(chunks, { type: 'video/webm' }));
    };
  });

  recorder.start();

  const slideDurationMs = 2600;
  const frameIntervalMs = 1000 / 30;

  for (let s = 0; s < slides.length; s++) {
    const slide = slides[s];
    if (onProgress) onProgress(`영상 렌더링 중 (${s + 1}/${slides.length})...`);
    const totalFrames = Math.floor(slideDurationMs / frameIntervalMs);

    for (let f = 0; f < totalFrames; f++) {
      const progress = f / totalFrames;
      const scale = 1.0 + progress * 0.08;

      ctx.fillStyle = '#090d16';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // 사진 중앙 비율 맞춤 + Ken Burns 줌
      const imgRatio = slide.img.width / slide.img.height;
      const canvasRatio = canvas.width / canvas.height;
      let drawW = canvas.width * scale;
      let drawH = canvas.height * scale;
      if (imgRatio > canvasRatio) {
        drawW = drawH * imgRatio;
      } else {
        drawH = drawW / imgRatio;
      }
      const dx = (canvas.width - drawW) / 2;
      const dy = (canvas.height - drawH) / 2;

      ctx.save();
      ctx.globalAlpha = progress < 0.12 ? progress / 0.12 : progress > 0.88 ? (1 - progress) / 0.12 : 1;
      ctx.drawImage(slide.img, dx, dy, drawW, drawH);
      ctx.restore();

      // 하단 그라데이션 & 자막
      const grad = ctx.createLinearGradient(0, canvas.height - 200, 0, canvas.height);
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.82)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, canvas.height - 200, canvas.width, 200);

      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.font = '600 22px Pretendard, sans-serif';
      ctx.fillText(`CHALNA  •  ${slide.date}`, 56, canvas.height - 86);

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 32px Pretendard, sans-serif';
      ctx.fillText(slide.caption, 56, canvas.height - 42);

      await new Promise((r) => setTimeout(r, frameIntervalMs));
    }
  }

  recorder.stop();
  const videoBlob = await donePromise;
  downloadBlob(videoBlob, `CHALNA_Highlight_${new Date().toISOString().slice(0, 10)}.webm`);
  return videoBlob;
}
