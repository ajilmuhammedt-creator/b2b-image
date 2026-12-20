import { useState, useEffect, useMemo } from 'react';
import JSZip from 'jszip';
import { useAuth } from '../context/AuthContext';
import { fetchApi } from '../lib/apiClient';
import { CatalogueUploadModal } from '../components/studio/CatalogueUploadModal';
import { StageBar } from '../components/ui/StageBar';
import { Button } from '../components/ui/Button';
import { Field } from '../components/ui/Field';
import { Textarea } from '../components/ui/Textarea';
import { Segmented } from '../components/ui/Segmented';
import { Badge } from '../components/ui/Badge';
import type { CatalogueParsedData } from '../types';
import {
  Sparkles,
  Download,
  Check,
  Copy,
  Sliders,
  ChevronLeft,
  ChevronRight,
  Eye,
  Smartphone,
  UploadCloud,
  RotateCw,
  Loader2,
  AlertCircle,
  CheckSquare,
  Square,
  Image as ImageIcon,
} from 'lucide-react';

type SocialPlatformId = 'meta' | 'youtube' | 'tiktok';
type VariantConcept = 'hero_benefit' | 'lifestyle' | 'feature_spotlight';

interface FormatSpec {
  id: string;
  platform: SocialPlatformId;
  name: string;
  placementNote: string;
  aspect: string;
  width: number;
  height: number;
  defaultSelected: boolean;
}

interface SocialPosterCard {
  id: string;
  formatId: string;
  platform: SocialPlatformId;
  name: string;
  placementNote: string;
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
  // Meta — Instagram, Facebook & WhatsApp share identical ratios & specs
  {
    id: 'meta_feed_4x5',
    platform: 'meta',
    name: 'Feed Post (Portrait)',
    placementNote: 'Instagram & Facebook Feed',
    aspect: '4:5',
    width: 1080,
    height: 1350,
    defaultSelected: true,
  },
  {
    id: 'meta_story_9x16',
    platform: 'meta',
    name: 'Story / Reel / WA Status',
    placementNote: 'IG/FB Stories, Reels & WhatsApp Status',
    aspect: '9:16',
    width: 1080,
    height: 1920,
    defaultSelected: true,
  },
  {
    id: 'meta_square_1x1',
    platform: 'meta',
    name: 'Feed Post / Carousel',
    placementNote: 'Instagram, Facebook & Marketplace',
    aspect: '1:1',
    width: 1080,
    height: 1080,
    defaultSelected: true,
  },
  {
    id: 'meta_landscape_191',
    platform: 'meta',
    name: 'Landscape / Link Post',
    placementNote: 'FB/IG link ads & desktop feed',
    aspect: '1.91:1',
    width: 1200,
    height: 628,
    defaultSelected: false,
  },
  // YouTube
  {
    id: 'yt_thumbnail_16x9',
    platform: 'youtube',
    name: 'Video Thumbnail',
    placementNote: 'Standard YouTube videos',
    aspect: '16:9',
    width: 1280,
    height: 720,
    defaultSelected: true,
  },
  {
    id: 'yt_shorts_9x16',
    platform: 'youtube',
    name: 'Shorts Cover',
    placementNote: 'YouTube Shorts vertical frame',
    aspect: '9:16',
    width: 1080,
    height: 1920,
    defaultSelected: true,
  },
  {
    id: 'yt_community_1x1',
    platform: 'youtube',
    name: 'Community Post',
    placementNote: 'YouTube Community tab feed',
    aspect: '1:1',
    width: 1080,
    height: 1080,
    defaultSelected: true,
  },
  // TikTok
  {
    id: 'tt_cover_9x16',
    platform: 'tiktok',
    name: 'Video Cover / Photo Post',
    placementNote: 'Full-screen TikTok feed & cover',
    aspect: '9:16',
    width: 1080,
    height: 1920,
    defaultSelected: true,
  },
  {
    id: 'tt_portrait_4x5',
    platform: 'tiktok',
    name: 'Portrait Photo Post',
    placementNote: 'TikTok portrait carousel post',
    aspect: '4:5',
    width: 1080,
    height: 1350,
    defaultSelected: true,
  },
  {
    id: 'tt_square_1x1',
    platform: 'tiktok',
    name: 'Square Promo',
    placementNote: 'TikTok square promo card',
    aspect: '1:1',
    width: 1080,
    height: 1080,
    defaultSelected: true,
  },
];

const CONCEPT_CYCLE: Array<{ id: VariantConcept; label: string }> = [
  { id: 'hero_benefit', label: 'Poster 1 · Hero Benefit' },
  { id: 'lifestyle', label: 'Poster 2 · Lifestyle' },
  { id: 'feature_spotlight', label: 'Poster 3 · Features' },
];

const PLATFORM_META: Record<
  SocialPlatformId,
  { label: string; subtitle: string; badge: string }
> = {
  meta: {
    label: 'Meta',
    subtitle: 'Instagram · Facebook · WhatsApp (unified specs)',
    badge: 'IG + FB + WA',
  },
  youtube: {
    label: 'YouTube',
    subtitle: 'Video Thumbnails · Shorts · Community Posts',
    badge: 'Thumb + Shorts',
  },
  tiktok: {
    label: 'TikTok',
    subtitle: 'Video Covers · Photo Carousels · Square Promos',
    badge: 'Vertical + Feed',
  },
};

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
    // User chose 1 size → generate 3 creative poster options at a time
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
      name: spec.name,
      placementNote: spec.placementNote,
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

      // Cover-crop cleanly to target aspect ratio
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

  // Step 1: Catalogue & product data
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

  // Step 2 & 3: Platform & sizes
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
  const [activeCardId, setActiveCardId] = useState<string | null>(cards[0]?.id || null);

  // Creative copy inputs
  const [headline, setHeadline] = useState('');
  const [supportingLine, setSupportingLine] = useState('');
  const [cta, setCta] = useState('Shop at Sanford Stores & Online');
  const [language, setLanguage] = useState<'en' | 'ar' | 'dual'>('en');

  // UI state
  const [briefCollapsed, setBriefCollapsed] = useState(false);
  const [showSafeAreas, setShowSafeAreas] = useState(true);
  const [regenNote, setRegenNote] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [toast, setToast] = useState<{ text: string; type: 'ok' | 'err' } | null>(null);

  const showToast = (text: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ text, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Sync poster cards whenever platform or selected sizes change
  useEffect(() => {
    setCards((prev) => {
      const next = buildCardsForSelection(socialPlatform, selectedFormatIds, prev);
      return next;
    });
  }, [socialPlatform, selectedFormatIds]);

  useEffect(() => {
    if (!cards.some((c) => c.id === activeCardId)) {
      setActiveCardId(cards[0]?.id || null);
    }
  }, [cards, activeCardId]);

  const platformFormats = useMemo(
    () => FORMAT_SPECS.filter((s) => s.platform === socialPlatform),
    [socialPlatform]
  );

  const activeCard = cards.find((c) => c.id === activeCardId) || cards[0] || null;
  const doneCount = cards.filter((c) => c.status === 'done').length;
  const approvedCount = cards.filter((c) => c.approved).length;
  const selectedRegenCards = cards.filter((c) => c.selectedForRegen);
  const hasProduct = Boolean(sourceImage.previewUrl);

  const stageIndex = !hasProduct
    ? 0
    : isGenerating
    ? 1
    : doneCount === 0
    ? 0
    : approvedCount === cards.length && cards.length > 0
    ? 3
    : 2;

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

    // Pre-fill social copy cleanly from parsed catalogue
    setHeadline(data.productName || data.modelNumber || 'Featured Product');
    setSupportingLine(
      data.tagline || specs.slice(0, 3).join(' · ') || 'Available now at Sanford'
    );
    showToast(`Loaded ${data.productName || 'product'} — pick your platform & sizes!`);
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
      showToast('Upload a product catalogue PDF or photo first.', 'err');
      return;
    }
    if (cards.length === 0) {
      showToast('Select at least one size format first.', 'err');
      return;
    }

    setIsGenerating(true);
    showToast(`Generating ${cards.length} poster${cards.length > 1 ? 's' : ''} for ${PLATFORM_META[socialPlatform].label}...`);
    const results = await Promise.allSettled(cards.map((c) => generatePosterCard(c)));
    const failed = results.filter((r) => r.status === 'rejected').length;
    setIsGenerating(false);

    if (failed === 0) {
      showToast(`Generated ${cards.length} poster${cards.length > 1 ? 's' : ''}! Select any poster to regenerate if needed.`);
    } else {
      showToast(`${cards.length - failed} generated, ${failed} failed.`, 'err');
    }
  };

  const handleRegenerateSelected = async () => {
    if (!hasProduct) {
      setIsUploadModalOpen(true);
      showToast('Upload a product catalogue PDF or photo first.', 'err');
      return;
    }
    if (selectedRegenCards.length === 0) {
      showToast('Select which poster(s) you want to regenerate first.', 'err');
      return;
    }

    setIsGenerating(true);
    const note = regenNote.trim();
    showToast(`Regenerating ${selectedRegenCards.length} selected poster${selectedRegenCards.length > 1 ? 's' : ''}...`);
    const results = await Promise.allSettled(
      selectedRegenCards.map((c) => generatePosterCard(c, note || undefined))
    );
    const failed = results.filter((r) => r.status === 'rejected').length;
    setIsGenerating(false);
    setRegenNote('');

    if (failed === 0) {
      showToast(`Regenerated ${selectedRegenCards.length} poster${selectedRegenCards.length > 1 ? 's' : ''}! Unselected posters kept untouched.`);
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

  const handleToggleApprove = (id: string) => {
    setCards((prev) =>
      prev.map((c) => (c.id === id ? { ...c, approved: !c.approved } : c))
    );
  };

  const handleDownloadZip = async () => {
    const ready = cards.filter((c) => c.imageUrl);
    if (ready.length === 0) {
      showToast('Generate at least one poster before downloading.', 'err');
      return;
    }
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
      showToast(`Downloaded ZIP with ${ready.length} poster${ready.length > 1 ? 's' : ''} at exact sizes!`);
    } catch (err: any) {
      showToast(err.message || 'Failed to build ZIP file.', 'err');
    } finally {
      setIsZipping(false);
    }
  };

  const handleCopyCaption = () => {
    const tags = `#Sanford #${(modelNumber || 'SanfordProduct').replace(/\s+/g, '')} #SmartLiving #HomeEssentials`;
    const text = `${headline || productName}\n${supportingLine}\n\n${cta}\n\n${tags}`;
    navigator.clipboard.writeText(text);
    setCopiedCaption(true);
    setTimeout(() => setCopiedCaption(false), 2000);
  };

  return (
    <div className="min-h-full flex flex-col bg-background text-ink" data-user-id={user?.id || ''}>
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-18 right-6 z-50 py-2.5 px-4 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 ${
            toast.type === 'err'
              ? 'border-err-fg/20 bg-err-bg text-err-fg'
              : 'border-ok-fg/20 bg-ok-bg text-ok-fg'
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

      {/* Header */}
      <div className="px-6 py-4 bg-surface border-b border-border flex flex-wrap items-center justify-between gap-4 select-none">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-[10px] border border-track bg-surface flex items-center justify-center shrink-0 overflow-hidden shadow-2xs">
            {sourceImage.previewUrl ? (
              <img
                src={sourceImage.previewUrl}
                alt={productName || 'Product'}
                className="w-full h-full object-contain p-1"
              />
            ) : (
              <Smartphone className="w-5 h-5 text-ink" />
            )}
          </div>
          <div className="flex flex-col min-w-0 gap-0.5">
            <h1 className="text-lg font-extrabold text-ink m-0 truncate leading-tight">
              {productName
                ? `${modelNumber ? `${modelNumber} · ` : ''}${productName}`
                : 'Social Media Poster Studio'}
            </h1>
            <span className="text-xs text-muted truncate">
              {PLATFORM_META[socialPlatform].label} · {PLATFORM_META[socialPlatform].subtitle}
            </span>
          </div>
        </div>

        <div className="hidden md:flex items-center">
          <StageBar
            steps={[
              { id: 'upload', label: 'Catalogue' },
              { id: 'platform', label: 'Platform & Sizes' },
              { id: 'generate', label: 'Generate' },
              { id: 'review', label: 'Export' },
            ]}
            currentStepIndex={stageIndex}
          />
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="secondary"
            size="md"
            onClick={() => setIsUploadModalOpen(true)}
            icon={<UploadCloud className="w-4 h-4" />}
          >
            {hasProduct ? 'Change Catalogue' : 'Upload Catalogue'}
          </Button>
          <Button
            variant="primary"
            size="md"
            loading={isGenerating}
            onClick={handleGenerateAll}
            icon={<Sparkles className="w-4 h-4" />}
          >
            Generate {cards.length} Poster{cards.length === 1 ? '' : 's'}
          </Button>
        </div>
      </div>

      {/* 3-Column Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row items-stretch min-w-0 p-4 lg:p-6 gap-6 overflow-x-hidden">
        {/* Left: Brief Panel */}
        <aside
          aria-label="Social Brief"
          className={`shrink-0 transition-all duration-200 select-none ${
            briefCollapsed ? 'w-12' : 'w-full lg:w-[290px]'
          }`}
        >
          <div className="bg-surface border border-border rounded-card p-4 flex flex-col gap-4 shadow-2xs">
            <div className="flex items-center justify-between pb-3 border-b border-track">
              {!briefCollapsed && (
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-ink" />
                  <h2 className="text-sm font-extrabold text-ink m-0">Campaign Setup</h2>
                </div>
              )}
              <button
                type="button"
                onClick={() => setBriefCollapsed(!briefCollapsed)}
                className="w-7 h-7 rounded-lg hover:bg-track flex items-center justify-center text-muted hover:text-ink cursor-pointer ml-auto"
                title={briefCollapsed ? 'Expand Brief' : 'Collapse Brief'}
              >
                {briefCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
              </button>
            </div>

            {!briefCollapsed && (
              <div className="flex flex-col gap-4">
                {/* Step 1: Catalogue status */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-2xs font-extrabold uppercase tracking-wider text-muted">
                    1. Product Catalogue
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsUploadModalOpen(true)}
                    className={`w-full p-2.5 rounded-lg border text-left flex items-center gap-2.5 cursor-pointer transition-colors ${
                      hasProduct
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/20'
                        : 'border-dashed border-border-strong hover:bg-track/40'
                    }`}
                  >
                    {sourceImage.previewUrl ? (
                      <img
                        src={sourceImage.previewUrl}
                        alt="Product"
                        className="w-10 h-10 rounded-md object-contain bg-white border border-border shrink-0 p-0.5"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-md bg-track flex items-center justify-center shrink-0">
                        <UploadCloud className="w-4 h-4 text-muted" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <span className="text-xs font-bold text-ink block truncate">
                        {hasProduct ? productName || 'Product loaded' : 'Upload PDF or Image'}
                      </span>
                      <span className="text-[10px] text-muted block truncate">
                        {hasProduct
                          ? `${fullFeatures.length} specs extracted · Click to replace`
                          : 'Same catalogue format as E-commerce'}
                      </span>
                    </div>
                  </button>
                </div>

                {/* Step 2: Platform Picker */}
                <div className="flex flex-col gap-1.5 pt-2 border-t border-track">
                  <span className="text-2xs font-extrabold uppercase tracking-wider text-muted">
                    2. Platform
                  </span>
                  <div className="grid grid-cols-3 gap-1 bg-track p-1 rounded-field">
                    {(['meta', 'youtube', 'tiktok'] as SocialPlatformId[]).map((pid) => {
                      const active = socialPlatform === pid;
                      return (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => handleSelectPlatform(pid)}
                          className={`h-9 rounded-[8px] text-xs font-bold transition-all cursor-pointer ${
                            active
                              ? 'bg-surface text-ink shadow-2xs ring-1 ring-border-strong font-extrabold'
                              : 'text-muted hover:text-ink hover:bg-surface/50'
                          }`}
                        >
                          {PLATFORM_META[pid].label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10px] text-muted m-0 leading-snug">
                    {socialPlatform === 'meta'
                      ? 'Meta unifies Instagram, Facebook & WhatsApp — all share these exact ratios.'
                      : PLATFORM_META[socialPlatform].subtitle}
                  </p>
                </div>

                {/* Step 3: Sizes Checkboxes */}
                <div className="flex flex-col gap-1.5 pt-2 border-t border-track">
                  <div className="flex items-center justify-between">
                    <span className="text-2xs font-extrabold uppercase tracking-wider text-muted">
                      3. Sizes ({selectedFormatIds.length} selected)
                    </span>
                    <span className="text-[10px] font-semibold text-brand">
                      {selectedFormatIds.length === 1 ? '3 variants' : `${cards.length} posters`}
                    </span>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {platformFormats.map((f) => {
                      const checked = selectedFormatIds.includes(f.id);
                      return (
                        <label
                          key={f.id}
                          className={`flex items-center justify-between p-2 rounded-lg border cursor-pointer text-xs transition-colors ${
                            checked
                              ? 'border-ink/40 bg-page'
                              : 'border-track hover:bg-track/40'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => handleToggleFormat(f.id)}
                              className="w-4 h-4 accent-ink rounded shrink-0"
                            />
                            <div className="min-w-0">
                              <span className="font-bold text-ink block truncate leading-tight">
                                {f.name}
                              </span>
                              <span className="text-[10px] text-muted block truncate">
                                {f.width} × {f.height} px · {f.placementNote}
                              </span>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-muted bg-track px-1.5 py-0.5 rounded shrink-0 ml-1.5">
                            {f.aspect}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Poster Copy */}
                <div className="flex flex-col gap-2.5 pt-2 border-t border-track">
                  <span className="text-2xs font-extrabold uppercase tracking-wider text-muted">
                    Poster Copy
                  </span>
                  <Field
                    label="Headline"
                    value={headline}
                    onChange={(e) => setHeadline(e.target.value)}
                    placeholder="e.g. 4L Digital Air Fryer"
                  />
                  <Field
                    label="Supporting Line"
                    value={supportingLine}
                    onChange={(e) => setSupportingLine(e.target.value)}
                    placeholder="e.g. 1400W · 10 Cooking Modes · 60-Min Timer"
                  />
                  <Field
                    label="Call to Action (CTA)"
                    value={cta}
                    onChange={(e) => setCta(e.target.value)}
                  />
                  <div>
                    <span className="text-[11px] font-bold text-muted block mb-1">Language</span>
                    <Segmented
                      size="sm"
                      value={language}
                      onChange={(val) => setLanguage(val as 'en' | 'ar' | 'dual')}
                      options={[
                        { value: 'en', label: 'EN' },
                        { value: 'ar', label: 'AR' },
                        { value: 'dual', label: 'EN+AR' },
                      ]}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Center: Poster Canvas */}
        <section aria-label="Social Poster Canvas" className="flex-1 min-w-0 flex flex-col gap-4 select-none">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="h-8 px-3 rounded-full text-xs font-bold bg-ink text-white flex items-center">
                {cards.length} Poster{cards.length === 1 ? '' : 's'}
              </span>
              <span className="h-8 px-3 rounded-full text-xs font-semibold bg-surface border border-border text-ink flex items-center">
                Generated {doneCount}/{cards.length}
              </span>
              {selectedRegenCards.length > 0 && (
                <Button
                  variant="primary"
                  size="sm"
                  loading={isGenerating}
                  onClick={handleRegenerateSelected}
                  icon={<RotateCw className="w-3.5 h-3.5" />}
                >
                  Regenerate Selected ({selectedRegenCards.length})
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSafeAreas(!showSafeAreas)}
                className={`h-8 px-2.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  showSafeAreas
                    ? 'border-ink bg-track text-ink'
                    : 'border-border bg-surface text-muted hover:text-ink'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Safe Zones {showSafeAreas ? 'On' : 'Off'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {cards.map((card) => {
              const isActive = card.id === activeCard?.id;
              const isVertical = card.aspect === '9:16';
              const isLandscape = card.aspect === '16:9' || card.aspect === '1.91:1';
              const isSquare = card.aspect === '1:1';

              return (
                <div
                  key={card.id}
                  onClick={() => setActiveCardId(card.id)}
                  className={`bg-surface border rounded-card overflow-hidden flex flex-col cursor-pointer transition-all ${
                    isActive
                      ? 'ring-2 ring-ink border-transparent shadow-card'
                      : 'border-border hover:border-muted hover:shadow-2xs'
                  }`}
                >
                  {/* Aspect-ratio Preview Frame */}
                  <div
                    className={`relative bg-page overflow-hidden flex items-center justify-center border-b border-border ${
                      isVertical
                        ? 'aspect-[9/16] max-h-[380px]'
                        : isLandscape
                        ? 'aspect-[16/9]'
                        : isSquare
                        ? 'aspect-square'
                        : 'aspect-[4/5] max-h-[360px]'
                    }`}
                  >
                    {card.imageUrl ? (
                      <img
                        src={card.imageUrl}
                        alt={card.name}
                        className="w-full h-full object-cover"
                      />
                    ) : card.status === 'pending' ? (
                      <div className="flex flex-col items-center gap-2 p-4 text-center">
                        <Loader2 className="w-6 h-6 animate-spin text-ink" />
                        <span className="text-xs font-bold text-ink">
                          Generating {card.aspect}...
                        </span>
                      </div>
                    ) : card.status === 'failed' ? (
                      <div className="flex flex-col items-center gap-1.5 p-4 text-center text-err-fg">
                        <AlertCircle className="w-5 h-5" />
                        <span className="text-xs font-bold">Failed</span>
                        <span className="text-[10px] leading-snug">{card.error}</span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-1.5 p-5 text-center text-muted">
                        <ImageIcon className="w-6 h-6 opacity-50" />
                        <span className="text-xs font-bold text-ink">{card.conceptLabel}</span>
                        <span className="text-[10px]">
                          {card.width} × {card.height} px ({card.aspect})
                        </span>
                      </div>
                    )}

                    {/* 9:16 Safe Zone Overlay */}
                    {showSafeAreas && isVertical && (
                      <div className="absolute inset-x-3 top-[14%] bottom-[22%] border border-dashed border-cyan-400/70 pointer-events-none rounded flex items-start justify-end p-1">
                        <span className="text-[9px] font-bold bg-cyan-950/75 text-cyan-200 px-1.5 py-0.5 rounded">
                          Safe Zone
                        </span>
                      </div>
                    )}

                    {/* Select-for-Regeneration Checkbox (top-left) */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleRegenSelect(card.id);
                      }}
                      title="Select this poster to regenerate"
                      className="absolute top-2.5 left-2.5 z-10 w-7 h-7 rounded-md bg-surface/95 border border-border shadow-xs flex items-center justify-center cursor-pointer hover:border-ink"
                    >
                      {card.selectedForRegen ? (
                        <CheckSquare className="w-4 h-4 text-brand" />
                      ) : (
                        <Square className="w-4 h-4 text-muted" />
                      )}
                    </button>

                    {/* Status Badge (top-right) */}
                    <div className="absolute top-2.5 right-2.5 pointer-events-none">
                      <Badge variant={card.approved ? 'ok' : 'neutral'} size="sm">
                        {card.approved
                          ? 'Approved'
                          : card.status === 'done'
                          ? `v${card.version}`
                          : card.status === 'pending'
                          ? 'Rendering'
                          : card.status === 'failed'
                          ? 'Failed'
                          : 'Draft'}
                      </Badge>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-extrabold text-ink truncate">{card.name}</span>
                      <span className="text-[10px] text-muted truncate">
                        {card.conceptLabel} · {card.width}×{card.height}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-muted bg-track px-2 py-0.5 rounded shrink-0">
                      {card.aspect}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: Inspector */}
        <aside
          aria-label="Social Inspector"
          className="w-full lg:w-[320px] xl:w-[340px] shrink-0 bg-surface border border-border rounded-card p-5 flex flex-col gap-4 shadow-2xs select-none"
        >
          {activeCard ? (
            <>
              <div className="flex items-center justify-between pb-3 border-b border-track">
                <div className="flex flex-col min-w-0">
                  <span className="text-xs font-bold text-muted">{activeCard.conceptLabel}</span>
                  <h3 className="text-base font-extrabold text-ink m-0 truncate">
                    {activeCard.name}
                  </h3>
                </div>
                <Badge variant={activeCard.approved ? 'ok' : 'neutral'}>
                  {activeCard.approved ? 'Approved' : activeCard.status}
                </Badge>
              </div>

              <div className="p-3 rounded-xl bg-track/40 border border-border flex flex-col gap-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted">Platform:</span>
                  <span className="font-bold text-ink">{PLATFORM_META[activeCard.platform].label}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Export Size:</span>
                  <span className="font-bold text-ink">
                    {activeCard.width} × {activeCard.height} px
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Aspect Ratio:</span>
                  <span className="font-bold text-ink">{activeCard.aspect}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Font:</span>
                  <span className="font-bold text-ink">
                    {language === 'ar' ? 'Geometric Arabic' : 'Sharp Sans'}
                  </span>
                </div>
              </div>

              {/* Selective Regenerate Panel */}
              <div className="flex flex-col gap-2.5 pt-2 border-t border-track">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-ink">Regenerate Posters</span>
                  <span className="text-[10px] font-bold text-muted">
                    {selectedRegenCards.length} checked
                  </span>
                </div>
                <p className="text-[11px] text-muted m-0 leading-snug">
                  Tick the checkbox on any poster(s) you didn&apos;t like, add optional instructions below, and regenerate only those posters.
                </p>
                <Textarea
                  rows={3}
                  value={regenNote}
                  onChange={(e) => setRegenNote(e.target.value)}
                  placeholder="e.g. Make headline bolder, brighter kitchen background, shift product right..."
                />
                <Button
                  variant="primary"
                  fullWidth
                  loading={isGenerating}
                  disabled={selectedRegenCards.length === 0}
                  onClick={handleRegenerateSelected}
                  icon={<RotateCw className="w-4 h-4" />}
                >
                  {selectedRegenCards.length > 0
                    ? `Regenerate Selected (${selectedRegenCards.length})`
                    : 'Select Poster(s) to Regenerate'}
                </Button>
                {activeCard.imageUrl && (
                  <Button
                    variant="secondary"
                    fullWidth
                    onClick={() => handleToggleApprove(activeCard.id)}
                    icon={<Check className="w-4 h-4" />}
                  >
                    {activeCard.approved ? 'Unapprove Poster' : 'Approve This Poster'}
                  </Button>
                )}
              </div>

              {/* Caption & Hashtags */}
              <div className="flex flex-col gap-2 pt-2 border-t border-track">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold text-ink">Caption &amp; Hashtags</span>
                  <button
                    type="button"
                    onClick={handleCopyCaption}
                    className="text-2xs font-bold text-ink hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {copiedCaption ? <Check className="w-3 h-3 text-ok-fg" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedCaption ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <div className="p-2.5 rounded-lg bg-page border border-border text-[11px] text-ink-2 whitespace-pre-line leading-relaxed">
                  {`${headline || productName || 'Product Headline'}\n${supportingLine || 'Key specifications here'}\n\n${cta}\n\n#Sanford #SmartLiving #HomeEssentials`}
                </div>
              </div>
            </>
          ) : (
            <div className="text-xs text-muted text-center py-8">
              Select a size format to inspect poster details.
            </div>
          )}
        </aside>
      </div>

      {/* Bottom Export Footer */}
      <footer className="sticky bottom-0 z-20 px-6 py-3.5 bg-surface border-t border-border flex flex-wrap items-center justify-between gap-4 select-none shadow-sm">
        <div className="flex items-center gap-3 text-sm font-bold text-ink">
          <span>
            {doneCount} of {cards.length} generated
          </span>
          <span className="text-xs font-normal text-muted">
            · {approvedCount} approved · Exact pixel export via Canvas
          </span>
        </div>

        <Button
          variant="accent"
          size="md"
          loading={isZipping}
          disabled={doneCount === 0}
          onClick={handleDownloadZip}
          icon={<Download className="w-4 h-4" />}
        >
          Download ZIP ({doneCount})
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
