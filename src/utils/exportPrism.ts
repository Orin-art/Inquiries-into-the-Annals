import type { PrismResult } from '../types';

export function buildZhihuMarkdownDraft(prism: PrismResult): string {
  const lines: string[] = [];

  lines.push(`# 如果把「${prism.modernQuestion}」放进两千年的时间轴里看`);
  lines.push('');
  lines.push(`> **跨时代母题**：${prism.coreTheme}`);
  lines.push('');
  lines.push(prism.curatorialEssay);
  lines.push('');

  if (prism.contemporaryPerspectives && prism.contemporaryPerspectives.length > 0) {
    lines.push('## 一、当下我们为什么争执不下？');
    lines.push('');
    for (const p of prism.contemporaryPerspectives) {
      lines.push(`- **${p.stance}**（${p.persona}）：${p.summary}`);
    }
    lines.push('');
  }

  lines.push('## 二、同一个困惑，在四个时代会怎么被提问？');
  lines.push('');

  prism.refractions.forEach((item, idx) => {
    lines.push(`### ${idx + 1}. ${item.yearLabel} · ${item.eraName}`);
    lines.push('');
    lines.push(`> **${item.askerName}**（${item.askerIdentity}）提问：`);
    lines.push(`> **「${item.reframedQuestion}」**`);
    lines.push('');
    lines.push(
      `**同时代高赞视角｜${item.topAnswerAuthor}（${item.topAnswerIdentity}）**：${item.topAnswerExcerpt}`
    );
    lines.push('');
    lines.push(`*时代变量注脚：${item.eraShiftNote}*`);
    lines.push('');
  });

  if (prism.zhihuReadingQueries && prism.zhihuReadingQueries.length > 0) {
    lines.push('## 三、延伸阅读方向');
    lines.push('');
    for (const q of prism.zhihuReadingQueries) {
      lines.push(`- **${q.angle}**：${q.label}（站内可搜：\`${q.query}\`）`);
    }
    lines.push('');
  }

  lines.push('---');
  lines.push('*整理自「问纪 · 跨时代问答志」时空折光镜*');

  return lines.join('\n');
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const paragraphs = text.split(/\n+/);
  const allLines: string[] = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;
    let currentLine = '';
    for (const char of Array.from(trimmed)) {
      const testLine = currentLine + char;
      if (ctx.measureText(testLine).width > maxWidth && currentLine.length > 0) {
        allLines.push(currentLine);
        currentLine = char;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) {
      allLines.push(currentLine);
    }
  }

  return allLines;
}

export async function renderPrismPosterDataUrl(prism: PrismResult): Promise<string> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed with fallback system fonts if font readiness check fails
    }
  }

  const width = 1080;
  const paddingX = 72;
  const contentWidth = width - paddingX * 2;
  const serifFont = '"Noto Serif SC", "Songti SC", Georgia, serif';
  const sansFont = '"Noto Sans SC", -apple-system, BlinkMacSystemFont, sans-serif';
  const monoFont = '"JetBrains Mono", ui-monospace, monospace';

  // Measure pass using a scratch canvas
  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) {
    throw new Error('浏览器不支持 Canvas 绘图，无法生成分享长图。');
  }

  // Helper to pre-compute text layout blocks
  mctx.font = `700 40px ${serifFont}`;
  const titleLines = wrapText(mctx, `「${prism.modernQuestion}」`, contentWidth);

  mctx.font = `600 22px ${sansFont}`;
  const themeLines = wrapText(mctx, `跨时代母题：${prism.coreTheme}`, contentWidth);

  mctx.font = `400 22px ${sansFont}`;
  const essayLines = wrapText(mctx, prism.curatorialEssay, contentWidth);

  const perspectives = prism.contemporaryPerspectives ?? [];
  const perspectiveBlocks = perspectives.map((p) => {
    mctx.font = `400 19px ${sansFont}`;
    const summaryLines = wrapText(mctx, p.summary, contentWidth - 48);
    return { p, summaryLines, height: 58 + summaryLines.length * 31 + 24 };
  });

  const refractionBlocks = prism.refractions.map((r) => {
    mctx.font = `700 26px ${serifFont}`;
    const qLines = wrapText(mctx, r.reframedQuestion, contentWidth - 56);

    mctx.font = `400 19px ${sansFont}`;
    const aLines = wrapText(mctx, r.topAnswerExcerpt, contentWidth - 88);

    mctx.font = `400 17px ${sansFont}`;
    const nLines = wrapText(mctx, `时代变量：${r.eraShiftNote}`, contentWidth - 56);

    const cardHeight =
      28 + // top pad
      26 + // era header
      16 + // divider gap
      qLines.length * 38 +
      20 + // gap before answer box
      (22 + 24 + aLines.length * 31 + 20) + // answer box
      18 + // gap before shift note
      nLines.length * 26 +
      28; // bottom pad

    return { r, qLines, aLines, nLines, cardHeight };
  });

  // Calculate total canvas height
  let totalHeight = 68; // top margin
  totalHeight += 34 + 26; // masthead + hairline
  totalHeight += titleLines.length * 54 + 20;
  totalHeight += themeLines.length * 34 + 14;
  totalHeight += essayLines.length * 36 + 40;

  if (perspectiveBlocks.length > 0) {
    totalHeight += 40; // section title
    for (const pb of perspectiveBlocks) {
      totalHeight += pb.height + 16;
    }
    totalHeight += 24;
  }

  totalHeight += 42; // 4-era section header
  for (const rb of refractionBlocks) {
    totalHeight += rb.cardHeight + 24;
  }

  totalHeight += 88; // editorial footer

  // Render pass at 2x DPI for sharp Retina text
  const scale = 2;
  const canvas = document.createElement('canvas');
  canvas.width = width * scale;
  canvas.height = totalHeight * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('无法初始化图像渲染上下文。');
  }

  ctx.scale(scale, scale);

  // Archival paper background
  ctx.fillStyle = '#FBF9F5';
  ctx.fillRect(0, 0, width, totalHeight);

  // Subtle outer frame border
  ctx.strokeStyle = '#E4DDD2';
  ctx.lineWidth = 1;
  ctx.strokeRect(24, 24, width - 48, totalHeight - 48);

  let y = 68;

  // Masthead
  ctx.fillStyle = '#1C1917';
  ctx.font = `700 24px ${serifFont}`;
  ctx.fillText('问纪', paddingX, y);

  ctx.fillStyle = '#78350F';
  ctx.font = `500 15px ${monoFont}`;
  ctx.fillText('跨时代问答志 · 时空折光镜', paddingX + 64, y - 2);

  ctx.fillStyle = '#8A8178';
  ctx.font = `400 15px ${sansFont}`;
  const dateText = prism.createdAt || new Date().toLocaleDateString('zh-CN');
  const dateW = ctx.measureText(dateText).width;
  ctx.fillText(dateText, width - paddingX - dateW, y - 2);

  y += 22;
  ctx.strokeStyle = '#1C1917';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(paddingX, y);
  ctx.lineTo(width - paddingX, y);
  ctx.stroke();

  y += 52;

  // Main Modern Question Headline
  ctx.fillStyle = '#1C1917';
  ctx.font = `700 40px ${serifFont}`;
  for (const line of titleLines) {
    ctx.fillText(line, paddingX, y);
    y += 54;
  }

  y += 8;

  // Core Theme
  ctx.fillStyle = '#1E3A8A';
  ctx.font = `600 22px ${sansFont}`;
  for (const line of themeLines) {
    ctx.fillText(line, paddingX, y);
    y += 34;
  }

  y += 10;

  // Curatorial Essay
  ctx.fillStyle = '#44403C';
  ctx.font = `400 22px ${sansFont}`;
  for (const line of essayLines) {
    ctx.fillText(line, paddingX, y);
    y += 36;
  }

  y += 22;
  ctx.strokeStyle = '#E4DDD2';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(paddingX, y);
  ctx.lineTo(width - paddingX, y);
  ctx.stroke();
  y += 38;

  // Contemporary Zhihu Perspectives
  if (perspectiveBlocks.length > 0) {
    ctx.fillStyle = '#78350F';
    ctx.font = `600 18px ${sansFont}`;
    ctx.fillText('01. 当代知乎社区的典型观点对照（2026）', paddingX, y);
    y += 24;

    for (const pb of perspectiveBlocks) {
      ctx.fillStyle = '#F3EFE8';
      ctx.fillRect(paddingX, y, contentWidth, pb.height);
      ctx.strokeStyle = '#DFD7C8';
      ctx.strokeRect(paddingX, y, contentWidth, pb.height);

      let py = y + 32;
      ctx.fillStyle = '#1E3A8A';
      ctx.font = `600 18px ${sansFont}`;
      ctx.fillText(pb.p.stance, paddingX + 24, py);

      const stanceW = ctx.measureText(pb.p.stance).width;
      ctx.fillStyle = '#6B655D';
      ctx.font = `400 16px ${sansFont}`;
      ctx.fillText(` · ${pb.p.persona}`, paddingX + 24 + stanceW, py);

      py += 30;
      ctx.fillStyle = '#292524';
      ctx.font = `400 19px ${sansFont}`;
      for (const line of pb.summaryLines) {
        ctx.fillText(line, paddingX + 24, py);
        py += 31;
      }

      y += pb.height + 16;
    }

    y += 22;
  }

  // Four-Era Refractions
  ctx.fillStyle = '#78350F';
  ctx.font = `600 18px ${sansFont}`;
  ctx.fillText(
    perspectiveBlocks.length > 0
      ? '02. 四个历史与未来时代的原生提问折射'
      : '四个历史与未来时代的原生提问折射',
    paddingX,
    y
  );
  y += 26;

  for (const rb of refractionBlocks) {
    // Card container
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(paddingX, y, contentWidth, rb.cardHeight);
    ctx.strokeStyle = '#E4DDD2';
    ctx.lineWidth = 1;
    ctx.strokeRect(paddingX, y, contentWidth, rb.cardHeight);

    let cy = y + 34;

    // Era label + Asker identity
    ctx.fillStyle = '#78350F';
    ctx.font = `500 16px ${monoFont}`;
    const yearStr = rb.r.yearLabel;
    ctx.fillText(yearStr, paddingX + 28, cy);
    const yearW = ctx.measureText(yearStr).width;

    ctx.fillStyle = '#1C1917';
    ctx.font = `600 18px ${serifFont}`;
    ctx.fillText(` · ${rb.r.eraName}`, paddingX + 28 + yearW, cy);

    const askerStr = `${rb.r.askerName} · ${rb.r.askerIdentity}`;
    ctx.fillStyle = '#6B655D';
    ctx.font = `400 15px ${sansFont}`;
    const askerW = ctx.measureText(askerStr).width;
    ctx.fillText(askerStr, width - paddingX - 28 - askerW, cy);

    cy += 16;
    ctx.strokeStyle = '#EDE8DF';
    ctx.beginPath();
    ctx.moveTo(paddingX + 28, cy);
    ctx.lineTo(width - paddingX - 28, cy);
    ctx.stroke();

    cy += 36;

    // Reframed Question
    ctx.fillStyle = '#1C1917';
    ctx.font = `700 26px ${serifFont}`;
    for (const line of rb.qLines) {
      ctx.fillText(line, paddingX + 28, cy);
      cy += 38;
    }

    cy += 6;

    // Top Answer Excerpt Box
    const ansBoxHeight = 22 + 24 + rb.aLines.length * 31 + 14;
    ctx.fillStyle = '#FBF9F5';
    ctx.fillRect(paddingX + 28, cy, contentWidth - 56, ansBoxHeight);
    ctx.strokeStyle = '#EAE4D9';
    ctx.strokeRect(paddingX + 28, cy, contentWidth - 56, ansBoxHeight);

    let ay = cy + 28;
    ctx.fillStyle = '#57534E';
    ctx.font = `500 15px ${sansFont}`;
    ctx.fillText(
      `${rb.r.topAnswerAuthor} / ${rb.r.topAnswerIdentity}`,
      paddingX + 44,
      ay
    );

    ay += 28;
    ctx.fillStyle = '#292524';
    ctx.font = `400 19px ${sansFont}`;
    for (const line of rb.aLines) {
      ctx.fillText(line, paddingX + 44, ay);
      ay += 31;
    }

    cy += ansBoxHeight + 26;

    // Era Shift Note
    ctx.fillStyle = '#6B655D';
    ctx.font = `400 17px ${sansFont}`;
    for (const line of rb.nLines) {
      ctx.fillText(line, paddingX + 28, cy);
      cy += 26;
    }

    y += rb.cardHeight + 24;
  }

  // Footer
  y += 14;
  ctx.strokeStyle = '#E4DDD2';
  ctx.beginPath();
  ctx.moveTo(paddingX, y);
  ctx.lineTo(width - paddingX, y);
  ctx.stroke();

  y += 32;
  ctx.fillStyle = '#6B655D';
  ctx.font = `400 15px ${serifFont}`;
  ctx.fillText('问纪 · 跨时代问答志 — 不同时代的人，如何向世界发问', paddingX, y);

  const tag = 'AI 跨时代思想实验';
  ctx.font = `400 14px ${sansFont}`;
  const tagW = ctx.measureText(tag).width;
  ctx.fillText(tag, width - paddingX - tagW, y);

  return canvas.toDataURL('image/png');
}

export function triggerFileDownload(href: string, filename: string) {
  const link = document.createElement('a');
  link.href = href;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
