import { useState, useEffect, useMemo } from 'react';
import JSZip from 'jszip';
import { useAuth } from '../context/AuthContext';
import { fetchApi } from '../lib/apiClient';
import { CatalogueUploadModal } from '../components/studio/CatalogueUploadModal';
import { Button } from '../components/ui/Button';
import { Switch } from '../components/ui/Switch';
import type { CatalogueParsedData } from '../types';
import {
  Sparkles,
  Download,
  Check,
  Copy,
  UploadCloud,
  RotateCw,
  Loader2,
  AlertCircle,
  Image as ImageIcon,
} from 'lucide-react';

type SocialPlatformId = 'meta' | 'youtube' | 'tiktok';
type VariantConcept = 'hero_benefit' | 'lifestyle' | 'feature_spotlight';

interface FormatSpec {
  id: string;
  platform: SocialPlatformId;
  shortName: string;
  name: string;
  aspect: string;
  width: number;
  height: number;
  defaultSelected: boolean;
}

interface SocialPosterCard {
  id: string;
  formatId: string;
  platform: SocialPlatformId;
  shortName: string;
  name: string;
  aspect: string;
  width: number;
  height: number;
  concept: VariantConcept;
  conceptLabel: string;
  status: 'idle' | 'pending' | 'done' | 'failed';
  approved: boolean;
  selectedForRegen: boolean;
  imageUrl?: string;
  b64_json?: string;
  version: number;
  error?: string;
}

const FORMAT_SPECS: FormatSpec[] = [
  // Meta (Instagram, Facebook & WhatsApp share identical specs)
  {
    id: 'meta_feed_4x5',
    platform: 'meta',
    shortName: 'Feed',
    name: 'Feed Post',
    aspect: '4:5',
    width: 1080,
    height: 1350,
    defaultSelected: true,
  },
  {
    id: 'meta_story_9x16',
    platform: 'meta',
    shortName: 'Story',
    name: 'Story / Reel',
    aspect: '9:16',
    width: 1080,
    height: 1920,
    defaultSelected: true,
  },
  {
    id: 'meta_square_1x1',
    platform: 'meta',
    shortName: 'Square',
    name: 'Square Post',
    aspect: '1:1',
    width: 1080,
    height: 1080,
    defaultSelected: true,
  },
  {
    id: 'meta_landscape_191',
    platform: 'meta',
    shortName: 'Link',
    name: 'Link Post',
    aspect: '1.91:1',
    width: 1200,
    height: 628,
    defaultSelected: false,
  },
  // YouTube
  {
    id: 'yt_thumbnail_16x9',
    platform: 'youtube',
    shortName: 'Thumb',
    name: 'Video Thumbnail',
    aspect: '16:9',
    width: 1280,
    height: 720,
    defaultSelected: true,
  },
  {
    id: 'yt_shorts_9x16',
    platform: 'youtube',
    shortName: 'Shorts',
    name: 'Shorts Cover',
    aspect: '9:16',
    width: 1080,
    height: 1920,
    defaultSelected: true,
  },
  {
    id: 'yt_community_1x1',
    platform: 'youtube',
    shortName: 'Post',
    name: 'Community Post',
    aspect: '1:1',
    width: 1080,
    height: 1080,
    defaultSelected: true,
  },
  // TikTok
  {
    id: 'tt_cover_9x16',
    platform: 'tiktok',
    shortName: 'Cover',
    name: 'Video Cover',
    aspect: '9:16',
    width: 1080,
    height: 1920,
    defaultSelected: true,
  },
  {
    id: 'tt_portrait_4x5',
    platform: 'tiktok',
    shortName: 'Portrait',
    name: 'Portrait Post',
    aspect: '4:5',
    width: 1080,
    height: 1350,
    defaultSelected: true,
  },
  {
    id: 'tt_square_1x1',
    platform: 'tiktok',
    shortName: 'Square',
    name: 'Square Promo',
    aspect: '1:1',
    width: 1080,
    height: 1080,
    defaultSelected: true,
  },
];

const CONCEPT_CYCLE: Array<{ id: VariantConcept; label: string }> = [
  { id: 'hero_benefit', label: 'Hero' },
  { id: 'lifestyle', label: 'Lifestyle' },
  { id: 'feature_spotlight', label: 'Features' },
];

const PLATFORM_LABELS: Record<SocialPlatformId, string> = {
  meta: 'Meta',
  youtube: 'YouTube',
  tiktok: 'TikTok',
};

const STEP_NAMES = ['Catalogue', 'Sizes', 'Generate', 'Export'];

function getFrameStyle(aspect: string): React.CSSProperties {
  if (aspect === '9:16') return { height: 300, width: 169 };
  if (aspect === '4:5') return { height: 300, width: 240 };
  if (aspect === '1:1') return { height: 240, width: 240 };
  if (aspect === '16:9') return { height: 180, width: 320 };
  // 1.91:1
  return { height: 168, width: 320 };
}

function buildCardsForSelection(
  platform: SocialPlatformId,
  selectedFormatIds: string[],
  existingCards: SocialPosterCard[]
): SocialPosterCard[] {
  const chosenSpecs = FORMAT_SPECS.filter(
    (s) => s.platform === platform && selectedFormatIds.includes(s.id)
  );
  if (chosenSpecs.length === 0) return [];

  const desired: Array<{ spec: FormatSpec; concept: VariantConcept; conceptLabel: string; key: string }> = [];

  if (chosenSpecs.length === 1) {
    const spec = chosenSpecs[0];
    CONCEPT_CYCLE.forEach((c) => {
      desired.push({
        spec,
        concept: c.id,
        conceptLabel: c.label,
        key: `${spec.id}__${c.id}`,
      });
    });
  } else {
    chosenSpecs.forEach((spec, idx) => {
      const c = CONCEPT_CYCLE[idx % CONCEPT_CYCLE.length];
      desired.push({
        spec,
        concept: c.id,
        conceptLabel: c.label,
        key: `${spec.id}__${c.id}`,
      });
    });
  }

  return desired.map(({ spec, concept, conceptLabel, key }) => {
    const prev = existingCards.find((e) => e.id === key);
    if (prev) return prev;
    return {
      id: key,
      formatId: spec.id,
      platform: spec.platform,
      shortName: spec.shortName,
      name: spec.name,
      aspect: spec.aspect,
      width: spec.width,
      height: spec.height,
      concept,
      conceptLabel,
      status: 'idle',
      approved: false,
      selectedForRegen: false,
      version: 1,
    };
  });
}

async function resizeImageToExactBlob(
  src: string,
  targetW: number,
  targetH: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) return reject(new Error('Canvas unavailable'));

      const srcRatio = img.width / img.height;
      const targetRatio = targetW / targetH;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (srcRatio > targetRatio) {
        sw = img.height * targetRatio;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / targetRatio;
        sy = (img.height - sh) / 2;
      }

      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);

      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to encode image'));
        },
        'image/png',
        0.95
      );
    };
    img.onerror = () => reject(new Error('Failed to load poster image for export'));
    img.src = src;
  });
}

export function SocialStudio() {
  const { user } = useAuth();
  const [projectId] = useState(() => crypto.randomUUID());

  // Catalogue & product data
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [productName, setProductName] = useState('');
  const [modelNumber, setModelNumber] = useState('');
  const [tagline, setTagline] = useState('');
  const [colors, setColors] = useState('');
  const [fullFeatures, setFullFeatures] = useState<string[]>([]);
  const [, setCatalogueImage] = useState<{ previewUrl: string; fileName?: string }>({ previewUrl: '' });
  const [sourceImage, setSourceImage] = useState<{
    file: File | null;
    previewUrl: string;
    storagePath?: string;
  }>({ file: null, previewUrl: '' });

  // Platform & sizes
  const [socialPlatform, setSocialPlatform] = useState<SocialPlatformId>('meta');
  const [selectedFormatIds, setSelectedFormatIds] = useState<string[]>(
    FORMAT_SPECS.filter((s) => s.platform === 'meta' && s.defaultSelected).map((s) => s.id)
  );

  // Poster cards
  const [cards, setCards] = useState<SocialPosterCard[]>(() =>
    buildCardsForSelection(
      'meta',
      FORMAT_SPECS.filter((s) => s.platform === 'meta' && s.defaultSelected).map((s) => s.id),
      []
    )
  );

  // Creative copy
  const [headline, setHeadline] = useState('');
  const [supportingLine, setSupportingLine] = useState('');
  const [cta, setCta] = useState('');
  const [language, setLanguage] = useState<'en' | 'ar' | 'dual'>('en');

  // UI state
  const [showSafeAreas, setShowSafeAreas] = useState(false);
  const [regenNote, setRegenNote] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [toast, setToast] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);

  const showToast = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    setCards((prev) => buildCardsForSelection(socialPlatform, selectedFormatIds, prev));
  }, [socialPlatform, selectedFormatIds]);

  const platformFormats = useMemo(
    () => FORMAT_SPECS.filter((s) => s.platform === socialPlatform),
    [socialPlatform]
  );

  const doneCount = cards.filter((c) => c.status === 'done' && c.imageUrl).length;
  const selectedRegenCards = cards.filter((c) => c.selectedForRegen);
  const hasProduct = Boolean(sourceImage.previewUrl);

  // Step 1: Catalogue, Step 2: Sizes, Step 3: Generate, Step 4: Export
  const stepNumber = !hasProduct
    ? 1
    : isGenerating
    ? 3
    : doneCount === 0
    ? 2
    : 4;
  const stepLabel = STEP_NAMES[stepNumber - 1];

  const handleSelectPlatform = (next: SocialPlatformId) => {
    setSocialPlatform(next);
    const defaults = FORMAT_SPECS.filter((s) => s.platform === next && s.defaultSelected).map((s) => s.id);
    setSelectedFormatIds(defaults);
  };

  const handleToggleFormat = (formatId: string) => {
    setSelectedFormatIds((prev) => {
      if (prev.includes(formatId)) {
        if (prev.length === 1) {
          showToast('Keep at least 1 size selected.', 'err');
          return prev;
        }
        return prev.filter((id) => id !== formatId);
      }
      return [...prev, formatId];
    });
  };

  const handleCatalogueParsed = (data: CatalogueParsedData) => {
    setProductName(data.productName || '');
    setModelNumber(data.modelNumber || '');
    setTagline(data.tagline || '');
    setColors(data.colors || '');
    const specs = Array.isArray(data.fullFeatures) ? data.fullFeatures.filter(Boolean) : [];
    setFullFeatures(specs);
    // Strip brand name & model code so social poster headline reads like an editorial Instagram post
    const cleanTitle = (data.productName || '')
      .replace(/\bsanford\b/gi, '')
      .replace(/\b[A-Z]{2,4}\d{3,}[A-Z0-9]*\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
    setHeadline(cleanTitle || data.tagline || 'Featured Product');
    setSupportingLine(data.tagline || specs.slice(0, 2).join(' · ') || '');
    setCta('');
    showToast(`Loaded ${cleanTitle || data.productName || 'product'}`);
  };

  const generatePosterCard = async (card: SocialPosterCard, customInstructions?: string) => {
    setCards((prev) =>
      prev.map((c) =>
        c.id === card.id ? { ...c, status: 'pending', error: undefined } : c
      )
    );

    try {
      const res = await fetchApi('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          projectId,
          kind: 'social_poster',
          slot: 1,
          productName: productName.trim() || 'Sanford Product',
          modelNumber: modelNumber.trim(),
          brand: 'Sanford',
          tagline: tagline.trim(),
          fullFeatures,
          colors: colors.trim(),
          sourceImagePath: sourceImage.storagePath,
          sourceImageDataUrl: sourceImage.previewUrl.startsWith('data:')
            ? sourceImage.previewUrl
            : undefined,
          socialPlatform,
          formatName: card.name,
          aspectRatio: card.aspect,
          dimensionsLabel: `${card.width} × ${card.height} px`,
          headline: headline.trim() || productName.trim() || 'Sanford Product',
          supportingLine: supportingLine.trim(),
          cta: cta.trim(),
          variantConcept: card.concept,
          lang: language,
          customInstructions: customInstructions?.trim() || undefined,
          settings: {
            model: 'gpt-image-2.5-sunburst',
            quality: 'medium',
          },
        }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || `Generation failed (HTTP ${res.status})`);
      }

      const nextImg = data.b64_json
        ? `data:image/png;base64,${data.b64_json}`
        : data.imageUrl;

      setCards((prev) =>
        prev.map((c) =>
          c.id === card.id
            ? {
                ...c,
                status: 'done',
                imageUrl: nextImg,
                b64_json: data.b64_json,
                version: c.imageUrl ? c.version + 1 : 1,
                approved: false,
                selectedForRegen: false,
                error: undefined,
              }
            : c
        )
      );
    } catch (err: any) {
      setCards((prev) =>
        prev.map((c) =>
          c.id === card.id
            ? { ...c, status: 'failed', error: err.message || 'Failed to generate poster' }
            : c
        )
      );
      throw err;
    }
  };

  const handleGenerateAll = async () => {
    if (!hasProduct) {
      setIsUploadModalOpen(true);
      showToast('Drop a PDF or image catalogue first.', 'err');
      return;
    }
    if (cards.length === 0) {
      showToast('Select at least one size first.', 'err');
      return;
    }

    setIsGenerating(true);
    const results = await Promise.allSettled(cards.map((c) => generatePosterCard(c)));
    const failed = results.filter((r) => r.status === 'rejected').length;
    setIsGenerating(false);

    if (failed === 0) {
      showToast(`Generated ${cards.length} poster${cards.length === 1 ? '' : 's'}.`);
    } else {
      showToast(`${cards.length - failed} generated, ${failed} failed.`, 'err');
    }
  };

  const handleRegenerateSelected = async () => {
    if (!hasProduct) {
      setIsUploadModalOpen(true);
      showToast('Drop a PDF or image catalogue first.', 'err');
      return;
    }
    if (selectedRegenCards.length === 0) {
      showToast('Click posters to select them first.', 'err');
      return;
    }

    setIsGenerating(true);
    const note = regenNote.trim();
    const results = await Promise.allSettled(
      selectedRegenCards.map((c) => generatePosterCard(c, note || undefined))
    );
    const failed = results.filter((r) => r.status === 'rejected').length;
    setIsGenerating(false);
    setRegenNote('');

    if (failed === 0) {
      showToast(`Regenerated ${selectedRegenCards.length}.`);
    } else {
      showToast(`${selectedRegenCards.length - failed} regenerated, ${failed} failed.`, 'err');
    }
  };

  const handleToggleRegenSelect = (id: string) => {
    setCards((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, selectedForRegen: !c.selectedForRegen } : c
      )
    );
  };

  const handleDownloadZip = async () => {
    const ready = cards.filter((c) => c.imageUrl);
    if (ready.length === 0) return;
    setIsZipping(true);
    try {
      const zip = new JSZip();
      for (const card of ready) {
        const blob = await resizeImageToExactBlob(card.imageUrl!, card.width, card.height);
        const safeModel = (modelNumber || productName || 'sanford-product')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-');
        const filename = `${safeModel}-${socialPlatform}-${card.aspect.replace(/[:.]/g, 'x')}-${card.concept}-v${card.version}.png`;
        zip.file(filename, blob);
      }
      const content = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(content);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${(modelNumber || 'sanford').toLowerCase()}-${socialPlatform}-posters.zip`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Downloaded ${ready.length} poster${ready.length === 1 ? '' : 's'}.`);
    } catch (err: any) {
      showToast(err.message || 'Failed to build ZIP file.', 'err');
    } finally {
      setIsZipping(false);
    }
  };

  const captionText = `${headline || productName || 'Product headline'}${supportingLine ? `\n${supportingLine}` : ''}${cta ? `\n\n${cta}` : ''}\n\n#Sanford #SmartLiving #HomeEssentials`;

  const handleCopyCaption = () => {
    navigator.clipboard.writeText(captionText);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2000);
  };

  return (
    <div className="min-h-full flex flex-col bg-[var(--color-bg)] text-[var(--color-text)]" data-user-id={user?.id || ''}>
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-20 right-6 z-50 py-2.5 px-4 rounded-[12px] shadow-lg border text-[13px] font-semibold flex items-center gap-2 ${
            toast.type === 'err'
              ? 'border-[var(--color-primary)]/25 bg-[var(--color-blocked-bg)] text-[var(--color-blocked-text)]'
              : 'border-[var(--color-ok-text)]/20 bg-[var(--color-ok-bg)] text-[var(--color-ok-text)]'
          }`}
        >
          {toast.type === 'err' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <Check className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.text}</span>
        </div>
      )}

      {/* 1. Minimal Header */}
      <header className="px-4 sm:px-6 py-3.5 bg-[var(--color-surface)] border-b border-[var(--color-line)] flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading font-bold text-[22px] leading-tight text-[var(--color-text)] m-0">
          Social posters
        </h1>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((bar) => (
              <span
                key={bar}
                className="w-6 h-1 rounded-full transition-colors"
                style={{
                  backgroundColor: bar <= stepNumber ? 'var(--color-sidebar)' : 'var(--color-line)',
                }}
              />
            ))}
          </div>
          <span className="text-[13px] font-medium text-[var(--color-text-muted)] whitespace-nowrap">
            Step {stepNumber} of 4 · {stepLabel}
          </span>
        </div>

        <Button
          variant="primary"
          size="md"
          loading={isGenerating}
          onClick={handleGenerateAll}
          icon={<Sparkles className="w-[18px] h-[18px]" />}
        >
          Generate {cards.length} poster{cards.length === 1 ? '' : 's'}
        </Button>
      </header>

      {/* 2. Two-Column Layout */}
      <div className="flex-1 flex flex-col lg:flex-row min-w-0">
        {/* Left: 320px Setup Panel (white, right border, no card box or inner borders) */}
        <aside
          aria-label="Poster setup"
          className="w-full lg:w-[320px] shrink-0 bg-[var(--color-surface)] lg:border-r border-b lg:border-b-0 border-[var(--color-line)] p-5 flex flex-col gap-6"
        >
          {/* Catalogue */}
          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold text-[var(--color-text-muted)]">
              Catalogue
            </span>
            <button
              type="button"
              onClick={() => setIsUploadModalOpen(true)}
              className="w-full min-h-[72px] p-3 rounded-[12px] border border-dashed border-[var(--color-line-strong)] hover:border-[var(--color-sidebar)] bg-[var(--color-bg)] flex items-center justify-center gap-2.5 text-[13px] font-medium text-[var(--color-text)] cursor-pointer transition-colors"
            >
              {hasProduct ? (
                <>
                  <img
                    src={sourceImage.previewUrl}
                    alt={productName || 'Product'}
                    className="w-10 h-10 rounded-[8px] object-contain bg-white border border-[var(--color-line)] shrink-0 p-0.5"
                  />
                  <span className="truncate font-semibold">{productName || 'Product loaded'}</span>
                </>
              ) : (
                <>
                  <UploadCloud className="w-[18px] h-[18px] text-[var(--color-text-muted)] shrink-0" />
                  <span>Drop PDF or image</span>
                </>
              )}
            </button>
          </div>

          {/* Platform */}
          <div className="flex flex-col gap-2">
            <span className="text-[12px] font-semibold text-[var(--color-text-muted)]">
              Platform
            </span>
            <div
              role="radiogroup"
              aria-label="Platform"
              className="grid grid-cols-3 gap-1 p-1 rounded-[12px] bg-[var(--color-surface-alt)]"
            >
              {(['meta', 'youtube', 'tiktok'] as SocialPlatformId[]).map((pid) => {
                const active = socialPlatform === pid;
                return (
                  <button
                    key={pid}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => handleSelectPlatform(pid)}
                    className={`min-h-[44px] h-11 rounded-[10px] text-[13px] transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--color-surface)] text-[var(--color-text)] font-semibold shadow-2xs'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)] font-medium'
                    }`}
                  >
                    {PLATFORM_LABELS[pid]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sizes (2×2 toggle tiles, no checkboxes) */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-semibold text-[var(--color-text-muted)]">Sizes</span>
              <span className="font-medium text-[var(--color-text-muted)]">
                {selectedFormatIds.length} selected
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {platformFormats.map((f) => {
                const selected = selectedFormatIds.includes(f.id);
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => handleToggleFormat(f.id)}
                    className={`min-h-[56px] p-2.5 rounded-[12px] text-left flex flex-col justify-center gap-0.5 cursor-pointer transition-colors ${
                      selected
                        ? 'border-[1.5px] border-[var(--color-sidebar)] bg-[var(--color-surface)] text-[var(--color-text)]'
                        : 'border border-[var(--color-line)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:border-[var(--color-line-strong)]'
                    }`}
                  >
                    <span className="text-[13px] font-semibold leading-tight whitespace-nowrap">
                      {f.shortName} <span className={selected ? 'text-[var(--color-text-muted)] font-medium' : 'font-normal'}>{f.aspect}</span>
                    </span>
                    <span className="text-[12px] leading-tight text-[var(--color-text-muted)] whitespace-nowrap">
                      {f.width}×{f.height}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Copy */}
          <div className="flex flex-col gap-3">
            <span className="text-[12px] font-semibold text-[var(--color-text-muted)]">
              Copy
            </span>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] text-[var(--color-text-muted)]">Headline</span>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="4L Digital Air Fryer"
                className="min-h-[44px] h-11 px-3 rounded-[12px] border border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[14px] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)]/70"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] text-[var(--color-text-muted)]">Supporting line</span>
              <input
                type="text"
                value={supportingLine}
                onChange={(e) => setSupportingLine(e.target.value)}
                placeholder="1400W · 10 Modes · 60-Min Timer"
                className="min-h-[44px] h-11 px-3 rounded-[12px] border border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[14px] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)]/70"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-[12px] text-[var(--color-text-muted)]">Tag (optional)</span>
              <input
                type="text"
                value={cta}
                onChange={(e) => setCta(e.target.value)}
                placeholder="No button — plain text only"
                className="min-h-[44px] h-11 px-3 rounded-[12px] border border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[14px] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)]/70"
              />
            </label>

            <div className="grid grid-cols-3 gap-2 pt-1" role="radiogroup" aria-label="Language">
              {[
                { id: 'en' as const, label: 'EN' },
                { id: 'ar' as const, label: 'AR' },
                { id: 'dual' as const, label: 'EN + AR' },
              ].map((l) => {
                const active = language === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setLanguage(l.id)}
                    className={`min-h-[44px] h-11 rounded-full text-[13px] font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-[var(--color-sidebar)] text-white'
                        : 'bg-[var(--color-surface-alt)] text-[var(--color-text)] hover:bg-[var(--color-line)]'
                    }`}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right: Posters Area */}
        <main className="flex-1 min-w-0 p-5 sm:p-8 flex flex-col gap-6">
          {/* Top Row */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-[14px] font-medium text-[var(--color-text)]">
              <strong>{cards.length}</strong> poster{cards.length === 1 ? '' : 's'} ·{' '}
              <span className="text-[var(--color-text-muted)]">{doneCount} generated</span>
            </span>

            <div className="min-h-[44px] flex items-center gap-3">
              <Switch
                checked={showSafeAreas}
                onChange={setShowSafeAreas}
                label="Safe zones"
              />
            </div>
          </div>

          {/* Posters Row (True Aspect Ratio Frames) */}
          <div className="flex flex-wrap gap-6 items-start">
            {cards.map((card) => {
              const selected = card.selectedForRegen;
              const frameStyle = getFrameStyle(card.aspect);
              const isVertical = card.aspect === '9:16';
              const fontLabel = language === 'ar' ? 'Arabic sans' : language === 'dual' ? 'Sharp Sans + Arabic' : 'Sharp Sans';
              const tooltip = `${PLATFORM_LABELS[card.platform]} · ${card.name} · ${card.width}×${card.height} px (${card.aspect}) · ${fontLabel}`;

              return (
                <div key={card.id} className="flex flex-col gap-2 max-w-full">
                  <button
                    type="button"
                    onClick={() => handleToggleRegenSelect(card.id)}
                    aria-pressed={selected}
                    title={tooltip}
                    style={frameStyle}
                    className={`relative rounded-[16px] overflow-hidden bg-[var(--color-surface)] flex items-center justify-center cursor-pointer transition-all max-w-full ${
                      selected
                        ? 'border-2 border-[var(--color-sidebar)] shadow-sm'
                        : 'border border-[var(--color-line)] hover:border-[var(--color-line-strong)] card-lift'
                    }`}
                  >
                    {card.imageUrl ? (
                      <img
                        src={card.imageUrl}
                        alt={card.name}
                        className="w-full h-full object-cover"
                      />
                    ) : card.status === 'pending' ? (
                      <div className="flex flex-col items-center gap-2 text-[var(--color-text-muted)] p-4">
                        <Loader2 className="w-6 h-6 animate-spin text-[var(--color-sidebar)]" />
                      </div>
                    ) : card.status === 'failed' ? (
                      <div className="flex flex-col items-center gap-1.5 text-[var(--color-blocked-text)] p-4 text-center">
                        <AlertCircle className="w-5 h-5" />
                        <span className="text-[12px] font-semibold">Failed</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-2 text-[var(--color-text-muted)] p-4 text-center">
                        <ImageIcon className="w-6 h-6" aria-hidden="true" />
                        <span className="text-[13px] font-medium text-[var(--color-text)]">
                          {card.shortName}
                        </span>
                      </div>
                    )}

                    {/* Safe zone overlay: thin 1px dashed gold inner rectangle */}
                    {showSafeAreas && (
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute rounded-[8px] border border-dashed border-[#E9C46A] ${
                          isVertical
                            ? 'inset-x-3 top-[14%] bottom-[22%]'
                            : 'inset-4'
                        }`}
                      />
                    )}

                    {/* Corner check mark when selected */}
                    {selected && (
                      <span
                        aria-hidden="true"
                        className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[var(--color-sidebar)] text-white flex items-center justify-center shadow-sm"
                      >
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      </span>
                    )}
                  </button>

                  <div className="flex items-center gap-1.5 text-[14px] leading-tight">
                    <span className="font-semibold text-[var(--color-text)]">{card.shortName}</span>
                    <span className="text-[var(--color-text-muted)]">{card.aspect}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 5. Two Small Cards Side by Side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 max-w-4xl">
            {/* Caption */}
            <div className="p-4 rounded-[16px] bg-[var(--color-surface)] border border-[var(--color-line)] flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[14px] font-heading font-bold text-[var(--color-text)]">
                  Caption
                </span>
                <button
                  type="button"
                  onClick={handleCopyCaption}
                  className="min-h-[44px] px-3 rounded-[10px] border border-[var(--color-line-strong)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-alt)] text-[13px] font-semibold text-[var(--color-text)] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedCaption ? (
                    <Check className="w-4 h-4 text-[var(--color-ok-text)]" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                  <span>{copiedCaption ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <p className="text-[13px] text-[var(--color-text-muted)] whitespace-pre-line m-0 leading-relaxed">
                {captionText}
              </p>
            </div>

            {/* Redo selected */}
            <div className="p-4 rounded-[16px] bg-[var(--color-surface)] border border-[var(--color-line)] flex flex-col gap-3">
              <span className="text-[14px] font-heading font-bold text-[var(--color-text)]">
                Redo selected
              </span>
              <input
                type="text"
                value={regenNote}
                onChange={(e) => setRegenNote(e.target.value)}
                placeholder="Optional note (e.g. brighter background)"
                className="min-h-[44px] h-11 px-3 rounded-[12px] border border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[14px] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)]/70"
              />
              {selectedRegenCards.length > 0 ? (
                <Button
                  variant="dark"
                  size="md"
                  loading={isGenerating}
                  onClick={handleRegenerateSelected}
                  icon={<RotateCw className="w-[18px] h-[18px]" />}
                >
                  Regenerate {selectedRegenCards.length}
                </Button>
              ) : (
                <p className="text-[13px] text-[var(--color-text-muted)] m-0 min-h-[44px] flex items-center">
                  Click posters to select them, then regenerate.
                </p>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* 6. Minimal Footer Bar */}
      <footer className="sticky bottom-0 z-20 px-4 sm:px-6 py-3 bg-[var(--color-surface)] border-t border-[var(--color-line)] flex items-center justify-between gap-4">
        <span className="text-[14px] font-medium text-[var(--color-text)]">
          <strong>{doneCount}</strong> of {cards.length} ready
        </span>

        <Button
          variant={doneCount > 0 ? 'accent' : 'secondary'}
          size="md"
          loading={isZipping}
          disabled={doneCount === 0}
          onClick={handleDownloadZip}
          icon={<Download className="w-[18px] h-[18px]" />}
        >
          Download ZIP
        </Button>
      </footer>

      {/* Shared Catalogue Upload Modal */}
      <CatalogueUploadModal
        isOpen={isUploadModalOpen}
        onClose={() => setIsUploadModalOpen(false)}
        onCatalogueParsed={handleCatalogueParsed}
        setCatalogueImage={setCatalogueImage}
        setSourceImage={setSourceImage}
      />
    </div>
  );
}
