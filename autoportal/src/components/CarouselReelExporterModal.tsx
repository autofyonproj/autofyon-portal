'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Slide } from '@/lib/minisite';
import type { SiteLocale } from '@/lib/site-locale';
import { normalizePortalWatermark, resolvePortalBrand } from '@/lib/portal-brand';
import {
  exportCarouselToMp4,
  REEL_PRESETS,
  renderReelPreviewFrame,
  type ReelExportResult,
  type ReelFitMode,
  type ReelPresetId,
} from '@/lib/carousel-reel-exporter';
import { IconCheck, IconClose, IconDownload, IconFilm, IconPlay } from '@/components/icons';

interface Props {
  open: boolean;
  onClose: () => void;
  slides: Slide[];
  locale: SiteLocale;
  brand?: string;
  watermark?: string;
  logoUrl?: string | null;
  initialSlideIndex?: number;
}

const PRESET_ORDER: ReelPresetId[] = ['reels_9_16', 'ig_feed_4_5', 'square_1_1', 'wide_16_9'];

export default function CarouselReelExporterModal({
  open,
  onClose,
  slides,
  locale,
  brand,
  watermark,
  logoUrl,
  initialSlideIndex = 0,
}: Props) {
  const isAr = locale === 'ar';
  const activePortalBrand = useMemo(() => resolvePortalBrand(), []);
  const [preset, setPreset] = useState<ReelPresetId>('reels_9_16');
  const [fitMode, setFitMode] = useState<ReelFitMode>('studio');
  const [secondsPerSlide, setSecondsPerSlide] = useState<number>(3.5);
  const [previewIdx, setPreviewIdx] = useState<number>(initialSlideIndex);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => slides.slice(0, 8).map((s) => s.id));
  const [brandInput, setBrandInput] = useState<string>(() =>
    normalizePortalWatermark(brand || watermark, resolvePortalBrand()),
  );
  const [ctaInput, setCtaInput] = useState<string>(() => {
    const b = resolvePortalBrand();
    return isAr ? `اكتشف التفاصيل والأسعار على ${b.domain}` : `Explore prices & specs on ${b.domain}`;
  });

  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState<{
    phase: 'loading' | 'encoding' | 'finalizing';
    percent: number;
    currentFrame: number;
    totalFrames: number;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ReelExportResult | null>(null);
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const [copiedCaption, setCopiedCaption] = useState(false);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const selectedSlides = useMemo(() => {
    const idSet = new Set(selectedIds);
    const chosen = slides.filter((s) => idSet.has(s.id));
    return chosen.length ? chosen : slides.slice(0, 1);
  }, [slides, selectedIds]);

  const activePreset = REEL_PRESETS[preset];
  const safePreviewIdx = Math.min(Math.max(previewIdx, 0), Math.max(0, selectedSlides.length - 1));
  const totalDuration = Number((selectedSlides.length * secondsPerSlide).toFixed(1));

  // Cleanup generated object URLs when replaced or unmounted
  useEffect(() => {
    return () => {
      if (resultUrl) URL.revokeObjectURL(resultUrl);
    };
  }, [resultUrl]);

  // Close cleanly on Escape key
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !exporting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, exporting, onClose]);

  // Update live preview canvas whenever configuration changes
  useEffect(() => {
    if (!open || resultUrl || !previewCanvasRef.current || !selectedSlides.length) return;
    let cancelled = false;
    const canvas = previewCanvasRef.current;

    void renderReelPreviewFrame(canvas, selectedSlides, safePreviewIdx, {
      preset,
      fitMode,
      locale,
      secondsPerSlide,
      brand: brandInput.trim() || activePortalBrand.watermark,
      watermark: watermark || brandInput.trim(),
      logoUrl,
      ctaHandle: ctaInput.trim(),
      showProgressBar: true,
    }).catch((err: unknown) => {
      if (!cancelled) console.warn('Reel preview render warning:', err);
    });

    return () => {
      cancelled = true;
    };
  }, [
    open,
    resultUrl,
    selectedSlides,
    safePreviewIdx,
    preset,
    fitMode,
    locale,
    secondsPerSlide,
    brandInput,
    watermark,
    logoUrl,
    ctaInput,
    activePortalBrand.watermark,
  ]);

  const socialCaptionPack = useMemo(() => {
    const base = activePortalBrand.baseUrl;
    const headlines = selectedSlides
      .map((s) => (s.title || s.eyebrow || '').trim())
      .filter(Boolean)
      .slice(0, 4);

    const directUrls = new Set<string>();
    for (const s of selectedSlides) {
      const link = (s.ctaLink || '').trim();
      if (!link) continue;
      if (/^https?:\/\//i.test(link)) directUrls.add(link);
      else if (link.startsWith('/')) directUrls.add(`${base}${link}`);
    }
    if (directUrls.size === 0) directUrls.add(base);

    const cleanBrandTag = (brandInput || activePortalBrand.nameEn)
      .replace(/[^\p{L}\p{N}\s]+/gu, '')
      .trim()
      .replace(/\s+/g, '_');

    const tags = new Set<string>(activePortalBrand.defaultHashtags);
    if (cleanBrandTag && cleanBrandTag.length > 1) tags.add(`#${cleanBrandTag}`);

    return [
      headlines.length ? headlines.join(' · ') : (ctaInput || `${activePortalBrand.nameEn} Egypt`),
      '',
      isAr
        ? `🔗 روابط الصفحات المباشرة على ${activePortalBrand.nameAr}:`
        : `🔗 Direct links on ${activePortalBrand.nameEn}:`,
      ...[...directUrls].slice(0, 5),
      '',
      [...tags].join(' '),
    ].join('\n');
  }, [selectedSlides, brandInput, ctaInput, isAr, activePortalBrand]);

  if (!open) return null;

  const toggleSlideSelection = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const handleResetOutput = () => {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    setResult(null);
    setResultUrl(null);
    setErrorMsg(null);
  };

  const handleStartExport = async () => {
    handleResetOutput();
    const controller = new AbortController();
    abortRef.current = controller;
    setExporting(true);
    setProgress({ phase: 'loading', percent: 2, currentFrame: 0, totalFrames: selectedSlides.length * 90 });

    try {
      const exported = await exportCarouselToMp4(selectedSlides, {
        preset,
        fitMode,
        locale,
        secondsPerSlide,
        brand: brandInput.trim() || activePortalBrand.watermark,
        watermark: watermark || brandInput.trim(),
        logoUrl,
        ctaHandle: ctaInput.trim(),
        showProgressBar: true,
        onProgress: setProgress,
        signal: controller.signal,
      });

      const url = URL.createObjectURL(exported.blob);
      setResult(exported);
      setResultUrl(url);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setErrorMsg(isAr ? 'تم إلغاء تصدير الفيديو.' : 'Video export cancelled.');
      } else {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : (isAr ? 'تعذر إنشاء الفيديو في هذا المتصفح.' : 'Could not render video in this browser.'),
        );
      }
    } finally {
      setExporting(false);
      abortRef.current = null;
    }
  };

  const handleDownload = () => {
    if (!resultUrl || !result) return;
    const link = document.createElement('a');
    link.href = resultUrl;
    link.download = result.filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleNativeShare = async () => {
    if (!result || typeof navigator === 'undefined' || typeof navigator.share !== 'function') return;
    try {
      const file = new File([result.blob], result.filename, { type: result.mimeType });
      if (navigator.canShare && !navigator.canShare({ files: [file] })) {
        handleDownload();
        return;
      }
      await navigator.share({
        title: brandInput || `${activePortalBrand.nameEn} Reel`,
        text: socialCaptionPack,
        files: [file],
      });
    } catch {
      /* user cancelled native share */
    }
  };

  const canShareFiles = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleCopyCaption = async () => {
    try {
      await navigator.clipboard.writeText(socialCaptionPack);
      setCopiedCaption(true);
      window.setTimeout(() => setCopiedCaption(false), 2500);
    } catch {
      /* clipboard permission denied */
    }
  };

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-5 overflow-y-auto"
      dir={isAr ? 'rtl' : 'ltr'}
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'استوديو تصدير ريلز MP4' : 'Reels & Social MP4 Export Studio'}
    >
      <div className="w-full max-w-5xl rounded-2xl border border-[#c4a265]/35 bg-[#0b0e14] text-[#f3f0e6] shadow-2xl overflow-hidden my-auto">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3.5 sm:px-6 bg-white/[0.02]">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#c4a265]/15 border border-[#c4a265]/40 text-[#dfbe7e]">
              <IconFilm size={18} />
            </span>
            <div>
              <h2 className="text-sm sm:text-base font-black text-white leading-tight">
                {isAr ? 'تصدير السلايدر كفيديو Reels / Instagram MP4' : 'Export Carousel as Reels & Social MP4'}
              </h2>
              <p className="text-[11px] text-neutral-400">
                {isAr
                  ? 'إخراج مباشر عالي الجودة H.264 MP4 متوافق مع إنستجرام ريلز وتيك توك ويوتيوب شورتس'
                  : 'Hardware-accelerated H.264 MP4 formatted for Instagram Reels, TikTok, Shorts & Feed'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (exporting) abortRef.current?.abort();
              else onClose();
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-neutral-300 hover:bg-white/10 hover:text-white transition cursor-pointer"
            aria-label={isAr ? 'إغلاق' : 'Close'}
          >
            <IconClose size={16} />
          </button>
        </div>

        {/* Body Grid: Preview Stage + Controls */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,360px)_1fr] gap-5 p-4 sm:p-6 max-h-[82vh] overflow-y-auto">
          {/* Left Column: Live Vertical/Horizontal Stage Preview OR Video Result */}
          <div className="flex flex-col items-center justify-start gap-3">
            <div className="w-full rounded-2xl border border-white/10 bg-[#05070a] p-3 flex flex-col items-center justify-center">
              {resultUrl ? (
                <video
                  src={resultUrl}
                  controls
                  autoPlay
                  loop
                  playsInline
                  className="max-h-[420px] w-auto rounded-xl border border-[#c4a265]/40 shadow-xl"
                />
              ) : (
                <canvas
                  ref={previewCanvasRef}
                  className="max-h-[420px] max-w-full w-auto h-auto rounded-xl border border-[#c4a265]/30 shadow-xl bg-[#07090c]"
                />
              )}
            </div>

            {!resultUrl && selectedSlides.length > 1 && (
              <div className="flex items-center gap-1.5 flex-wrap justify-center">
                {selectedSlides.map((s, idx) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setPreviewIdx(idx)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                      idx === safePreviewIdx
                        ? 'border-[#c4a265] bg-[#c4a265]/20 text-[#dfbe7e]'
                        : 'border-white/10 bg-white/5 text-neutral-400 hover:text-white'
                    }`}
                  >
                    {idx + 1}
                  </button>
                ))}
              </div>
            )}

            <div className="w-full rounded-xl border border-white/10 bg-white/[0.02] px-3 py-2 flex items-center justify-between text-[11px] text-neutral-300">
              <span>{activePreset.width} × {activePreset.height} · 30fps</span>
              <span className="font-bold text-[#dfbe7e]">
                {selectedSlides.length} {isAr ? 'شرائح' : 'slides'} · ~{totalDuration}s
              </span>
            </div>
          </div>

          {/* Right Column: Configuration & Export Progress */}
          <div className="space-y-4">
            {/* 1. Social Format Presets */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-neutral-300">
                {isAr ? '1. اختر المقاس والمنصة:' : '1. Platform Aspect Preset:'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {PRESET_ORDER.map((id) => {
                  const p = REEL_PRESETS[id];
                  const active = preset === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={exporting}
                      onClick={() => {
                        handleResetOutput();
                        setPreset(id);
                      }}
                      className={`text-start rounded-xl border p-2.5 transition cursor-pointer ${
                        active
                          ? 'border-[#c4a265] bg-[#c4a265]/15 text-white'
                          : 'border-white/10 bg-white/[0.02] text-neutral-300 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-[#dfbe7e]">{p.ratioLabel}</span>
                        <span className="text-[10px] font-mono text-neutral-400">{p.width}×{p.height}</span>
                      </div>
                      <p className="text-[11px] font-bold mt-1">{isAr ? p.labelAr : p.labelEn}</p>
                      <p className="text-[10px] text-neutral-400 line-clamp-1 mt-0.5">
                        {isAr ? p.platformsAr : p.platformsEn}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Framing + Timing */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-neutral-300">
                  {isAr ? '2. أسلوب تأطير الصور:' : '2. Media Framing:'}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => {
                      handleResetOutput();
                      setFitMode('studio');
                    }}
                    className={`rounded-xl border py-2 px-2.5 text-[11px] font-bold cursor-pointer transition ${
                      fitMode === 'studio'
                        ? 'border-[#c4a265] bg-[#c4a265]/20 text-[#dfbe7e]'
                        : 'border-white/10 bg-white/5 text-neutral-300'
                    }`}
                  >
                    {isAr ? 'إطار استوديو كامل' : 'Studio Frame'}
                  </button>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => {
                      handleResetOutput();
                      setFitMode('cover');
                    }}
                    className={`rounded-xl border py-2 px-2.5 text-[11px] font-bold cursor-pointer transition ${
                      fitMode === 'cover'
                        ? 'border-[#c4a265] bg-[#c4a265]/20 text-[#dfbe7e]'
                        : 'border-white/10 bg-white/5 text-neutral-300'
                    }`}
                  >
                    {isAr ? 'ملء الشاشة' : 'Full-Bleed'}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-neutral-300">
                  {isAr ? '3. مدة كل شريحة:' : '3. Seconds per Slide:'}
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[2.5, 3.5, 5].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      disabled={exporting}
                      onClick={() => {
                        handleResetOutput();
                        setSecondsPerSlide(sec);
                      }}
                      className={`rounded-xl border py-2 text-[11px] font-bold cursor-pointer transition ${
                        secondsPerSlide === sec
                          ? 'border-[#c4a265] bg-[#c4a265]/20 text-[#dfbe7e]'
                          : 'border-white/10 bg-white/5 text-neutral-300'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 4. Watermark & CTA Footer */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-neutral-400 mb-1">
                  {isAr ? 'العلامة المائية / اسم المعرض:' : 'Brand / Watermark:'}
                </label>
                <input
                  type="text"
                  maxLength={60}
                  disabled={exporting}
                  value={brandInput}
                  onChange={(e) => {
                    handleResetOutput();
                    setBrandInput(e.target.value);
                  }}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white focus:border-[#c4a265] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-neutral-400 mb-1">
                  {isAr ? 'سطر الدعوة أسفل الريل:' : 'Bottom CTA Ribbon:'}
                </label>
                <input
                  type="text"
                  maxLength={90}
                  disabled={exporting}
                  value={ctaInput}
                  onChange={(e) => {
                    handleResetOutput();
                    setCtaInput(e.target.value);
                  }}
                  className="w-full rounded-xl border border-white/15 bg-black/50 px-3 py-2 text-xs text-white focus:border-[#c4a265] focus:outline-none"
                />
              </div>
            </div>

            {/* 5. Slide Checklist */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-neutral-300">
                  {isAr ? `4. الشرائح المضمنة (${selectedSlides.length}/${slides.length}):` : `4. Included Slides (${selectedSlides.length}/${slides.length}):`}
                </label>
                <button
                  type="button"
                  disabled={exporting}
                  onClick={() => {
                    handleResetOutput();
                    setSelectedIds(
                      selectedIds.length === slides.length
                        ? slides.slice(0, 1).map((s) => s.id)
                        : slides.slice(0, 10).map((s) => s.id),
                    );
                  }}
                  className="text-[11px] font-bold text-[#dfbe7e] hover:underline cursor-pointer"
                >
                  {selectedIds.length === slides.length
                    ? (isAr ? 'الأولى فقط' : 'First only')
                    : (isAr ? 'تحديد الكل' : 'Select all')}
                </button>
              </div>
              <div className="max-h-28 overflow-y-auto rounded-xl border border-white/10 bg-black/30 p-2 space-y-1">
                {slides.map((s, idx) => {
                  const checked = selectedIds.includes(s.id);
                  return (
                    <label
                      key={s.id}
                      className="flex items-center gap-2 rounded-lg px-2 py-1 text-xs hover:bg-white/5 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={exporting}
                        onChange={() => {
                          handleResetOutput();
                          toggleSlideSelection(s.id);
                        }}
                        className="accent-[#c4a265]"
                      />
                      <span className="font-mono text-[10px] text-neutral-500">#{idx + 1}</span>
                      <span className="truncate text-neutral-200">{s.title || s.eyebrow}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Progress / Status / Action Footer */}
            {errorMsg && (
              <div className="rounded-xl border border-red-500/35 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {errorMsg}
              </div>
            )}

            {exporting && progress && (
              <div className="rounded-xl border border-[#c4a265]/35 bg-[#c4a265]/10 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-bold text-[#dfbe7e]">
                  <span>
                    {progress.phase === 'loading'
                      ? (isAr ? 'جاري تجهيز الصور...' : 'Preparing slide media...')
                      : progress.phase === 'encoding'
                        ? (isAr ? 'جاري إنشاء فيديو MP4 (H.264)...' : 'Encoding MP4 (H.264)...')
                        : (isAr ? 'جاري إخراج الملف النهائي...' : 'Finalizing MP4 container...')}
                  </span>
                  <span className="font-mono">{progress.percent}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-black/50">
                  <div
                    className="h-full bg-gradient-to-r from-[#c4a265] to-[#dfbe7e] transition-all duration-150"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
              </div>
            )}

            {result && resultUrl ? (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5 space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs font-bold text-emerald-300">
                  <span className="inline-flex items-center gap-1.5">
                    <IconCheck size={15} />
                    <span>
                      {isAr
                        ? `تم تجهيز الفيديو بنجاح (${result.extension.toUpperCase()} · ${(result.blob.size / (1024 * 1024)).toFixed(2)} MB)`
                        : `Video ready (${result.extension.toUpperCase()} · ${(result.blob.size / (1024 * 1024)).toFixed(2)} MB)`}
                    </span>
                  </span>
                  <span className="font-mono text-[10px] opacity-80">
                    {result.width}×{result.height} · {result.durationSeconds}s
                  </span>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="flex-1 min-w-[160px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#dfbe7e] to-[#c4a265] px-4 py-2.5 text-xs font-black text-[#120f08] shadow-lg hover:brightness-110 transition cursor-pointer"
                  >
                    <IconDownload size={15} />
                    <span>{isAr ? `تحميل ${result.extension.toUpperCase()} الآن` : `Download ${result.extension.toUpperCase()}`}</span>
                  </button>
                  {canShareFiles && (
                    <button
                      type="button"
                      onClick={() => void handleNativeShare()}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/15 transition cursor-pointer"
                    >
                      <span>{isAr ? 'مشاركة لـ Reels / تطبيقات' : 'Share to Reels'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleResetOutput}
                    className="inline-flex items-center justify-center rounded-xl border border-white/15 px-3 py-2.5 text-xs font-bold text-neutral-300 hover:text-white transition cursor-pointer"
                  >
                    {isAr ? 'تعديل وإعادة التوليد' : 'Adjust'}
                  </button>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/40 p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#dfbe7e]">
                      {isAr ? '📢 نص النشر + الروابط المباشرة + الهاشتاجات للوصول والـ SEO:' : '📢 Ready-to-Post Social Caption, Direct Links & SEO Hashtags:'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyCaption()}
                      className="rounded-lg border border-[#c4a265]/40 bg-[#c4a265]/15 px-2.5 py-1 text-[10px] font-bold text-[#dfbe7e] hover:bg-[#c4a265]/25 transition cursor-pointer"
                    >
                      {copiedCaption
                        ? (isAr ? '✓ تم النسخ' : '✓ Copied')
                        : (isAr ? '📋 نسخ الكابشن والروابط' : '📋 Copy Caption & Links')}
                    </button>
                  </div>
                  <pre className="whitespace-pre-wrap text-[11px] text-neutral-300 font-sans leading-relaxed max-h-28 overflow-y-auto">
                    {socialCaptionPack}
                  </pre>
                </div>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                {exporting ? (
                  <button
                    type="button"
                    onClick={() => abortRef.current?.abort()}
                    className="rounded-xl border border-red-500/40 bg-red-500/15 px-4 py-2.5 text-xs font-bold text-red-300 hover:bg-red-500/25 transition cursor-pointer"
                  >
                    {isAr ? 'إلغاء التصدير' : 'Cancel Export'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleStartExport()}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#dfbe7e] to-[#c4a265] px-6 py-3 text-xs font-black text-[#120f08] shadow-lg hover:brightness-110 transition cursor-pointer"
                  >
                    <IconPlay size={14} />
                    <span>
                      {isAr ? `إنشاء وتصدير فيديو ${activePreset.ratioLabel} (MP4)` : `Generate & Export ${activePreset.ratioLabel} MP4`}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
