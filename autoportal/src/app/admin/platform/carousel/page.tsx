'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import GalleryCarousel from '@/components/GalleryCarousel';
import CarouselReelExporterModal from '@/components/CarouselReelExporterModal';
import type { Slide } from '@/lib/minisite';
import { extractYouTubeVideoId } from '@/lib/youtube';
import { uploadImageToServer } from '@/lib/image-upload';
import { normalizePortalWatermark, resolvePortalBrand } from '@/lib/portal-brand';
import type {
  AutoNewsSettings,
  CarouselPresentationType,
  CarouselSlideAnimation,
  PortalCarouselSettings,
  PortalCarouselSlide,
  PortalPageState,
} from '@/lib/portal-site';

interface ScheduledNewsQueueItem {
  id: string;
  slug: string;
  title: string;
  title_ar: string | null;
  status: 'draft' | 'scheduled' | 'published';
  published_at: string | null;
  featured_image_url: string | null;
  featured_in_home_carousel: number;
  source_name: string | null;
  source_url: string | null;
  meta_keywords: string | null;
}

const CAROUSEL_PRESETS: {
  id: CarouselPresentationType;
  titleAr: string;
  titleEn: string;
  icon: string;
  descAr: string;
}[] = [
  {
    id: 'cinematic',
    titleAr: 'النمط السينمائي الفاخر (Cinematic 21:9)',
    titleEn: 'Cinematic Grandeur',
    icon: '🎬',
    descAr: 'عرض بانورامي عريض وفخم مع شريط تحكم ليلي هادئ، مثالي لجولات اليوتيوب ومقاطع الفيديو والسيارات الفاخرة.',
  },
  {
    id: 'modern_split',
    titleAr: 'المسرح المقسم العصري (Modern Split)',
    titleEn: 'Modern Split Stage',
    icon: '⚡',
    descAr: 'تصميم مقسم يعرض الفيديو أو الصورة في جانب، وعنوان المواصفات وزر الحجز في الجانب المقابل.',
  },
  {
    id: 'card_stage',
    titleAr: 'منصة البطاقات البارزة (3D Card Stage)',
    titleEn: '3D Card Stage',
    icon: '🎴',
    descAr: 'بطاقات عائمة تبرز الشريحة الحالية في المنتصف مع ظهور أطراف الشرائح السابقة والقادمة ثلاثية الأبعاد.',
  },
  {
    id: 'filmstrip',
    titleAr: 'معرض شريط المشاهد (Filmstrip Gallery)',
    titleEn: 'Filmstrip Gallery',
    icon: '🎞️',
    descAr: 'شريط مصغرات احترافي في الأسفل يعرض لقطات من كافة مقاطع وصور السلايدر للتنقل الفوري.',
  },
  {
    id: 'fade_minimal',
    titleAr: 'التلاشي الانسيابي البسيط (Minimalist Fade)',
    titleEn: 'Minimalist Fade',
    icon: '✨',
    descAr: 'تلاشي متدرج هادئ فائق النعومة مع مؤشرات دائرية صغيرة دون ازدحام بصري.',
  },
];

const DEFAULT_CAROUSEL_SETTINGS: PortalCarouselSettings = {
  autoPlay: true,
  interval: 8000,
  transition: 650,
  aspect: '21 / 9',
  showArrows: true,
  showIndicators: true,
  showProgress: true,
  watermark: 'AutoFyon · autofyon.com',
};

const DEFAULT_AUTO_NEWS_SETTINGS: AutoNewsSettings = {
  includeBlogCarouselSlides: true,
  includeMarketPulseSlides: true,
  autoSyncNewsRibbon: true,
  defaultNewsBackgroundUrl: '/images/market-news-egypt.svg',
  maxAutoSlides: 4,
  keywords: ['BYD', 'Zeekr', 'EREV', 'Chery', 'MG', 'أسعار السيارات'],
  lookbackDays: 14,
  rssFeedUrls: [],
  enableExternalNewsFetch: true,
  autoQueueStatus: 'scheduled',
  scheduleSpacingHours: 6,
  featureHarvestedInCarousel: true,
};

export default function PlatformCarouselAdminPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshingNews, setRefreshingNews] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingNewsBg, setUploadingNewsBg] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [uploadedFolder, setUploadedFolder] = useState<string | null>(null);
  const [showReelExporter, setShowReelExporter] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  const [carouselType, setCarouselType] = useState<CarouselPresentationType>('cinematic');
  const [carouselSettings, setCarouselSettings] = useState<PortalCarouselSettings>(DEFAULT_CAROUSEL_SETTINGS);
  const [autoNewsSettings, setAutoNewsSettings] = useState<AutoNewsSettings>(DEFAULT_AUTO_NEWS_SETTINGS);
  const [keywordsText, setKeywordsText] = useState(DEFAULT_AUTO_NEWS_SETTINGS.keywords.join(', '));
  const [rssText, setRssText] = useState('');
  const [liveAutoSlides, setLiveAutoSlides] = useState<PortalCarouselSlide[]>([]);
  const [scheduledQueue, setScheduledQueue] = useState<ScheduledNewsQueueItem[]>([]);
  const [slides, setSlides] = useState<PortalCarouselSlide[]>([]);

  // Add / Edit slide form state
  const [newMediaType, setNewMediaType] = useState<PortalCarouselSlide['media_type']>('image');
  const [newUrl, setNewUrl] = useState('');
  const [newStorageKey, setNewStorageKey] = useState<string | undefined>(undefined);
  const [newBadgeAr, setNewBadgeAr] = useState('');
  const [newBadgeEn, setNewBadgeEn] = useState('');
  const [newTitleAr, setNewTitleAr] = useState('');
  const [newTitleEn, setNewTitleEn] = useState('');
  const [newCaptionAr, setNewCaptionAr] = useState('');
  const [newCaptionEn, setNewCaptionEn] = useState('');
  const [newCtaTextAr, setNewCtaTextAr] = useState('');
  const [newCtaTextEn, setNewCtaTextEn] = useState('');
  const [newCtaLink, setNewCtaLink] = useState('');
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');
  const [newAnimation, setNewAnimation] = useState<CarouselSlideAnimation>('kenburns');
  const [newImageFit, setNewImageFit] = useState<'cover' | 'contain'>('cover');
  const [newImagePosition, setNewImagePosition] = useState<'center' | 'top' | 'bottom'>('center');
  const [newCaptionBg, setNewCaptionBg] = useState<'transparent' | 'glass' | 'solid'>('transparent');
  const [newDisplayMode, setNewDisplayMode] = useState<'media' | 'text_only'>('media');
  const [newOverlayOpacity, setNewOverlayOpacity] = useState<number>(0.58);
  const [newHoldSeconds, setNewHoldSeconds] = useState('');
  const [newActive, setNewActive] = useState(true);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingSlideId, setEditingSlideId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/admin/platform/carousel').then(async (res) => {
        if (!res.ok) throw new Error('فشل تحميل إعدادات السلايدر');
        return (await res.json()) as PortalPageState;
      }),
      fetch('/api/admin/platform/news/refresh').then(async (res) => {
        if (!res.ok) return null;
        return (await res.json()) as {
          carouselSlides?: PortalCarouselSlide[];
          scheduledQueue?: ScheduledNewsQueueItem[];
        };
      }),
    ])
      .then(([data, newsData]) => {
        if (!active) return;
        const draft = data.draft;
        if (draft.carouselType) setCarouselType(draft.carouselType);
        if (draft.carouselSettings) setCarouselSettings({ ...DEFAULT_CAROUSEL_SETTINGS, ...draft.carouselSettings });
        if (draft.autoNewsSettings) {
          const merged = { ...DEFAULT_AUTO_NEWS_SETTINGS, ...draft.autoNewsSettings };
          setAutoNewsSettings(merged);
          setKeywordsText((merged.keywords || []).join(', '));
          setRssText((merged.rssFeedUrls || []).join('\n'));
        }
        if (draft.carouselSlides && draft.carouselSlides.length > 0) {
          setSlides(draft.carouselSlides);
        }
        if (newsData?.carouselSlides) setLiveAutoSlides(newsData.carouselSlides);
        if (newsData?.scheduledQueue) setScheduledQueue(newsData.scheduledQueue);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setMessage({ text: err instanceof Error ? err.message : 'فشل تحميل الإعدادات', error: true });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const parsedAutoNewsSettings = (): AutoNewsSettings => ({
    ...autoNewsSettings,
    keywords: keywordsText.split(/[,،\n]+/).map((k) => k.trim()).filter(Boolean),
    rssFeedUrls: rssText.split(/\r?\n/).map((u) => u.trim()).filter(Boolean),
  });

  const handleSave = async (action: 'save' | 'publish') => {
    setSaving(true);
    setMessage(null);
    const nextAuto = parsedAutoNewsSettings();
    try {
      const res = await fetch('/api/admin/platform/carousel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          carouselType,
          carouselSettings,
          autoNewsSettings: nextAuto,
          carouselSlides: slides,
        }),
      });
      if (!res.ok) throw new Error('فشل حفظ الإعدادات');
      setAutoNewsSettings(nextAuto);
      const liveRes = await fetch('/api/admin/platform/news/refresh');
      if (liveRes.ok) {
        const liveData = (await liveRes.json()) as {
          carouselSlides?: PortalCarouselSlide[];
          scheduledQueue?: ScheduledNewsQueueItem[];
        };
        if (liveData.carouselSlides) setLiveAutoSlides(liveData.carouselSlides);
        if (liveData.scheduledQueue) setScheduledQueue(liveData.scheduledQueue);
      }
      setMessage({
        text: action === 'publish'
          ? '🎉 تم نشر إعدادات السلايدر وقواعد الأخبار التلقائية مباشرة على البوابة!'
          : '✓ تم حفظ المسودة للمراجعة والمعاينة.',
      });
    } catch (err: unknown) {
      setMessage({ text: err instanceof Error ? err.message : 'فشل حفظ الإعدادات', error: true });
    } finally {
      setSaving(false);
    }
  };

  const handleRefreshAutomatedNews = async () => {
    setRefreshingNews(true);
    setMessage(null);
    const nextAuto = parsedAutoNewsSettings();
    try {
      // Save current keywords & period first so the refresh runs with latest rules
      await fetch('/api/admin/platform/carousel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'publish',
          carouselType,
          carouselSettings,
          autoNewsSettings: nextAuto,
          carouselSlides: slides,
        }),
      });
      const res = await fetch('/api/admin/platform/news/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ forceBriefing: true }),
      });
      if (!res.ok) throw new Error('فشل تحديث الأخبار التلقائية');
      const data = (await res.json()) as {
        harvest?: { fetched: number; queued: number; errors: string[] };
        generatedSlidesCount?: number;
        carouselSlides?: PortalCarouselSlide[];
        scheduledQueue?: ScheduledNewsQueueItem[];
        settings?: AutoNewsSettings;
      };
      if (data.settings) setAutoNewsSettings({ ...DEFAULT_AUTO_NEWS_SETTINGS, ...data.settings });
      if (data.carouselSlides) setLiveAutoSlides(data.carouselSlides);
      if (data.scheduledQueue) setScheduledQueue(data.scheduledQueue);
      setMessage({
        text: `✓ تم التحديث! تم فحص ${data.harvest?.fetched ?? 0} خبر، وإضافة ${data.harvest?.queued ?? 0} خبر إلى قائمة الجدولة (${data.generatedSlidesCount ?? 0} شرائح أخبار نشطة).`,
      });
    } catch (err: unknown) {
      setMessage({ text: err instanceof Error ? err.message : 'فشل تحديث الأخبار', error: true });
    } finally {
      setRefreshingNews(false);
    }
  };

  const handleNewsBackgroundUpload = async (file: File, queuePostId?: string) => {
    if (!file.type.startsWith('image/')) {
      setMessage({ text: 'يرجى اختيار ملف صورة صالح.', error: true });
      return;
    }
    setUploadingNewsBg(true);
    setMessage(null);
    try {
      const uploaded = await uploadImageToServer(file, { scope: 'blog' });
      if (queuePostId) {
        const res = await fetch('/api/admin/platform/news/refresh', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: queuePostId, featured_image_url: uploaded.url }),
        });
        if (res.ok) {
          const data = (await res.json()) as { scheduledQueue?: ScheduledNewsQueueItem[] };
          if (data.scheduledQueue) setScheduledQueue(data.scheduledQueue);
        }
      } else {
        setAutoNewsSettings((prev) => ({
          ...prev,
          defaultNewsBackgroundUrl: uploaded.url,
          defaultNewsBackgroundKey: uploaded.key,
        }));
      }
      setMessage({ text: `✓ تم رفع خلفية الأخبار وحفظها تلقائياً على السيرفر: ${uploaded.folder}` });
    } catch (err: unknown) {
      setMessage({ text: err instanceof Error ? err.message : 'فشل رفع خلفية الأخبار', error: true });
    } finally {
      setUploadingNewsBg(false);
    }
  };

  const handleQueueAction = async (
    id: string,
    payload: {
      status?: 'draft' | 'scheduled' | 'published';
      published_at?: string | null;
      featured_in_home_carousel?: boolean;
    },
  ) => {
    const res = await fetch('/api/admin/platform/news/refresh', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...payload }),
    });
    if (res.ok) {
      const data = (await res.json()) as { scheduledQueue?: ScheduledNewsQueueItem[] };
      if (data.scheduledQueue) setScheduledQueue(data.scheduledQueue);
      const liveRes = await fetch('/api/admin/platform/news/refresh');
      if (liveRes.ok) {
        const liveData = (await liveRes.json()) as { carouselSlides?: PortalCarouselSlide[] };
        if (liveData.carouselSlides) setLiveAutoSlides(liveData.carouselSlides);
      }
    }
  };

  const handleDeleteQueuedNews = async (id: string) => {
    const res = await fetch(`/api/admin/platform/news/refresh?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (res.ok) {
      const data = (await res.json()) as { scheduledQueue?: ScheduledNewsQueueItem[] };
      if (data.scheduledQueue) setScheduledQueue(data.scheduledQueue);
    }
  };

  const parseTimeToSeconds = (val: string): number | undefined => {
    if (!val) return undefined;
    if (val.includes(':')) {
      const parts = val.split(':').map((p) => parseFloat(p) || 0);
      if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1]);
      if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2]);
    }
    const num = parseFloat(val);
    return Number.isNaN(num) ? undefined : Math.round(num);
  };

  const resetSlideForm = () => {
    setEditingSlideId(null);
    setNewMediaType('image');
    setNewUrl('');
    setNewStorageKey(undefined);
    setUploadedFolder(null);
    setNewBadgeAr('');
    setNewBadgeEn('');
    setNewTitleAr('');
    setNewTitleEn('');
    setNewCaptionAr('');
    setNewCaptionEn('');
    setNewCtaTextAr('');
    setNewCtaTextEn('');
    setNewCtaLink('');
    setNewStart('');
    setNewEnd('');
    setNewAnimation('kenburns');
    setNewImageFit('cover');
    setNewImagePosition('center');
    setNewCaptionBg('transparent');
    setNewDisplayMode('media');
    setNewOverlayOpacity(0.58);
    setNewHoldSeconds('');
    setNewActive(true);
  };

  const handleStartAddSlide = () => {
    resetSlideForm();
    setShowAddModal(true);
  };

  const handleEditSlide = (slide: PortalCarouselSlide) => {
    setEditingSlideId(slide.id);
    setNewMediaType(slide.media_type);
    setNewUrl(slide.url);
    setNewStorageKey(slide.storageKey);
    setUploadedFolder(slide.storageKey ? slide.storageKey.split('/').slice(0, -1).join('/') : null);
    setNewBadgeAr(slide.badge_ar ?? '');
    setNewBadgeEn(slide.badge_en ?? '');
    setNewTitleAr(slide.title_ar);
    setNewTitleEn(slide.title_en);
    setNewCaptionAr(slide.caption_ar ?? '');
    setNewCaptionEn(slide.caption_en ?? '');
    setNewCtaTextAr(slide.cta_text_ar ?? '');
    setNewCtaTextEn(slide.cta_text_en ?? '');
    setNewCtaLink(slide.cta_link ?? '');
    setNewStart(slide.startTime?.toString() ?? '');
    setNewEnd(slide.endTime?.toString() ?? '');
    setNewAnimation(slide.animation ?? 'kenburns');
    setNewImageFit(slide.imageFit ?? 'cover');
    setNewImagePosition(slide.imagePosition ?? 'center');
    setNewCaptionBg(slide.captionBg ?? 'transparent');
    setNewDisplayMode(slide.displayMode ?? 'media');
    setNewOverlayOpacity(slide.overlayOpacity ?? 0.58);
    setNewHoldSeconds(slide.holdMs ? String(Math.round(slide.holdMs / 1000)) : '');
    setNewActive(slide.active !== false);
    setShowAddModal(true);
  };

  const handleDeviceUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setMessage({ text: 'يرجى اختيار ملف صورة صالح (JPG / PNG / WebP / AVIF).', error: true });
      return;
    }
    setUploadingImage(true);
    setMessage(null);
    try {
      const result = await uploadImageToServer(file, { scope: 'portal-carousel' });
      setNewMediaType('image');
      setNewUrl(result.url);
      setNewStorageKey(result.key);
      setUploadedFolder(result.folder);
      if (!newTitleAr) {
        const base = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        if (base) setNewTitleAr(base);
      }
      setMessage({
        text: `✓ تم رفع الصورة وتجهيز مسارها تلقائياً على السيرفر: ${result.folder}`,
      });
    } catch (err: unknown) {
      setMessage({
        text: err instanceof Error ? err.message : 'فشل رفع الصورة إلى السيرفر',
        error: true,
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleSaveSlide = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUrl.trim()) return;

    const existing = editingSlideId ? slides.find((slide) => slide.id === editingSlideId) : undefined;
    const isEditing = Boolean(existing);
    const parsedHoldSec = parseFloat(newHoldSeconds);
    const holdMs = Number.isFinite(parsedHoldSec) && parsedHoldSec >= 2
      ? Math.min(60000, Math.round(parsedHoldSec * 1000))
      : undefined;

    const newSlide: PortalCarouselSlide = {
      id: existing?.id ?? `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      media_type: newMediaType,
      url: newUrl.trim(),
      storageKey: newStorageKey,
      badge_ar: newBadgeAr.trim() || undefined,
      badge_en: newBadgeEn.trim() || undefined,
      title_ar: newTitleAr.trim() || (newMediaType === 'youtube' ? 'فيديو مراجعة وتجربة حية' : 'سيارة مميزة'),
      title_en: newTitleEn.trim() || (existing?.title_en ?? 'Featured Showcase'),
      caption_ar: newCaptionAr.trim() || undefined,
      caption_en: newCaptionEn.trim() || undefined,
      cta_text_ar: newCtaTextAr.trim() || undefined,
      cta_text_en: newCtaTextEn.trim() || undefined,
      cta_link: newCtaLink.trim() || undefined,
      startTime: parseTimeToSeconds(newStart),
      endTime: parseTimeToSeconds(newEnd),
      animation: newAnimation,
      imageFit: newImageFit,
      imagePosition: newImagePosition,
      captionBg: newCaptionBg,
      displayMode: newDisplayMode,
      overlayOpacity: newOverlayOpacity,
      holdMs,
      active: newActive,
    };

    setSlides((prev) => isEditing && existing
      ? prev.map((slide) => slide.id === existing.id ? newSlide : slide)
      : [...prev, newSlide]);
    resetSlideForm();
    setShowAddModal(false);
    setMessage({
      text: isEditing
        ? '✓ تم تحديث الشريحة. اضغط «نشر مباشر» أو «حفظ كمسودة» لتثبيت التغييرات!'
        : '✓ تمت إضافة الشريحة بنجاح. اضغط «نشر مباشر» لتفعيلها على البوابة!',
    });
  };

  const handleDuplicateSlide = (slide: PortalCarouselSlide) => {
    const copy: PortalCarouselSlide = {
      ...slide,
      id: `slide-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title_ar: `${slide.title_ar} (نسخة)`,
      title_en: `${slide.title_en} (Copy)`,
    };
    setSlides((prev) => [...prev, copy]);
  };

  const handleToggleSlideActive = (id: string) => {
    setSlides((prev) => prev.map((s) => (
      s.id === id ? { ...s, active: s.active === false } : s
    )));
  };

  const handleDeleteSlide = async (slide: PortalCarouselSlide) => {
    setSlides((prev) => prev.filter((s) => s.id !== slide.id));
    if (slide.storageKey && slides.filter((s) => s.storageKey === slide.storageKey).length <= 1) {
      await fetch(`/api/upload?key=${encodeURIComponent(slide.storageKey)}`, { method: 'DELETE' }).catch(() => {});
    }
  };

  const handleMoveSlide = (idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= slides.length) return;
    setSlides((prev) => {
      const arr = [...prev];
      const temp = arr[idx];
      arr[idx] = arr[targetIdx];
      arr[targetIdx] = temp;
      return arr;
    });
  };

  // Prepare active manual + live auto-news slides for preview
  const previewSlides: Slide[] = useMemo(() => {
    const activeManual = slides.filter((s) => s.active !== false);
    const seen = new Set(activeManual.map((s) => s.id));
    const merged = [...activeManual];
    for (const autoSlide of liveAutoSlides) {
      if (!seen.has(autoSlide.id)) {
        merged.push(autoSlide);
        seen.add(autoSlide.id);
      }
    }
    return merged.map((s, idx) => {
      const isYoutube = s.media_type === 'youtube';
      const videoId = isYoutube ? extractYouTubeVideoId(s.url) : null;
      return {
        id: s.id,
        mediaType: s.media_type,
        videoId,
        url: s.url,
        fieldKey: `portal_slide_${idx}`,
        fieldSectionId: 'portal_hero',
        eyebrow: s.badge_ar || 'عرض ترويجي مميز',
        title: s.title_ar,
        note: s.caption_ar ?? null,
        caption: s.caption_ar ?? null,
        isHero: idx === 0 ? 1 : 0,
        placeholder: false,
        startTime: s.startTime,
        endTime: s.endTime,
        ctaText: s.cta_text_ar ?? 'عرض التفاصيل ←',
        ctaLink: s.cta_link ?? null,
        animation: s.animation ?? 'kenburns',
        imageFit: s.imageFit ?? 'cover',
        imagePosition: s.imagePosition ?? 'center',
        captionBg: s.captionBg ?? 'transparent',
        displayMode: s.displayMode ?? 'media',
        overlayOpacity: s.overlayOpacity ?? 0.58,
        holdMs: s.holdMs,
        watermark: s.watermark ?? carouselSettings.watermark,
      };
    });
  }, [slides, liveAutoSlides, carouselSettings.watermark]);

  return (
    <div dir="rtl" className="min-h-screen bg-[#07090c] text-white p-6 sm:p-10 font-['Cairo',sans-serif]">
      {/* Top Header */}
      <div className="max-w-7xl mx-auto mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#dfbe7e] font-bold mb-1">
            <Link href="/admin/platform" className="hover:underline opacity-80">
              ← العودة للوحة الإدارة المركزية
            </Link>
            <span>/</span>
            <span>إدارة السلايدر السينمائي</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">
            استوديو السلايدر السينمائي والوسائط المتعددة (Universal Carousel Studio)
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 mt-1">
            تحكم بنمط الكاروسيل، ارفع الصور مباشرة من جهازك مع تجهيز مسارها على السيرفر تلقائياً، واضبط الحركات والتوقيت والظهور لكل شريحة.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={previewSlides.length === 0}
            onClick={() => setShowReelExporter(true)}
            className="px-4 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/15 text-xs font-black text-rose-200 hover:bg-rose-500/25 transition flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <span>🎬</span>
            <span>تصدير Reels / Instagram MP4</span>
          </button>
          <Link
            href="/admin/platform/announcements"
            className="px-4 py-2.5 rounded-xl border border-red-500/30 text-xs font-bold text-red-300 hover:bg-red-500/10 transition"
          >
            إدارة إعلانات المعارض والأخبار ↗
          </Link>
          <Link
            href="/"
            target="_blank"
            className="px-4 py-2.5 rounded-xl border border-white/20 text-xs font-bold hover:bg-white/5 transition flex items-center gap-1.5"
          >
            <span>🌐</span>
            <span>معاينة البوابة الرئيسية</span>
          </Link>
          <button
            onClick={() => handleSave('save')}
            disabled={saving || loading}
            className="px-5 py-2.5 rounded-xl border border-[#c4a265]/40 bg-[#c4a265]/10 text-[#dfbe7e] text-xs font-bold hover:bg-[#c4a265]/20 transition active:scale-95 disabled:opacity-50"
          >
            {saving ? 'جاري الحفظ...' : '💾 حفظ كمسودة'}
          </button>
          <button
            onClick={() => handleSave('publish')}
            disabled={saving || loading}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#dfbe7e] to-[#c4a265] text-black text-xs font-black shadow-lg hover:brightness-110 transition active:scale-95 disabled:opacity-50"
          >
            {saving ? 'جاري النشر...' : '🚀 نشر مباشر على البوابة'}
          </button>
        </div>
      </div>

      {message && (
        <div
          className={`max-w-7xl mx-auto mb-6 p-4 rounded-xl text-xs font-bold flex items-center justify-between ${
            message.error
              ? 'bg-red-500/10 border border-red-500/30 text-red-400'
              : 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
          }`}
        >
          <span>{message.text}</span>
          <button onClick={() => setMessage(null)} className="opacity-70 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      <div className="max-w-7xl mx-auto space-y-10">
        {/* ════════════════════════════════════════════════════════════
            1. CHOOSE CAROUSEL PRESENTATION STYLE + STAGE CONTROLS
        ════════════════════════════════════════════════════════════ */}
        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-black flex items-center gap-2">
              <span>🎨</span>
              <span>اختر نمط وطريقة عرض السلايدر (Presentation Type):</span>
            </h2>
            <span className="text-xs text-[#dfbe7e] font-mono font-bold bg-[#c4a265]/10 px-3 py-1 rounded-full border border-[#c4a265]/20">
              النمط النشط: {carouselType}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {CAROUSEL_PRESETS.map((preset) => {
              const isSelected = carouselType === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setCarouselType(preset.id)}
                  className={`text-right p-4 rounded-xl border transition-all flex flex-col justify-between ${
                    isSelected
                      ? 'bg-gradient-to-b from-[#dfbe7e]/20 to-transparent border-[#dfbe7e] shadow-lg shadow-[#c4a265]/10 scale-[1.02]'
                      : 'bg-white/[0.02] border-white/10 hover:border-white/20'
                  }`}
                >
                  <div>
                    <div className="text-2xl mb-2">{preset.icon}</div>
                    <h3 className="text-sm font-bold text-white mb-1">{preset.titleAr}</h3>
                    <p className="text-[11px] text-neutral-400 leading-relaxed">{preset.descAr}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[10px]">
                    <span className="text-neutral-500 font-mono">{preset.id}</span>
                    {isSelected && (
                      <span className="text-[#dfbe7e] font-bold">✓ مُفعل</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Global Carousel Stage Settings */}
          <div className="pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            <div>
              <label className="block text-neutral-400 mb-1 font-bold">نسبة الأبعاد (Aspect Ratio):</label>
              <select
                value={carouselSettings.aspect}
                onChange={(e) => setCarouselSettings((s) => ({
                  ...s,
                  aspect: e.target.value as PortalCarouselSettings['aspect'],
                }))}
                className="w-full bg-[#0b1017] border border-white/15 rounded-xl p-2.5 text-white"
              >
                <option value="21 / 9">21:9 — سينمائي بانورامي</option>
                <option value="16 / 9">16:9 — عريض قياسي</option>
                <option value="4 / 3">4:3 — متوازن</option>
                <option value="4 / 5">4:5 — طولي للموبايل</option>
              </select>
            </div>
            <div>
              <label className="block text-neutral-400 mb-1 font-bold">مدة العرض الافتراضية ({Math.round(carouselSettings.interval / 1000)} ث):</label>
              <input
                type="range"
                min={3000}
                max={16000}
                step={500}
                value={carouselSettings.interval}
                onChange={(e) => setCarouselSettings((s) => ({ ...s, interval: Number(e.target.value) }))}
                className="w-full accent-[#dfbe7e] mt-2"
              />
            </div>
            <div>
              <label className="block text-neutral-400 mb-1 font-bold">سرعة الانتقال ({carouselSettings.transition} ms):</label>
              <input
                type="range"
                min={250}
                max={1500}
                step={50}
                value={carouselSettings.transition}
                onChange={(e) => setCarouselSettings((s) => ({ ...s, transition: Number(e.target.value) }))}
                className="w-full accent-[#dfbe7e] mt-2"
              />
            </div>
            <div>
              <label className="block text-neutral-400 mb-1 font-bold">العلامة المائية (Watermark):</label>
              <input
                type="text"
                value={carouselSettings.watermark ?? ''}
                onChange={(e) => setCarouselSettings((s) => ({ ...s, watermark: e.target.value }))}
                placeholder="AutoFyon · autofyon.com"
                className="w-full bg-white/5 border border-white/15 rounded-xl p-2 text-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-neutral-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={carouselSettings.autoPlay}
                onChange={(e) => setCarouselSettings((s) => ({ ...s, autoPlay: e.target.checked }))}
              />
              <span>تشغيل تلقائي (Autoplay)</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={carouselSettings.showArrows}
                onChange={(e) => setCarouselSettings((s) => ({ ...s, showArrows: e.target.checked }))}
              />
              <span>إظهار الأسهم</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={carouselSettings.showIndicators}
                onChange={(e) => setCarouselSettings((s) => ({ ...s, showIndicators: e.target.checked }))}
              />
              <span>إظهار النقاط / المصغرات</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={carouselSettings.showProgress}
                onChange={(e) => setCarouselSettings((s) => ({ ...s, showProgress: e.target.checked }))}
              />
              <span>إظهار شريط التقدم الزمني</span>
            </label>
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════
            2. LIVE CAROUSEL PREVIEW SANDBOX
        ════════════════════════════════════════════════════════════ */}
        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-black flex items-center gap-2">
                <span>👁️</span>
                <span>المعاينة الحية للسلايدر (Interactive Preview):</span>
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                تعكس المعاينة النمط المختار والحركات والصور المرفوعة من جهازك كما ستظهر تماماً للزوار.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-neutral-400">الشرائح النشطة:</span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 font-bold">
                {previewSlides.length} / {slides.length}
              </span>
            </div>
          </div>

          <div className="rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black">
            {previewSlides.length > 0 ? (
              <GalleryCarousel
                slides={previewSlides}
                locale="ar"
                label="معاينة السلايدر"
                defaults={{
                  carouselType,
                  aspect: carouselSettings.aspect,
                  interval: carouselSettings.interval,
                  transition: carouselSettings.transition,
                  autoPlay: carouselSettings.autoPlay,
                  showArrows: carouselSettings.showArrows,
                  showIndicators: carouselSettings.showIndicators,
                  showProgress: carouselSettings.showProgress,
                  watermark: carouselSettings.watermark,
                }}
                brand="AutoFyon"
              />
            ) : (
              <div className="p-16 text-center text-neutral-500 text-sm">
                لا توجد شرائح نشطة حالياً. أضف شريحة جديدة أو فعّل شريحة من القائمة أدناه!
              </div>
            )}
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════
            3. SLIDES MANAGEMENT & CLIPPING STUDIO
        ════════════════════════════════════════════════════════════ */}
        <div className="bg-white/[0.02] border border-white/10 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg font-black flex items-center gap-2">
                <span>📑</span>
                <span>إدارة شرائح العرض والصور المرفوعة (Slides & Media Studio):</span>
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                ارفع صوراً مباشرة من جهازك (يتم تجهيز مجلد portal/carousel تلقائياً على السيرفر)، أو أضف فيديو يوتيوب، أو أعد الترتيب والتشغيل.
              </p>
            </div>
            <button
              onClick={handleStartAddSlide}
              className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold shadow-md transition active:scale-95 flex items-center gap-2"
            >
              <span>+ إضافة شريحة / رفع صورة من الجهاز</span>
            </button>
          </div>

          <div className="space-y-3">
            {slides.map((s, idx) => (
              <div
                key={s.id}
                className={`p-4 rounded-xl border transition flex flex-col md:flex-row items-start md:items-center justify-between gap-4 ${
                  s.active === false
                    ? 'border-white/5 bg-white/[0.005] opacity-55'
                    : 'border-white/10 bg-white/[0.01] hover:bg-white/[0.03]'
                }`}
              >
                {/* Media thumbnail / info */}
                <div className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-20 h-14 rounded-lg overflow-hidden bg-neutral-900 border border-white/10 flex items-center justify-center relative flex-shrink-0">
                    {s.media_type === 'youtube' || s.media_type === 'video' ? (
                      <span className="text-2xl text-red-500">▶️</span>
                    ) : s.media_type === 'embed' ? (
                      <span className="text-xl text-[#dfbe7e]" title={s.url}>✨</span>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={s.url} alt="" className="w-full h-full object-cover" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                          s.media_type === 'youtube' || s.media_type === 'video'
                            ? 'bg-red-500/20 text-red-400 border border-red-500/30'
                            : s.media_type === 'embed'
                              ? 'bg-[#c4a265]/20 text-[#dfbe7e] border border-[#c4a265]/30'
                              : 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                        }`}
                      >
                        {s.media_type === 'youtube' || s.media_type === 'video'
                          ? (s.media_type === 'youtube' ? '▶️ يوتيوب' : '🎥 فيديو')
                          : s.media_type === 'embed'
                            ? '✨ شريحة تفاعلية'
                            : '🖼️ صورة'}
                      </span>
                      {s.animation && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-neutral-300">
                          {s.animation}
                        </span>
                      )}
                      {s.holdMs && (
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 border border-white/10 text-neutral-300">
                          ⏱ {Math.round(s.holdMs / 1000)}s
                        </span>
                      )}
                      {s.active === false && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                          مخفية
                        </span>
                      )}
                      <h4 className="text-sm font-bold text-white truncate">{s.title_ar}</h4>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400 mt-1">
                      {s.caption_ar && <span className="truncate max-w-md">{s.caption_ar}</span>}
                      {s.storageKey && (
                        <span className="font-mono text-emerald-300/80 text-[10px]" dir="ltr">
                          📁 {s.storageKey}
                        </span>
                      )}
                      {s.media_type === 'youtube' && (
                        <span className="font-mono text-[#dfbe7e] bg-[#c4a265]/10 px-2 py-0.5 rounded text-[11px]">
                          ⏱️ التقليم: {s.startTime ?? 0} ثانية ➔ {s.endTime ?? 'نهاية الفيديو'} ثانية
                        </span>
                      )}
                      {s.cta_link && (
                        <span className="text-neutral-500 text-[11px]">
                          🔗 {s.cta_link}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Controls */}
                <div className="flex items-center gap-2 mr-auto md:mr-0 flex-shrink-0">
                  <button
                    onClick={() => handleToggleSlideActive(s.id)}
                    className={`px-2.5 py-2 rounded-lg text-[11px] font-bold ${
                      s.active === false
                        ? 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                        : 'bg-white/5 text-neutral-300 hover:bg-white/10'
                    }`}
                    title={s.active === false ? 'تفعيل الشريحة' : 'إخفاء الشريحة مؤقتاً'}
                  >
                    {s.active === false ? '👁️ إظهار' : '🙈 إخفاء'}
                  </button>
                  <button
                    onClick={() => handleEditSlide(s)}
                    className="p-2 rounded-lg bg-[#c4a265]/10 hover:bg-[#c4a265]/20 text-[#dfbe7e] text-xs"
                    title="تعديل الشريحة"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => handleDuplicateSlide(s)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs"
                    title="تكرار الشريحة"
                  >
                    📄
                  </button>
                  <button
                    onClick={() => handleMoveSlide(idx, -1)}
                    disabled={idx === 0}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs disabled:opacity-30"
                    title="تحريك لأعلى"
                  >
                    ⬆️
                  </button>
                  <button
                    onClick={() => handleMoveSlide(idx, 1)}
                    disabled={idx === slides.length - 1}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-xs disabled:opacity-30"
                    title="تحريك لأسفل"
                  >
                    ⬇️
                  </button>
                  <button
                    onClick={() => void handleDeleteSlide(s)}
                    className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 text-xs"
                    title="حذف الشريحة"
                  >
                    🗑️
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* ════════════════════════════════════════════════════════════
            4. AUTOMATED NEWS KEYWORDS, PERIOD & SCHEDULED QUEUE STUDIO
        ════════════════════════════════════════════════════════════ */}
        <div className="bg-white/[0.02] border border-[#c4a265]/25 rounded-2xl p-6 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
            <div>
              <h2 className="text-lg font-black flex items-center gap-2 text-[#dfbe7e]">
                <span>📰</span>
                <span>نظام الأخبار التلقائية والكلمات المفتاحية وقائمة الجدولة</span>
              </h2>
              <p className="text-xs text-neutral-400 mt-1">
                حدد الكلمات المفتاحية والفترة الزمنية المطلوبة لجلب وجدولة أخبار السيارات تلقائياً إلى السلايدر وشريط الأخبار، مع رفع صورة خلفية مخصصة.
              </p>
              {autoNewsSettings.lastRefreshedAt && (
                <p className="text-[11px] text-emerald-300/80 mt-1" dir="ltr">
                  Last refreshed: {new Date(autoNewsSettings.lastRefreshedAt).toLocaleString()}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => void handleRefreshAutomatedNews()}
              disabled={refreshingNews || loading}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black shadow-lg disabled:opacity-50"
            >
              {refreshingNews ? 'جاري الجلب والجدولة...' : '🔄 جلب وجدولة الأخبار وتحديث النشرة الآن'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
            <div className="space-y-4">
              <div>
                <label className="block text-neutral-300 mb-1.5 font-bold">
                  الكلمات المفتاحية والمواضيع المطلوبة للأخبار (افصل بفاصلة أو سطر جديد):
                </label>
                <textarea
                  rows={3}
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="BYD, Zeekr, EREV, Chery, MG, تجميع محلي, أسعار السيارات"
                  className="w-full bg-white/5 border border-white/15 rounded-xl p-2.5 text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1 font-bold">الفترة الزمنية (أيام):</label>
                  <select
                    value={autoNewsSettings.lookbackDays}
                    onChange={(e) => setAutoNewsSettings((s) => ({ ...s, lookbackDays: Number(e.target.value) }))}
                    className="w-full bg-[#0b1017] border border-white/15 rounded-xl p-2.5 text-white"
                  >
                    <option value={1}>آخر 24 ساعة</option>
                    <option value={3}>آخر 3 أيام</option>
                    <option value={7}>آخر 7 أيام</option>
                    <option value={14}>آخر 14 يوم</option>
                    <option value={30}>آخر 30 يوم</option>
                    <option value={60}>آخر 60 يوم</option>
                    <option value={90}>آخر 90 يوم</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1 font-bold">حالة الأخبار المجلوبة:</label>
                  <select
                    value={autoNewsSettings.autoQueueStatus}
                    onChange={(e) => setAutoNewsSettings((s) => ({
                      ...s,
                      autoQueueStatus: e.target.value as AutoNewsSettings['autoQueueStatus'],
                    }))}
                    className="w-full bg-[#0b1017] border border-white/15 rounded-xl p-2.5 text-white"
                  >
                    <option value="scheduled">مجدولة تلقائياً (Scheduled)</option>
                    <option value="draft">مسودة للمراجعة (Draft)</option>
                    <option value="published">نشر فوري (Published)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1 font-bold">الفاصل الزمني للجدولة:</label>
                  <select
                    value={autoNewsSettings.scheduleSpacingHours}
                    onChange={(e) => setAutoNewsSettings((s) => ({ ...s, scheduleSpacingHours: Number(e.target.value) }))}
                    className="w-full bg-[#0b1017] border border-white/15 rounded-xl p-2.5 text-white"
                  >
                    <option value={2}>كل ساعتين</option>
                    <option value={6}>كل 6 ساعات</option>
                    <option value={12}>كل 12 ساعة</option>
                    <option value={24}>كل 24 ساعة (يومياً)</option>
                    <option value={48}>كل 48 ساعة</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-neutral-400 mb-1 font-bold">
                  روابط خلاصات RSS إضافية اختيارية (HTTPS — رابط في كل سطر):
                </label>
                <textarea
                  rows={2}
                  value={rssText}
                  onChange={(e) => setRssText(e.target.value)}
                  placeholder="https://example.com/automotive-rss.xml"
                  dir="ltr"
                  className="w-full bg-white/5 border border-white/15 rounded-xl p-2.5 text-white"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-white/10 bg-black/30 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-bold text-neutral-200">🖼️ خلفية شرائح الأخبار التلقائية:</span>
                  <label className="cursor-pointer px-3.5 py-1.5 rounded-lg bg-[#c4a265] text-black font-bold hover:brightness-110">
                    {uploadingNewsBg ? 'جاري الرفع...' : '📁 رفع خلفية من الجهاز'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploadingNewsBg}
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleNewsBackgroundUpload(f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
                <input
                  type="text"
                  value={autoNewsSettings.defaultNewsBackgroundUrl}
                  onChange={(e) => setAutoNewsSettings((s) => ({ ...s, defaultNewsBackgroundUrl: e.target.value }))}
                  dir="ltr"
                  className="w-full bg-white/5 border border-white/10 rounded-lg p-2 text-white"
                />
                {autoNewsSettings.defaultNewsBackgroundUrl && (
                  <div className="h-24 w-48 rounded-lg overflow-hidden border border-white/15 bg-black">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={autoNewsSettings.defaultNewsBackgroundUrl} alt="" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-neutral-300">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoNewsSettings.includeBlogCarouselSlides}
                    onChange={(e) => setAutoNewsSettings((s) => ({ ...s, includeBlogCarouselSlides: e.target.checked }))}
                  />
                  <span>دمج أخبار غرفة الأخبار المميزة في السلايدر</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoNewsSettings.includeMarketPulseSlides}
                    onChange={(e) => setAutoNewsSettings((s) => ({ ...s, includeMarketPulseSlides: e.target.checked }))}
                  />
                  <span>توليد شرائح نبض السوق والعلامات الصاعدة</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoNewsSettings.autoSyncNewsRibbon}
                    onChange={(e) => setAutoNewsSettings((s) => ({ ...s, autoSyncNewsRibbon: e.target.checked }))}
                  />
                  <span>تغذية شريط الأخبار المتحرك تلقائياً</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoNewsSettings.enableExternalNewsFetch}
                    onChange={(e) => setAutoNewsSettings((s) => ({ ...s, enableExternalNewsFetch: e.target.checked }))}
                  />
                  <span>تفعيل الجلب الخارجي بالكلمات المفتاحية</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoNewsSettings.featureHarvestedInCarousel}
                    onChange={(e) => setAutoNewsSettings((s) => ({ ...s, featureHarvestedInCarousel: e.target.checked }))}
                  />
                  <span>تثبيت الأخبار المجدولة بالسلايدر عند النشر</span>
                </label>
                <div className="flex items-center gap-2">
                  <span>حد الشرائح التلقائية:</span>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={autoNewsSettings.maxAutoSlides}
                    onChange={(e) => setAutoNewsSettings((s) => ({ ...s, maxAutoSlides: Number(e.target.value) || 4 }))}
                    className="w-16 bg-white/5 border border-white/15 rounded-lg px-2 py-1 text-white"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Scheduled & Queued News List */}
          <div className="pt-5 border-t border-white/10 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-black text-white">
                📅 قائمة الأخبار المجدولة وقيد المراجعة ({scheduledQueue.length})
              </h3>
              <Link href="/admin/platform/blog" className="text-xs text-[#dfbe7e] hover:underline font-bold">
                فتح غرفة تحرير الأخبار الكاملة ↗
              </Link>
            </div>

            {scheduledQueue.length === 0 ? (
              <p className="text-xs text-neutral-500 p-4 rounded-xl border border-dashed border-white/10 text-center">
                لا توجد أخبار مجدولة أو مسودات حالياً. اضغط «جلب وجدولة الأخبار» أعلاه لجلب أحدث أخبار كلماتك المفتاحية.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {scheduledQueue.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl border border-white/10 bg-black/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-11 rounded-lg overflow-hidden border border-white/10 bg-neutral-900 flex-shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={item.featured_image_url || autoNewsSettings.defaultNewsBackgroundUrl}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.status === 'scheduled'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-white/10 text-neutral-300'
                          }`}>
                            {item.status === 'scheduled' ? '⏰ مجدولة' : '📝 مسودة'}
                          </span>
                          {item.featured_in_home_carousel === 1 && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#c4a265]/20 text-[#dfbe7e]">
                              🎬 في السلايدر
                            </span>
                          )}
                          <span className="font-bold text-white truncate max-w-md">
                            {item.title_ar || item.title}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-3 text-[11px] text-neutral-400 mt-1">
                          {item.published_at && (
                            <span dir="ltr">
                              🗓️ {new Date(item.published_at).toLocaleString()}
                            </span>
                          )}
                          {item.source_name && <span>المصدر: {item.source_name}</span>}
                          {item.meta_keywords && <span className="text-emerald-300/80">🏷️ {item.meta_keywords}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                      <label className="cursor-pointer px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px]">
                        🖼️ تغيير الخلفية
                        <input
                          type="file"
                          accept="image/*"
                          disabled={uploadingNewsBg}
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleNewsBackgroundUpload(f, item.id);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => void handleQueueAction(item.id, {
                          featured_in_home_carousel: item.featured_in_home_carousel !== 1,
                        })}
                        className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px]"
                      >
                        {item.featured_in_home_carousel === 1 ? 'إزالة من السلايدر' : 'إدراج بالسلايدر'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleQueueAction(item.id, { status: 'published' })}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-600/80 hover:bg-emerald-500 text-white font-bold text-[11px]"
                      >
                        🚀 نشر الآن
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteQueuedNews(item.id)}
                        className="px-2 py-1.5 rounded-lg bg-red-500/15 hover:bg-red-500/25 text-red-300 text-[11px]"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════
          ADD / EDIT SLIDE MODAL
      ════════════════════════════════════════════════════════════ */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0f141c] border border-white/20 rounded-2xl max-w-2xl w-full p-6 shadow-2xl text-right my-8">
            <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5">
              <h3 className="font-bold text-base text-white">
                {editingSlideId ? 'تعديل الشريحة المتقدمة' : 'إضافة شريحة وسائط جديدة إلى السلايدر'}
              </h3>
              <button
                onClick={() => {
                  setShowAddModal(false);
                  resetSlideForm();
                }}
                className="text-neutral-400 hover:text-white text-lg"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveSlide} className="space-y-4 text-xs">
              <div>
                <label className="block text-neutral-400 mb-1.5 font-bold">نوع الوسائط:</label>
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="mediaType"
                      checked={newMediaType === 'image'}
                      onChange={() => setNewMediaType('image')}
                    />
                    <span>🖼️ صورة (رفع من الجهاز أو رابط)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="mediaType"
                      checked={newMediaType === 'youtube'}
                      onChange={() => setNewMediaType('youtube')}
                    />
                    <span>▶️ فيديو يوتيوب</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="mediaType"
                      checked={newMediaType === 'video'}
                      onChange={() => setNewMediaType('video')}
                    />
                    <span>🎥 فيديو مباشر (MP4)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="mediaType"
                      checked={newMediaType === 'embed'}
                      onChange={() => {
                        setNewMediaType('embed');
                        if (!newUrl) setNewUrl('/slides/autonegypt-gold-reveal.html');
                      }}
                    />
                    <span>✨ شريحة HTML تفاعلية</span>
                  </label>
                </div>
              </div>

              {/* Device Upload Box for Images */}
              {newMediaType === 'image' && (
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void handleDeviceUpload(file);
                  }}
                  className={`p-4 rounded-xl border-2 border-dashed transition text-center space-y-2 ${
                    dragOver
                      ? 'border-[#dfbe7e] bg-[#dfbe7e]/10'
                      : 'border-white/15 bg-white/[0.02] hover:border-white/30'
                  }`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleDeviceUpload(file);
                      e.target.value = '';
                    }}
                  />
                  <div className="flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      disabled={uploadingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#dfbe7e] to-[#c4a265] text-black font-bold hover:brightness-110 disabled:opacity-50"
                    >
                      {uploadingImage ? 'جاري الضغط والرفع وتجهيز المسار...' : '📁 رفع صورة من الجهاز'}
                    </button>
                    <span className="text-[11px] text-neutral-400">
                      أو اسحب وأفلت الصورة هنا (يتم الضغط تلقائياً وحفظها في مجلد portal/carousel على السيرفر)
                    </span>
                  </div>
                  {uploadedFolder && (
                    <div className="text-[11px] text-emerald-300 font-mono" dir="ltr">
                      ✓ Server Location Ready: {uploadedFolder}
                    </div>
                  )}
                  {newUrl && (
                    <div className="mt-2 h-24 w-44 mx-auto rounded-lg overflow-hidden border border-white/15 bg-black">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={newUrl} alt="" className="w-full h-full object-cover" />
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-neutral-400 mb-1 font-bold">
                  {newMediaType === 'youtube'
                    ? 'رابط فيديو اليوتيوب:'
                    : newMediaType === 'embed'
                      ? 'مسار أو رابط الشريحة التفاعلية (/slides/...):'
                      : newMediaType === 'video'
                        ? 'رابط ملف الفيديو (MP4):'
                        : 'مسار / رابط الصورة على السيرفر (يُملأ تلقائياً عند الرفع):'}
                </label>
                <input
                  type="text"
                  placeholder={
                    newMediaType === 'youtube'
                      ? 'https://www.youtube.com/watch?v=...'
                      : newMediaType === 'embed'
                        ? '/slides/autonegypt-gold-reveal.html'
                        : newMediaType === 'video'
                          ? 'https://.../video.mp4'
                          : '/api/media/portal/carousel/... أو https://...'
                  }
                  value={newUrl}
                  onChange={(e) => {
                    setNewUrl(e.target.value);
                    if (!e.target.value.startsWith('/api/media/') && !e.target.value.startsWith('/uploads/')) {
                      setNewStorageKey(undefined);
                    }
                  }}
                  required
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-white"
                  dir="ltr"
                />
              </div>

              {newMediaType === 'youtube' && (
                <div className="bg-red-500/5 border border-red-500/20 p-3 rounded-xl space-y-2">
                  <div className="font-bold text-red-400">⏱️ تحديد مقطع المشاهدة (التقليم الزمني):</div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-neutral-400 block mb-1">وقت البداية (ثواني أو 0:15):</label>
                      <input
                        type="text"
                        placeholder="0:10"
                        value={newStart}
                        onChange={(e) => setNewStart(e.target.value)}
                        className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white"
                      />
                    </div>
                    <div>
                      <label className="text-neutral-400 block mb-1">وقت النهاية (ثواني أو 0:45):</label>
                      <input
                        type="text"
                        placeholder="0:40"
                        value={newEnd}
                        onChange={(e) => setNewEnd(e.target.value)}
                        className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-white"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Per-slide motion & framing studio */}
              <div className="bg-white/[0.02] border border-white/10 p-3.5 rounded-xl space-y-3">
                <div className="font-bold text-[#dfbe7e]">🎛️ إعدادات الحركة والإطار والمدة لهذه الشريحة:</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-neutral-400 block mb-1">الحركة (Animation):</label>
                    <select
                      value={newAnimation}
                      onChange={(e) => setNewAnimation(e.target.value as CarouselSlideAnimation)}
                      className="w-full bg-[#0b1017] border border-white/15 rounded-lg p-2 text-white"
                    >
                      <option value="kenburns">Ken Burns (حركة سينمائية)</option>
                      <option value="fade">Fade (تلاشي)</option>
                      <option value="zoom">Zoom (تكبير ناعم)</option>
                      <option value="slide">Slide (انزلاق)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-neutral-400 block mb-1">احتواء الصورة (Fit):</label>
                    <select
                      value={newImageFit}
                      onChange={(e) => setNewImageFit(e.target.value as 'cover' | 'contain')}
                      className="w-full bg-[#0b1017] border border-white/15 rounded-lg p-2 text-white"
                    >
                      <option value="cover">Cover (ملء الإطار)</option>
                      <option value="contain">Contain (كاملة بدون قص)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-neutral-400 block mb-1">الموضع (Position):</label>
                    <select
                      value={newImagePosition}
                      onChange={(e) => setNewImagePosition(e.target.value as 'center' | 'top' | 'bottom')}
                      className="w-full bg-[#0b1017] border border-white/15 rounded-lg p-2 text-white"
                    >
                      <option value="center">Center (وسط)</option>
                      <option value="top">Top (أعلى)</option>
                      <option value="bottom">Bottom (أسفل)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-neutral-400 block mb-1">مدة الشريحة (ثواني):</label>
                    <input
                      type="number"
                      min={2}
                      max={60}
                      placeholder="افتراضي"
                      value={newHoldSeconds}
                      onChange={(e) => setNewHoldSeconds(e.target.value)}
                      className="w-full bg-black/50 border border-white/15 rounded-lg p-2 text-white"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                  <div>
                    <label className="text-neutral-400 block mb-1">خلفية النص (Caption Box):</label>
                    <select
                      value={newCaptionBg}
                      onChange={(e) => setNewCaptionBg(e.target.value as 'transparent' | 'glass' | 'solid')}
                      className="w-full bg-[#0b1017] border border-white/15 rounded-lg p-2 text-white"
                    >
                      <option value="transparent">شفاف على التدرج</option>
                      <option value="glass">زجاجي (Glass Blur)</option>
                      <option value="solid">داكن صلب (Solid)</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-neutral-400 block mb-1">تعتيم الخلفية ({Math.round(newOverlayOpacity * 100)}%):</label>
                    <input
                      type="range"
                      min={0}
                      max={0.9}
                      step={0.05}
                      value={newOverlayOpacity}
                      onChange={(e) => setNewOverlayOpacity(Number(e.target.value))}
                      className="w-full accent-[#dfbe7e] mt-1"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5 pt-2">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newDisplayMode === 'text_only'}
                        onChange={(e) => setNewDisplayMode(e.target.checked ? 'text_only' : 'media')}
                      />
                      <span>عرض نصي فقط بدون صورة</span>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newActive}
                        onChange={(e) => setNewActive(e.target.checked)}
                      />
                      <span>الشريحة نشطة للعرض</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1 font-bold">وسم العرض الترويجي (Badge عربي):</label>
                  <input
                    type="text"
                    placeholder="مثال: 🔥 عرض حصري أو 👑 سيارة الأسبوع"
                    value={newBadgeAr}
                    onChange={(e) => setNewBadgeAr(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1 font-bold">وسم العرض (Badge إنجليزي):</label>
                  <input
                    type="text"
                    placeholder="e.g. 🔥 Exclusive Offer"
                    value={newBadgeEn}
                    onChange={(e) => setNewBadgeEn(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-white"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1 font-bold">العنوان الرئيسي (عربي):</label>
                  <input
                    type="text"
                    placeholder="مثال: بي إم دبليو الفئة السابعة"
                    value={newTitleAr}
                    onChange={(e) => setNewTitleAr(e.target.value)}
                    required
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1 font-bold">العنوان (إنجليزي):</label>
                  <input
                    type="text"
                    placeholder="e.g. BMW 7 Series"
                    value={newTitleEn}
                    onChange={(e) => setNewTitleEn(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-white"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1 font-bold">الوصف الترويجي (عربي):</label>
                  <input
                    type="text"
                    placeholder="مثال: تسليم فوري وتسهيلات بنكية كبرى"
                    value={newCaptionAr}
                    onChange={(e) => setNewCaptionAr(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1 font-bold">Description (English):</label>
                  <input
                    type="text"
                    placeholder="Immediate delivery & flexible bank plans"
                    value={newCaptionEn}
                    onChange={(e) => setNewCaptionEn(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-white"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-neutral-400 mb-1 font-bold">نص الزر (عربي):</label>
                  <input
                    type="text"
                    placeholder="استكشف الموديل"
                    value={newCtaTextAr}
                    onChange={(e) => setNewCtaTextAr(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-white"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1 font-bold">Button Label (English):</label>
                  <input
                    type="text"
                    placeholder="Explore Model"
                    value={newCtaTextEn}
                    onChange={(e) => setNewCtaTextEn(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-white"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-neutral-400 mb-1 font-bold">رابط الزر (URL):</label>
                  <input
                    type="text"
                    placeholder="/bmw أو /cars"
                    value={newCtaLink}
                    onChange={(e) => setNewCtaLink(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-xl p-2.5 text-white"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddModal(false);
                    resetSlideForm();
                  }}
                  className="px-4 py-2 rounded-xl border border-white/20 text-neutral-300 hover:bg-white/5"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={uploadingImage}
                  className="px-6 py-2 rounded-xl bg-gradient-to-r from-[#dfbe7e] to-[#c4a265] text-black font-bold shadow-lg disabled:opacity-50"
                >
                  {editingSlideId ? 'حفظ تعديلات الشريحة' : '+ إضافة الشريحة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showReelExporter && (
        <CarouselReelExporterModal
          open={showReelExporter}
          onClose={() => setShowReelExporter(false)}
          slides={previewSlides}
          locale="ar"
          brand={resolvePortalBrand().nameEn}
          watermark={normalizePortalWatermark(carouselSettings.watermark, resolvePortalBrand())}
        />
      )}
    </div>
  );
}
