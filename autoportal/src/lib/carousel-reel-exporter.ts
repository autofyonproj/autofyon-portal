import { ArrayBufferTarget, Muxer } from 'mp4-muxer';
import type { Slide } from '@/lib/minisite';
import type { SiteLocale } from '@/lib/site-locale';
import { normalizePortalWatermark, resolvePortalBrand } from '@/lib/portal-brand';

export type ReelPresetId = 'reels_9_16' | 'ig_feed_4_5' | 'square_1_1' | 'wide_16_9';
export type ReelFitMode = 'studio' | 'cover';

export interface ReelPreset {
  id: ReelPresetId;
  width: number;
  height: number;
  ratioLabel: string;
  labelAr: string;
  labelEn: string;
  platformsAr: string;
  platformsEn: string;
  bitrate: number;
}

export const REEL_PRESETS: Record<ReelPresetId, ReelPreset> = {
  reels_9_16: {
    id: 'reels_9_16',
    width: 1080,
    height: 1920,
    ratioLabel: '9:16',
    labelAr: 'ريلز وتيك توك وشورتس (9:16)',
    labelEn: 'Reels / TikTok / Shorts (9:16)',
    platformsAr: 'Instagram Reels · TikTok · YouTube Shorts · FB Reels',
    platformsEn: 'Instagram Reels · TikTok · YouTube Shorts · FB Reels',
    bitrate: 6_500_000,
  },
  ig_feed_4_5: {
    id: 'ig_feed_4_5',
    width: 1080,
    height: 1350,
    ratioLabel: '4:5',
    labelAr: 'منشور إنستجرام عمودي (4:5)',
    labelEn: 'Instagram Portrait Feed (4:5)',
    platformsAr: 'Instagram Feed · Facebook Feed',
    platformsEn: 'Instagram Feed · Facebook Feed',
    bitrate: 5_500_000,
  },
  square_1_1: {
    id: 'square_1_1',
    width: 1080,
    height: 1080,
    ratioLabel: '1:1',
    labelAr: 'مربع سوشيال ميديا (1:1)',
    labelEn: 'Square Social Card (1:1)',
    platformsAr: 'Instagram · LinkedIn · Facebook',
    platformsEn: 'Instagram · LinkedIn · Facebook',
    bitrate: 5_000_000,
  },
  wide_16_9: {
    id: 'wide_16_9',
    width: 1920,
    height: 1080,
    ratioLabel: '16:9',
    labelAr: 'عرض سينمائي عريض (16:9)',
    labelEn: 'Widescreen Promo (16:9)',
    platformsAr: 'YouTube · X (Twitter) · Hero Screen',
    platformsEn: 'YouTube · X (Twitter) · Hero Screen',
    bitrate: 6_500_000,
  },
};

export interface ReelExportOptions {
  preset: ReelPresetId;
  fitMode: ReelFitMode;
  locale: SiteLocale;
  secondsPerSlide: number;
  brand?: string;
  watermark?: string;
  logoUrl?: string | null;
  ctaHandle?: string;
  showProgressBar?: boolean;
  onProgress?: (progress: {
    phase: 'loading' | 'encoding' | 'finalizing';
    percent: number;
    currentFrame: number;
    totalFrames: number;
  }) => void;
  signal?: AbortSignal;
}

export interface ReelExportResult {
  blob: Blob;
  filename: string;
  mimeType: string;
  extension: 'mp4' | 'webm';
  width: number;
  height: number;
  durationSeconds: number;
  encoderKind: 'webcodecs-h264' | 'mediarecorder-fallback';
}

interface LoadedSlideMedia {
  slide: Slide;
  image: HTMLImageElement | null;
}

function resolveSlideImageUrl(slide: Slide): string | null {
  if (slide.displayMode === 'text_only' || slide.mediaType === 'branded') return null;
  if (slide.mediaType === 'youtube' && slide.videoId) {
    return `https://i.ytimg.com/vi/${slide.videoId}/hqdefault.jpg`;
  }
  if (!slide.url) return null;
  if (slide.mediaType === 'video' || slide.mediaType === 'embed') {
    // Video/embed sources without poster cannot reliably cross-origin blit frames cleanly
    return null;
  }
  return slide.url;
}

function loadImageElement(src: string, useCors: boolean): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (useCors) img.crossOrigin = 'anonymous';
    img.decoding = 'async';
    const timer = window.setTimeout(() => resolve(null), 12000);
    img.onload = () => {
      window.clearTimeout(timer);
      if (img.naturalWidth > 0 && img.naturalHeight > 0) resolve(img);
      else resolve(null);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = src;
  });
}

async function loadCorsSafeImage(rawUrl: string | null): Promise<HTMLImageElement | null> {
  if (!rawUrl || typeof window === 'undefined') return null;
  const isRelative = rawUrl.startsWith('/') && !rawUrl.startsWith('//');
  const isData = rawUrl.startsWith('data:');
  if (isRelative || isData) {
    return loadImageElement(rawUrl, false);
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl, window.location.origin);
  } catch {
    return null;
  }

  if (parsed.origin === window.location.origin) {
    return loadImageElement(parsed.toString(), false);
  }

  // First try direct CORS load (works cleanly for i.ytimg.com, Wikimedia, R2, etc.)
  const direct = await loadImageElement(parsed.toString(), true);
  if (direct) return direct;

  // Fallback through SSRF-guarded same-origin image proxy for non-ACAO OEM CDNs
  if (parsed.protocol === 'https:') {
    const proxyUrl = `/api/media/proxy?url=${encodeURIComponent(parsed.toString())}`;
    return loadImageElement(proxyUrl, false);
  }
  return null;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        // Hard-break oversized word cleanly
        let slice = word;
        while (ctx.measureText(`${slice}…`).width > maxWidth && slice.length > 1) {
          slice = slice.slice(0, -1);
        }
        lines.push(`${slice}…`);
        current = '';
      }
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  } else if (current && lines.length === maxLines) {
    let last = lines[lines.length - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 1) {
      last = last.slice(0, -1);
    }
    lines[lines.length - 1] = `${last}…`;
  }
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  zoom = 1,
  panX = 0,
  panY = 0,
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const boxRatio = dw / dh;
  let drawW = dw;
  let drawH = dh;
  if (imgRatio > boxRatio) {
    drawH = dh * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = dw * zoom;
    drawH = drawW / imgRatio;
  }
  const cx = dx + dw / 2 + panX;
  const cy = dy + dh / 2 + panY;
  ctx.drawImage(img, cx - drawW / 2, cy - drawH / 2, drawW, drawH);
}

function renderSlideLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  media: LoadedSlideMedia,
  slideProgress: number, // 0..1
  slideIndex: number,
  totalSlides: number,
  options: ReelExportOptions,
  logoImg: HTMLImageElement | null,
) {
  const { slide, image } = media;
  const isAr = options.locale === 'ar';
  const isVertical = height > width * 1.1;
  const padX = Math.round(width * 0.075);
  const topSafe = isVertical ? Math.round(height * 0.11) : Math.round(height * 0.07);
  const bottomSafe = isVertical ? Math.round(height * 0.13) : Math.round(height * 0.075);

  // Subtle Ken Burns zoom & alternating drift
  const dir = slideIndex % 2 === 0 ? 1 : -1;
  const easeProgress = 1 - Math.pow(1 - Math.min(1, Math.max(0, slideProgress)), 2);
  const zoom = 1 + 0.08 * slideProgress;
  const panX = dir * width * 0.018 * (slideProgress - 0.5);
  const panY = (slideIndex % 3 === 0 ? -1 : 1) * height * 0.012 * (slideProgress - 0.5);

  // 1. Base luxury ground
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#090c11');
  bg.addColorStop(0.55, '#07090c');
  bg.addColorStop(1, '#110f0b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Decorative subtle gold radial aura
  const aura = ctx.createRadialGradient(width * 0.5, height * 0.34, width * 0.05, width * 0.5, height * 0.34, width * 0.72);
  aura.addColorStop(0, 'rgba(196, 162, 101, 0.18)');
  aura.addColorStop(1, 'rgba(7, 9, 12, 0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, width, height);

  // 2. Media backdrop & studio showcase
  if (image) {
    const imgRatio = image.naturalWidth / image.naturalHeight;
    const canvasRatio = width / height;
    const needsStudioCard = options.fitMode === 'studio' && Math.abs(imgRatio - canvasRatio) > 0.28;

    if (needsStudioCard) {
      // Soft blurred ambient backdrop behind the showcase frame
      ctx.save();
      ctx.filter = 'blur(34px) brightness(0.45) saturate(1.15)';
      drawCoverImage(ctx, image, -30, -30, width + 60, height + 60, 1.06, -panX * 0.5, 0);
      ctx.restore();

      // Framed crisp vehicle showcase in upper-middle focal area
      const stageX = Math.round(padX * 0.65);
      const stageW = width - stageX * 2;
      const maxStageH = isVertical ? Math.round(height * 0.43) : Math.round(height * 0.54);
      const naturalStageH = Math.round(stageW / Math.max(0.5, Math.min(2.3, imgRatio)));
      const stageH = Math.min(maxStageH, Math.max(Math.round(height * 0.28), naturalStageH));
      const stageY = topSafe + Math.round(height * 0.085);

      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
      ctx.shadowBlur = 42;
      ctx.shadowOffsetY = 20;
      drawRoundedRect(ctx, stageX, stageY, stageW, stageH, 34);
      ctx.fillStyle = '#0d1117';
      ctx.fill();
      ctx.restore();

      ctx.save();
      drawRoundedRect(ctx, stageX, stageY, stageW, stageH, 34);
      ctx.clip();
      drawCoverImage(ctx, image, stageX, stageY, stageW, stageH, zoom, panX, panY);
      ctx.restore();

      // Crisp metallic gold outline around studio frame
      ctx.save();
      drawRoundedRect(ctx, stageX, stageY, stageW, stageH, 34);
      ctx.strokeStyle = 'rgba(223, 190, 126, 0.45)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.save();
      drawCoverImage(ctx, image, 0, 0, width, height, zoom, panX, panY);
      ctx.restore();
    }
  } else {
    // Editorial geometric pattern when text-only / branded slide has no image
    ctx.save();
    ctx.strokeStyle = 'rgba(196, 162, 101, 0.14)';
    ctx.lineWidth = 2;
    const step = Math.round(width * 0.11);
    for (let x = -height; x < width + height; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + height * 0.45, height);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 3. Cinematic top & bottom scrim overlays
  const scrimAlpha = typeof slide.overlayOpacity === 'number' ? slide.overlayOpacity : 0.72;
  const topGrad = ctx.createLinearGradient(0, 0, 0, height * 0.34);
  topGrad.addColorStop(0, `rgba(7, 9, 12, ${Math.min(0.92, scrimAlpha + 0.12)})`);
  topGrad.addColorStop(1, 'rgba(7, 9, 12, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, width, height * 0.34);

  const bottomStart = isVertical ? height * 0.44 : height * 0.36;
  const botGrad = ctx.createLinearGradient(0, bottomStart, 0, height);
  botGrad.addColorStop(0, 'rgba(7, 9, 12, 0)');
  botGrad.addColorStop(0.45, `rgba(7, 9, 12, ${Math.max(0.55, scrimAlpha * 0.88)})`);
  botGrad.addColorStop(1, 'rgba(7, 9, 12, 0.96)');
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, bottomStart, width, height - bottomStart);

  // 4. Reels / Stories top segmented progress track
  if (options.showProgressBar !== false && totalSlides > 0) {
    const barY = Math.round(height * (isVertical ? 0.045 : 0.035));
    const barGap = 10;
    const barTotalW = width - padX * 2;
    const segW = (barTotalW - barGap * (totalSlides - 1)) / totalSlides;
    const barH = Math.max(5, Math.round(height * 0.0042));

    for (let i = 0; i < totalSlides; i++) {
      const x = isAr
        ? width - padX - segW - i * (segW + barGap)
        : padX + i * (segW + barGap);
      drawRoundedRect(ctx, x, barY, segW, barH, barH / 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      ctx.fill();

      const fillRatio = i < slideIndex ? 1 : i === slideIndex ? Math.min(1, Math.max(0, slideProgress)) : 0;
      if (fillRatio > 0) {
        const fw = Math.max(barH, segW * fillRatio);
        const fx = isAr ? x + segW - fw : x;
        drawRoundedRect(ctx, fx, barY, fw, barH, barH / 2);
        ctx.fillStyle = '#dfbe7e';
        ctx.fill();
      }
    }
  }

  // 5. Brand / Portal Mark Header Badge inside Reels Top Safe Zone
  const activePortalBrand = resolvePortalBrand();
  const brandLabel = normalizePortalWatermark(
    options.brand || slide.watermark || options.watermark,
    activePortalBrand,
  );
  ctx.save();
  ctx.direction = isAr ? 'rtl' : 'ltr';
  const badgeH = Math.round(width * 0.056);
  const badgeFontPx = Math.round(width * 0.025);
  ctx.font = `700 ${badgeFontPx}px Cairo, Inter, "Segoe UI", sans-serif`;
  const textW = ctx.measureText(brandLabel).width;
  const logoPad = logoImg ? badgeH * 0.95 : 0;
  const pillW = Math.min(width - padX * 2, textW + badgeH * 0.9 + logoPad);
  const pillX = isAr ? width - padX - pillW : padX;
  const pillY = topSafe;

  drawRoundedRect(ctx, pillX, pillY, pillW, badgeH, badgeH / 2);
  ctx.fillStyle = 'rgba(11, 14, 20, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(223, 190, 126, 0.5)';
  ctx.lineWidth = 2;
  ctx.stroke();

  if (logoImg) {
    const logoSize = badgeH * 0.66;
    const lx = isAr ? pillX + pillW - badgeH * 0.82 : pillX + badgeH * 0.16;
    const ly = pillY + (badgeH - logoSize) / 2;
    ctx.drawImage(logoImg, lx, ly, logoSize, logoSize);
  }

  ctx.fillStyle = '#dfbe7e';
  ctx.textAlign = isAr ? 'right' : 'left';
  ctx.textBaseline = 'middle';
  const textX = isAr
    ? pillX + pillW - badgeH * 0.32 - logoPad
    : pillX + badgeH * 0.32 + logoPad;
  ctx.fillText(brandLabel, textX, pillY + badgeH / 2 + 1, pillW - badgeH * 0.6);
  ctx.restore();

  // 6. Editorial Headline, Eyebrow Badge & Caption inside Lower Safe Zone
  ctx.save();
  ctx.direction = isAr ? 'rtl' : 'ltr';
  ctx.textAlign = isAr ? 'right' : 'left';
  ctx.textBaseline = 'top';

  const anchorX = isAr ? width - padX : padX;
  const maxTextW = width - padX * 2;
  const ctaText = (
    slide.ctaText ||
    options.ctaHandle ||
    (isAr ? `اكتشف المزيد على ${activePortalBrand.domain}` : `Explore more at ${activePortalBrand.domain}`)
  ).trim();
  const ctaFontPx = Math.round(width * 0.028);
  const ctaH = Math.round(ctaFontPx * 2.15);

  const captionText = (slide.caption || slide.note || '').trim();
  const captionFontPx = Math.round(width * (isVertical ? 0.033 : 0.025));
  ctx.font = `500 ${captionFontPx}px Cairo, Inter, "Segoe UI", sans-serif`;
  const captionLines = captionText ? wrapTextLines(ctx, captionText, maxTextW, 3) : [];
  const captionLineH = Math.round(captionFontPx * 1.45);
  const captionBlockH = captionLines.length * captionLineH;

  const titleText = (slide.title || slide.eyebrow || brandLabel).trim();
  const titleFontPx = Math.round(width * (isVertical ? 0.058 : 0.042));
  ctx.font = `800 ${titleFontPx}px Cairo, Inter, "Segoe UI", sans-serif`;
  const titleLines = wrapTextLines(ctx, titleText, maxTextW, 3);
  const titleLineH = Math.round(titleFontPx * 1.28);
  const titleBlockH = titleLines.length * titleLineH;

  const eyebrowText = (slide.eyebrow || '').trim();
  const eyebrowFontPx = Math.round(width * 0.024);
  const eyebrowH = eyebrowText ? Math.round(eyebrowFontPx * 1.9) : 0;

  // Slide entrance micro-elevation in first 25%
  const slideOffset = Math.round((1 - Math.min(1, easeProgress * 3.5)) * 22);
  let cursorY = height - bottomSafe - ctaH - (captionBlockH ? captionBlockH + 22 : 0) - titleBlockH - (eyebrowH ? eyebrowH + 18 : 0) + slideOffset;

  // Eyebrow badge
  if (eyebrowText) {
    ctx.font = `800 ${eyebrowFontPx}px Cairo, Inter, "Segoe UI", sans-serif`;
    const ew = Math.min(maxTextW, ctx.measureText(eyebrowText).width + 36);
    const ex = isAr ? anchorX - ew : anchorX;
    drawRoundedRect(ctx, ex, cursorY, ew, eyebrowH, eyebrowH / 2);
    ctx.fillStyle = 'rgba(225, 29, 72, 0.24)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fecdd3';
    ctx.textBaseline = 'middle';
    ctx.fillText(eyebrowText, isAr ? ex + ew - 18 : ex + 18, cursorY + eyebrowH / 2 + 1, ew - 36);
    ctx.textBaseline = 'top';
    cursorY += eyebrowH + 18;
  }

  // Headline
  ctx.font = `800 ${titleFontPx}px Cairo, Inter, "Segoe UI", sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 4;
  for (const line of titleLines) {
    ctx.fillText(line, anchorX, cursorY, maxTextW);
    cursorY += titleLineH;
  }
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;

  // Caption
  if (captionLines.length) {
    cursorY += 12;
    ctx.font = `500 ${captionFontPx}px Cairo, Inter, "Segoe UI", sans-serif`;
    ctx.fillStyle = 'rgba(235, 238, 244, 0.88)';
    for (const line of captionLines) {
      ctx.fillText(line, anchorX, cursorY, maxTextW);
      cursorY += captionLineH;
    }
  }

  // Bottom CTA gold pill + exact direct page path pill for direct discovery
  const rawCtaLink = (slide.ctaLink || '').trim();
  let readableUrl = '';
  if (rawCtaLink) {
    if (/^https?:\/\//i.test(rawCtaLink)) {
      try {
        const u = new URL(rawCtaLink);
        readableUrl = `${u.hostname.replace(/^www\./, '')}${u.pathname === '/' ? '' : u.pathname}`;
      } catch {
        readableUrl = rawCtaLink;
      }
    } else if (rawCtaLink.startsWith('/')) {
      readableUrl = `${activePortalBrand.domain}${rawCtaLink}`;
    }
  } else {
    readableUrl = activePortalBrand.domain;
  }

  if (ctaText) {
    const ctaY = height - bottomSafe - ctaH + slideOffset;
    ctx.font = `800 ${ctaFontPx}px Cairo, Inter, "Segoe UI", sans-serif`;
    const cw = Math.min(maxTextW, ctx.measureText(ctaText).width + 52);
    const cx = isAr ? anchorX - cw : anchorX;

    const ctaGrad = ctx.createLinearGradient(cx, ctaY, cx + cw, ctaY + ctaH);
    ctaGrad.addColorStop(0, '#dfbe7e');
    ctaGrad.addColorStop(1, '#c4a265');
    drawRoundedRect(ctx, cx, ctaY, cw, ctaH, 16);
    ctx.fillStyle = ctaGrad;
    ctx.fill();

    ctx.fillStyle = '#120f08';
    ctx.textBaseline = 'middle';
    ctx.fillText(ctaText, isAr ? cx + cw - 26 : cx + 26, ctaY + ctaH / 2 + 1, cw - 52);

    // Direct website URL right under the CTA pill so viewers can search/visit immediately
    if (readableUrl) {
      const urlFontPx = Math.max(18, Math.round(width * 0.022));
      ctx.font = `700 ${urlFontPx}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillStyle = 'rgba(223, 190, 126, 0.92)';
      ctx.direction = 'ltr';
      ctx.textAlign = isAr ? 'right' : 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(
        `🔗 ${readableUrl.slice(0, 48)}`,
        anchorX,
        ctaY + ctaH + 12,
        maxTextW,
      );
    }
  }
  ctx.restore();
}

function drawComposedFrame(
  ctx: CanvasRenderingContext2D,
  scratchCanvas: HTMLCanvasElement,
  scratchCtx: CanvasRenderingContext2D | null,
  width: number,
  height: number,
  mediaList: LoadedSlideMedia[],
  frameIndex: number,
  fps: number,
  options: ReelExportOptions,
  logoImg: HTMLImageElement | null,
) {
  const framesPerSlide = Math.max(30, Math.round(options.secondsPerSlide * fps));
  const transitionFrames = Math.min(Math.round(0.45 * fps), Math.floor(framesPerSlide / 3));
  const slideIdx = Math.min(mediaList.length - 1, Math.floor(frameIndex / framesPerSlide));
  const localFrame = frameIndex - slideIdx * framesPerSlide;
  const slideProgress = localFrame / framesPerSlide;

  renderSlideLayer(
    ctx,
    width,
    height,
    mediaList[slideIdx],
    slideProgress,
    slideIdx,
    mediaList.length,
    options,
    logoImg,
  );

  // Smooth crossfade near the end of each slide (except the last slide)
  if (
    scratchCtx &&
    slideIdx < mediaList.length - 1 &&
    transitionFrames > 0 &&
    localFrame >= framesPerSlide - transitionFrames
  ) {
    const alpha = (localFrame - (framesPerSlide - transitionFrames)) / transitionFrames;
    const eased = alpha * alpha * (3 - 2 * alpha);
    scratchCtx.clearRect(0, 0, width, height);
    renderSlideLayer(
      scratchCtx,
      width,
      height,
      mediaList[slideIdx + 1],
      0,
      slideIdx + 1,
      mediaList.length,
      options,
      logoImg,
    );
    ctx.save();
    ctx.globalAlpha = eased;
    ctx.drawImage(scratchCanvas, 0, 0);
    ctx.restore();
  }
}

export async function renderReelPreviewFrame(
  canvas: HTMLCanvasElement,
  slides: Slide[],
  activeIndex: number,
  options: ReelExportOptions,
): Promise<void> {
  if (!slides.length) return;
  const preset = REEL_PRESETS[options.preset];
  canvas.width = preset.width;
  canvas.height = preset.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const idx = Math.min(Math.max(activeIndex, 0), slides.length - 1);
  const targetSlide = slides[idx];
  const [img, logoImg] = await Promise.all([
    loadCorsSafeImage(resolveSlideImageUrl(targetSlide)),
    loadCorsSafeImage(options.logoUrl ?? null),
  ]);

  renderSlideLayer(
    ctx,
    preset.width,
    preset.height,
    { slide: targetSlide, image: img },
    0.35,
    idx,
    slides.length,
    options,
    logoImg,
  );
}

async function resolveSupportedH264Codec(
  width: number,
  height: number,
  bitrate: number,
  fps: number,
): Promise<string | null> {
  if (typeof VideoEncoder === 'undefined') return null;
  const candidates = ['avc1.4d002a', 'avc1.4d0028', 'avc1.42e01f', 'avc1.42001e'];
  for (const codec of candidates) {
    try {
      const check = await VideoEncoder.isConfigSupported({
        codec,
        width,
        height,
        bitrate,
        framerate: fps,
      });
      if (check.supported) return codec;
    } catch {
      /* try next profile */
    }
  }
  return null;
}

export async function exportCarouselToMp4(
  slides: Slide[],
  options: ReelExportOptions,
): Promise<ReelExportResult> {
  if (!slides.length) {
    throw new Error('No slides selected for export.');
  }

  const preset = REEL_PRESETS[options.preset];
  const fps = 30;
  const framesPerSlide = Math.max(30, Math.round(options.secondsPerSlide * fps));
  const totalFrames = slides.length * framesPerSlide;
  const durationSeconds = Number((totalFrames / fps).toFixed(1));

  options.onProgress?.({ phase: 'loading', percent: 3, currentFrame: 0, totalFrames });

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready.catch(() => undefined);
  }

  const [loadedSlides, logoImg] = await Promise.all([
    Promise.all(
      slides.map(async (slide): Promise<LoadedSlideMedia> => ({
        slide,
        image: await loadCorsSafeImage(resolveSlideImageUrl(slide)),
      })),
    ),
    loadCorsSafeImage(options.logoUrl ?? null),
  ]);

  if (options.signal?.aborted) {
    throw new DOMException('Export cancelled', 'AbortError');
  }

  const canvas = document.createElement('canvas');
  canvas.width = preset.width;
  canvas.height = preset.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context is unavailable in this browser.');

  const scratchCanvas = document.createElement('canvas');
  scratchCanvas.width = preset.width;
  scratchCanvas.height = preset.height;
  const scratchCtx = scratchCanvas.getContext('2d');

  const slugPart = (options.brand || 'autofyon')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'autofyon';
  const ratioSlug = preset.ratioLabel.replace(':', 'x');

  const h264Codec = await resolveSupportedH264Codec(preset.width, preset.height, preset.bitrate, fps);

  if (h264Codec && typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined') {
    const target = new ArrayBufferTarget();
    const muxer = new Muxer({
      target,
      video: {
        codec: 'avc',
        width: preset.width,
        height: preset.height,
        frameRate: fps,
      },
      fastStart: 'in-memory',
    });

    let encoderError: Error | null = null;
    const encoder = new VideoEncoder({
      output: (chunk, meta) => {
        muxer.addVideoChunk(chunk, meta);
      },
      error: (err) => {
        encoderError = err instanceof Error ? err : new Error(String(err));
      },
    });

    encoder.configure({
      codec: h264Codec,
      width: preset.width,
      height: preset.height,
      bitrate: preset.bitrate,
      framerate: fps,
    });

    const frameDurationUs = Math.round(1_000_000 / fps);
    for (let f = 0; f < totalFrames; f++) {
      if (options.signal?.aborted) {
        encoder.close();
        throw new DOMException('Export cancelled', 'AbortError');
      }
      if (encoderError) {
        encoder.close();
        throw encoderError;
      }

      drawComposedFrame(ctx, scratchCanvas, scratchCtx, preset.width, preset.height, loadedSlides, f, fps, options, logoImg);
      const videoFrame = new VideoFrame(canvas, { timestamp: f * frameDurationUs, duration: frameDurationUs });
      encoder.encode(videoFrame, { keyFrame: f % fps === 0 });
      videoFrame.close();

      // Backpressure + UI breath
      while (encoder.encodeQueueSize > 8) {
        await new Promise((resolve) => window.setTimeout(resolve, 4));
      }
      if (f % 5 === 0 || f === totalFrames - 1) {
        const pct = Math.min(95, Math.round(10 + ((f + 1) / totalFrames) * 85));
        options.onProgress?.({ phase: 'encoding', percent: pct, currentFrame: f + 1, totalFrames });
        await new Promise((resolve) => window.setTimeout(resolve, 0));
      }
    }

    options.onProgress?.({ phase: 'finalizing', percent: 97, currentFrame: totalFrames, totalFrames });
    await encoder.flush();
    encoder.close();
    muxer.finalize();

    const blob = new Blob([target.buffer], { type: 'video/mp4' });
    options.onProgress?.({ phase: 'finalizing', percent: 100, currentFrame: totalFrames, totalFrames });
    return {
      blob,
      filename: `${slugPart}-promo-${ratioSlug}.mp4`,
      mimeType: 'video/mp4',
      extension: 'mp4',
      width: preset.width,
      height: preset.height,
      durationSeconds,
      encoderKind: 'webcodecs-h264',
    };
  }

  // Fallback for legacy browsers without WebCodecs VideoEncoder
  if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
    throw new Error('This browser does not support video encoding (WebCodecs / MediaRecorder). Please use Chrome, Edge, or Safari.');
  }

  const mimeCandidates = [
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const chosenMime = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? 'video/webm';
  const ext: 'mp4' | 'webm' = chosenMime.startsWith('video/mp4') ? 'mp4' : 'webm';
  const stream = canvas.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType: chosenMime,
    videoBitsPerSecond: preset.bitrate,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const stopped = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start(250);
  const frameIntervalMs = 1000 / fps;
  for (let f = 0; f < totalFrames; f++) {
    if (options.signal?.aborted) {
      recorder.stop();
      throw new DOMException('Export cancelled', 'AbortError');
    }
    drawComposedFrame(ctx, scratchCanvas, scratchCtx, preset.width, preset.height, loadedSlides, f, fps, options, logoImg);
    const pct = Math.min(96, Math.round(10 + ((f + 1) / totalFrames) * 86));
    options.onProgress?.({ phase: 'encoding', percent: pct, currentFrame: f + 1, totalFrames });
    await new Promise((resolve) => window.setTimeout(resolve, frameIntervalMs));
  }

  options.onProgress?.({ phase: 'finalizing', percent: 98, currentFrame: totalFrames, totalFrames });
  recorder.stop();
  await stopped;

  const blob = new Blob(chunks, { type: chosenMime });
  options.onProgress?.({ phase: 'finalizing', percent: 100, currentFrame: totalFrames, totalFrames });
  return {
    blob,
    filename: `${slugPart}-promo-${ratioSlug}.${ext}`,
    mimeType: chosenMime,
    extension: ext,
    width: preset.width,
    height: preset.height,
    durationSeconds,
    encoderKind: 'mediarecorder-fallback',
  };
}
