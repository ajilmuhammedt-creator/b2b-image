import React, { ChangeEvent, useRef } from 'react';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { Field } from '../ui/Field';
import { Textarea } from '../ui/Textarea';
import { resizeImageToMax2048, validateUploadFile } from '../../lib/imageProcessing';
import { Image as ImageIcon, Check, AlertTriangle, Sparkles, Layers } from 'lucide-react';
import type { SanfordSlotSpec } from '../../types';
import { isDuplicateFeature, findFeatureHighlightDuplicate } from '../../lib/featureDeduplication';
import { isUnitDimensionsComplete } from '../../lib/dimensionHelper';
import type { StructuredDimensions } from '../../lib/dimensionHelper';
import { UnitDimensionsInput } from './UnitDimensionsInput';

interface ProductSpecsModalProps {
  isOpen: boolean;
  onClose: () => void;
  productName: string;
  setProductName: (name: string) => void;
  modelNumber: string;
  setModelNumber: (model: string) => void;
  seriesName?: string;
  setSeriesName?: (series: string) => void;
  tagline: string;
  setTagline: (tagline: string) => void;
  featuresText: string;
  setFeaturesText: (text: string) => void;
  colors: string;
  setColors: (colors: string) => void;
  dimensions: string;
  setDimensions: (dim: string) => void;
  unitDimensions?: StructuredDimensions;
  setUnitDimensions?: (dims: StructuredDimensions) => void;
  packageDimensions?: StructuredDimensions;
  warranty: string;
  setWarranty: (w: string) => void;
  sourceImage: {
    file: File | null;
    previewUrl: string;
    storagePath?: string;
  };
  setSourceImage: (img: { file: File | null; previewUrl: string; storagePath?: string }) => void;
  sanfordSlots?: SanfordSlotSpec[];
  onUpdateSlotField?: (slotNum: number, field: string, val: any) => void;
  featurePointsVerified?: boolean;
  setFeaturePointsVerified?: (verified: boolean) => void;
}

export const ProductSpecsModal: React.FC<ProductSpecsModalProps> = ({
  isOpen,
  onClose,
  productName,
  setProductName,
  modelNumber,
  setModelNumber,
  seriesName = '',
  setSeriesName,
  tagline,
  setTagline,
  featuresText,
  setFeaturesText,
  colors,
  setColors,
  dimensions,
  setDimensions,
  unitDimensions,
  setUnitDimensions,
  packageDimensions,
  warranty,
  setWarranty,
  sourceImage,
  setSourceImage,
  sanfordSlots = [],
  onUpdateSlotField,
  featurePointsVerified = false,
  setFeaturePointsVerified,
}) => {
  const photoInputRef = useRef<HTMLInputElement>(null);

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      validateUploadFile(file, 'photo');
      const processed = await resizeImageToMax2048(file);
      const previewUrl = URL.createObjectURL(processed);
      setSourceImage({
        file: processed,
        previewUrl,
      });
    } catch (err: any) {
      alert(err.message || 'Invalid product photo');
    }
  };

  const slot3 = sanfordSlots.find((s) => s.slot === 3);
  const slot4 = sanfordSlots.find((s) => s.slot === 4);

  // Validation: Check for duplicate features across Slot 3 and Slot 4 (banners AND callouts combined)
  const duplicateCheck = findFeatureHighlightDuplicate(slot3, slot4);

  // Auto-suggest handler from verified specs (respects mutual exclusivity & character limits)
  const handleAutoSuggest = () => {
    if (!onUpdateSlotField) return;
    const lines = featuresText
      .split('\n')
      .map((l) => l.replace(/^\s*(?:[-•*#]+|\d+[.)](?=\s))\s*/, '').trim())
      .filter(Boolean);
    const seen = new Set<string>();
    const cleanList: string[] = [];
    for (const l of lines) {
      const key = l.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        cleanList.push(l);
      }
    }

    const chosen: string[] = [];
    const isAlreadyChosen = (cand: string) => chosen.some((c) => isDuplicateFeature(cand, c));

    const shortenToWordLimit = (text: string, maxLen: number): string => {
      const trimmed = text.trim();
      if (trimmed.length <= maxLen) return trimmed;
      const sliced = trimmed.slice(0, maxLen);
      const lastSpace = sliced.lastIndexOf(' ');
      if (lastSpace >= Math.floor(maxLen * 0.5)) {
        return sliced.slice(0, lastSpace).replace(/[,:;.\-]+$/, '').trim();
      }
      return '';
    };

    const pickNext = (maxLen: number): string => {
      for (const item of cleanList) {
        if (item.length <= maxLen && !isAlreadyChosen(item)) {
          chosen.push(item);
          return item;
        }
      }
      for (const item of cleanList) {
        if (isAlreadyChosen(item)) continue;
        const head = item.split(/[:;,]/)[0]?.trim() || '';
        if (head && head.length >= 4 && head.length <= maxLen && !isAlreadyChosen(head)) {
          chosen.push(head);
          return head;
        }
      }
      for (const item of cleanList) {
        if (isAlreadyChosen(item)) continue;
        const shortened = shortenToWordLimit(item, maxLen);
        if (shortened && !isAlreadyChosen(shortened)) {
          chosen.push(shortened);
          return shortened;
        }
      }
      return '';
    };

    onUpdateSlotField(3, 'bannerFeature', pickNext(36));
    onUpdateSlotField(3, 'callout1', pickNext(32));
    onUpdateSlotField(3, 'callout2', pickNext(32));
    onUpdateSlotField(3, 'callout3', pickNext(32));
    onUpdateSlotField(4, 'bannerFeature', pickNext(36));
    onUpdateSlotField(4, 'callout1', pickNext(32));
    onUpdateSlotField(4, 'callout2', pickNext(32));
    onUpdateSlotField(4, 'callout3', pickNext(32));
    setFeaturePointsVerified?.(false);
  };

  const countSlotPoints = (s?: SanfordSlotSpec) =>
    s
      ? [s.bannerFeature, s.callout1, s.callout2, s.callout3].filter((v) => v && v.trim().length > 0).length
      : 0;
  const slot3Count = countSlotPoints(slot3);
  const slot4Count = countSlotPoints(slot4);
  const hasFeatureSlots = Boolean(slot3 && slot4);
  const isPointsCheckSatisfied = !hasFeatureSlots || !setFeaturePointsVerified || featurePointsVerified;

  const isDimsComplete = isUnitDimensionsComplete(dimensions, unitDimensions);
  const canVerifyAndContinue = !duplicateCheck?.hasDuplicate && isDimsComplete && isPointsCheckSatisfied;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Product Specifications"
      description="Review and customize product details before generating marketplace images. All specifications must match physical catalogue data."
      maxWidth="lg"
      footer={
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 w-full">
          {!isDimsComplete ? (
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Enter Width, Depth, and Height (mm) to enable Verify &amp; Continue.
            </span>
          ) : duplicateCheck?.hasDuplicate ? (
            <span className="text-xs font-semibold text-red-700 dark:text-red-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Resolve duplicate features across Slot 3 and Slot 4 to continue.
            </span>
          ) : !isPointsCheckSatisfied ? (
            <span className="text-xs font-semibold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Confirm the Slot 3 &amp; Slot 4 points verification checkbox to continue.
            </span>
          ) : (
            <span className="text-xs text-muted">
              All specifications, Slot 3/4 points, and 3 unit dimensions verified.
            </span>
          )}
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={onClose}
              disabled={!canVerifyAndContinue}
              title={!isDimsComplete ? 'Enter Width, Depth, and Height in mm first' : undefined}
              icon={<Check className="w-4 h-4" />}
            >
              Verify & Continue
            </Button>
          </div>
        </div>
      }
    >
      <div className="flex flex-col gap-5 py-2 max-h-[70vh] overflow-y-auto px-1">
        {/* Source Photo Banner */}
        <div className="flex items-center gap-4 p-4 rounded-xl border border-border bg-surface shadow-2xs">
          <div className="w-16 h-16 rounded-lg border border-track bg-surface flex items-center justify-center shrink-0 overflow-hidden">
            {sourceImage.previewUrl ? (
              <img
                src={sourceImage.previewUrl}
                alt="Product"
                className="w-full h-full object-contain p-1"
              />
            ) : (
              <ImageIcon className="w-7 h-7 text-muted" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-xs font-bold text-ink">Isolated Product Photo</span>
            <p className="text-2xs text-muted mt-0.5">
              {sourceImage.previewUrl
                ? 'High-resolution cutout detected. Used as master visual reference.'
                : 'No cutout detected. Please upload an isolated product photo.'}
            </p>
          </div>
          <input
            ref={photoInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={handlePhotoUpload}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => photoInputRef.current?.click()}
          >
            Change Photo
          </Button>
        </div>

        {/* Basic Info: Model, Name & Series */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <Field
              label="Model Number"
              value={modelNumber}
              onChange={(e) => setModelNumber(e.target.value)}
              placeholder="e.g. SF6671HFN"
            />
          </div>
          <div>
            <Field
              label="Product Name"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g. Sanford 16'' Table Fan"
            />
          </div>
          <div>
            <Field
              label="Series / Product Line (Optional)"
              value={seriesName}
              onChange={(e) => setSeriesName?.(e.target.value)}
              placeholder="e.g. PLATINUM ZOOM"
            />
          </div>
        </div>

        {/* Tagline */}
        <div>
          <Field
            label="Marketing Tagline (Optional)"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="e.g. Powerful Airflow Anywhere, Anytime"
          />
        </div>

        {/* Feature Highlight Customization (buysanford.com single-feature style) */}
        {slot3 && slot4 && (
          <div className="p-4 rounded-xl border border-border bg-[#F8FAFC] dark:bg-white/[0.02] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-brand" />
                <span className="text-xs font-bold text-ink">
                  Feature Highlight Customization (buysanford.com Style)
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-brand/10 text-brand font-semibold">
                  Mobile-First 1-Feature Focus
                </span>
              </div>
              {onUpdateSlotField && (
                <button
                  type="button"
                  onClick={handleAutoSuggest}
                  className="text-[11px] font-bold text-brand hover:underline flex items-center gap-1 cursor-pointer"
                  title="Auto-fill feature slots from verified specifications"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Auto-fill from specs</span>
                </button>
              )}
            </div>

            <p className="text-2xs text-muted">
              Slot 3 and Slot 4 can each hold up to <strong>4 distinct points</strong>: 1 main feature in the red bottom banner + up to 3 supporting callouts (8 unique points total, zero duplicates). All text renders in <strong>Sharp Sans</strong> font.
            </p>

            {/* Duplicate Feature Inline Warning */}
            {duplicateCheck && (
              <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-300 text-xs font-semibold">
                <AlertTriangle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                <span>Validation Error: {duplicateCheck.message}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
              {/* Feature Highlight 1 (Slot 3) */}
              <div className="p-3 bg-surface rounded-lg border border-border shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink">
                    Slot 3: Feature Highlight 1
                  </span>
                  <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-track text-muted">
                    Slot 3
                  </span>
                </div>

                {/* Feature 1: Banner Feature */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-ink">
                      Feature 1 · Banner <span className="text-brand">*</span>
                    </label>
                    <span className="text-[10px] text-muted font-mono">
                      {(slot3.bannerFeature || '').length}/40
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={40}
                    value={slot3.bannerFeature || ''}
                    onChange={(e) => onUpdateSlotField?.(3, 'bannerFeature', e.target.value)}
                    placeholder="e.g. 4L Capacity"
                    className="w-full px-2.5 py-1.5 bg-surface border border-border rounded-lg text-xs text-ink placeholder-muted focus:outline-none focus:ring-1 focus:ring-brand font-medium"
                  />
                  <span className="text-[10px] text-muted block mt-0.5">
                    Red bottom banner text. Never brand or product name.
                  </span>
                </div>

                {/* Feature 2: Supporting Callout 1 */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-ink">
                      Feature 2 · Callout 1
                    </label>
                    <span className="text-[10px] text-muted font-mono">
                      {(slot3.callout1 || '').length}/35
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={35}
                    value={slot3.callout1 || ''}
                    onChange={(e) => onUpdateSlotField?.(3, 'callout1', e.target.value)}
                    placeholder="e.g. 10 Cooking Modes"
                    className="w-full px-2.5 py-1.5 bg-surface border border-border rounded-lg text-xs text-ink placeholder-muted focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>

                {/* Point 3: Supporting Callout 2 */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-ink">
                      Point 3 · Callout 2
                    </label>
                    <span className="text-[10px] text-muted font-mono">
                      {(slot3.callout2 || '').length}/35
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={35}
                    value={slot3.callout2 || ''}
                    onChange={(e) => onUpdateSlotField?.(3, 'callout2', e.target.value)}
                    placeholder="e.g. 60-Minute Timer"
                    className="w-full px-2.5 py-1.5 bg-surface border border-border rounded-lg text-xs text-ink placeholder-muted focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>

                {/* Point 4: Supporting Callout 3 */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-ink">
                      Point 4 · Callout 3
                    </label>
                    <span className="text-[10px] text-muted font-mono">
                      {(slot3.callout3 || '').length}/35
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={35}
                    value={slot3.callout3 || ''}
                    onChange={(e) => onUpdateSlotField?.(3, 'callout3', e.target.value)}
                    placeholder="e.g. 60°C to 200°C Temp"
                    className="w-full px-2.5 py-1.5 bg-surface border border-border rounded-lg text-xs text-ink placeholder-muted focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>

                {/* Top Headline */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-ink">
                      Top Headline (Optional)
                    </label>
                    <span className="text-[10px] text-muted font-mono">
                      {(slot3.topHeadline || '').length}/40
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={40}
                    value={slot3.topHeadline || ''}
                    onChange={(e) => onUpdateSlotField?.(3, 'topHeadline', e.target.value)}
                    placeholder="e.g. CRISP & DELICIOUS EVERY TIME"
                    className="w-full px-2.5 py-1.5 bg-surface border border-border rounded-lg text-xs text-ink placeholder-muted focus:outline-none focus:ring-1 focus:ring-brand uppercase"
                  />
                </div>
              </div>

              {/* Feature Highlight 2 (Slot 4) */}
              <div className="p-3 bg-surface rounded-lg border border-border shadow-2xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-ink">
                    Slot 4: Feature Highlight 2
                  </span>
                  <span className="text-[9px] uppercase font-mono px-1.5 py-0.5 rounded bg-track text-muted">
                    Slot 4
                  </span>
                </div>

                {/* Feature 1: Banner Feature */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-bold text-ink">
                      Feature 1 · Banner <span className="text-brand">*</span>
                    </label>
                    <span className="text-[10px] text-muted font-mono">
                      {(slot4.bannerFeature || '').length}/40
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={40}
                    value={slot4.bannerFeature || ''}
                    onChange={(e) => onUpdateSlotField?.(4, 'bannerFeature', e.target.value)}
                    placeholder="e.g. Digital Touch Control Panel"
                    className="w-full px-2.5 py-1.5 bg-surface border border-border rounded-lg text-xs text-ink placeholder-muted focus:outline-none focus:ring-1 focus:ring-brand font-medium"
                  />
                  <span className="text-[10px] text-muted block mt-0.5">
                    Red bottom banner text. Must not repeat Slot 3.
                  </span>
                </div>

                {/* Feature 2: Supporting Callout 1 */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-ink">
                      Feature 2 · Callout 1
                    </label>
                    <span className="text-[10px] text-muted font-mono">
                      {(slot4.callout1 || '').length}/35
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={35}
                    value={slot4.callout1 || ''}
                    onChange={(e) => onUpdateSlotField?.(4, 'callout1', e.target.value)}
                    placeholder="e.g. 1400W High-Quality Heating"
                    className="w-full px-2.5 py-1.5 bg-surface border border-border rounded-lg text-xs text-ink placeholder-muted focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>

                {/* Point 3: Supporting Callout 2 */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-ink">
                      Point 3 · Callout 2
                    </label>
                    <span className="text-[10px] text-muted font-mono">
                      {(slot4.callout2 || '').length}/35
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={35}
                    value={slot4.callout2 || ''}
                    onChange={(e) => onUpdateSlotField?.(4, 'callout2', e.target.value)}
                    placeholder="e.g. Auto Shut-Off"
                    className="w-full px-2.5 py-1.5 bg-surface border border-border rounded-lg text-xs text-ink placeholder-muted focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>

                {/* Point 4: Supporting Callout 3 */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-ink">
                      Point 4 · Callout 3
                    </label>
                    <span className="text-[10px] text-muted font-mono">
                      {(slot4.callout3 || '').length}/35
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={35}
                    value={slot4.callout3 || ''}
                    onChange={(e) => onUpdateSlotField?.(4, 'callout3', e.target.value)}
                    placeholder="e.g. Overheat Protection"
                    className="w-full px-2.5 py-1.5 bg-surface border border-border rounded-lg text-xs text-ink placeholder-muted focus:outline-none focus:ring-1 focus:ring-brand"
                  />
                </div>

                {/* Top Headline */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-[11px] font-medium text-ink">
                      Top Headline (Optional)
                    </label>
                    <span className="text-[10px] text-muted font-mono">
                      {(slot4.topHeadline || '').length}/40
                    </span>
                  </div>
                  <input
                    type="text"
                    maxLength={40}
                    value={slot4.topHeadline || ''}
                    onChange={(e) => onUpdateSlotField?.(4, 'topHeadline', e.target.value)}
                    placeholder="e.g. SAFE & CONVENIENT OPERATION"
                    className="w-full px-2.5 py-1.5 bg-surface border border-border rounded-lg text-xs text-ink placeholder-muted focus:outline-none focus:ring-1 focus:ring-brand uppercase"
                  />
                </div>
              </div>
            </div>

            {/* Mandatory User Verification Checkbox for Slot 3 & Slot 4 Points */}
            {setFeaturePointsVerified && (
              <label
                className={`flex items-start gap-2.5 p-3 rounded-lg border cursor-pointer transition-colors ${
                  featurePointsVerified
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                    : 'bg-amber-50/80 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
                }`}
              >
                <input
                  type="checkbox"
                  checked={featurePointsVerified}
                  onChange={(e) => setFeaturePointsVerified(e.target.checked)}
                  className="mt-0.5 w-4 h-4 rounded border-border accent-[#C8281E] cursor-pointer shrink-0"
                />
                <span className="text-xs font-semibold text-ink leading-snug">
                  I have verified all points for Slot 3 ({slot3Count}/4) and Slot 4 ({slot4Count}/4) match the catalogue before generating.
                  <span className="block text-[10px] font-normal text-muted mt-0.5">
                    Editing any point resets this check. All generated text uses Sharp Sans font.
                  </span>
                </span>
              </label>
            )}
          </div>
        )}

        {/* Verified Specifications */}
        <div>
          <label className="block text-xs font-bold text-ink mb-1.5">
            Verified Specifications (One per line)
          </label>
          <Textarea
            rows={4}
            value={featuresText}
            onChange={(e) => setFeaturesText(e.target.value)}
            placeholder="4L Capacity&#10;1500W Powerful Motor&#10;30-Minute Timer&#10;Non-stick Coated Basket&#10;Overheat Protection"
          />
          <span className="text-2xs text-muted mt-1 block">
            Extracted specifications from catalogue. Auto-fills Feature Highlight slots and other asset cards.
          </span>
        </div>

        {/* Additional Specs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Field
              label="Available Colors"
              value={colors}
              onChange={(e) => setColors(e.target.value)}
              placeholder="e.g. Arctic White, Matte Black"
            />
            <span className="text-2xs text-muted mt-0.5 block">
              Leave single/empty if only 1 color exists.
            </span>
          </div>

          <div>
            <Field
              label="Warranty"
              value={warranty}
              onChange={(e) => setWarranty(e.target.value)}
              placeholder="e.g. 2 Years Brand Warranty"
            />
          </div>
        </div>

        {/* Manual Unit Dimensions — 3 Dedicated Slots for Slot 6 */}
        <UnitDimensionsInput
          dimensions={dimensions}
          unitDimensions={unitDimensions}
          packageDimensions={packageDimensions}
          variant="full"
          onChange={(formatted, nextUnit) => {
            setDimensions(formatted);
            setUnitDimensions?.(nextUnit);
          }}
        />
      </div>
    </Dialog>
  );
};
