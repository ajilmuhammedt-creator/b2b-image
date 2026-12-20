import React, { useState } from 'react';
import { Check, AlertTriangle, MoveHorizontal, MoveVertical, MoveUpRight } from 'lucide-react';
import {
  StructuredDimensions,
  parseUnitDimensions,
  formatUnitDimensions,
  formatPackageDimensions,
} from '../../lib/dimensionHelper';

type DimField = 'width' | 'depth' | 'height';

interface UnitDimensionsInputProps {
  dimensions: string;
  unitDimensions?: StructuredDimensions;
  packageDimensions?: StructuredDimensions;
  onChange: (formattedDimensions: string, nextUnit: StructuredDimensions) => void;
  variant?: 'full' | 'compact';
}

const SLOT_META: Array<{
  key: DimField;
  code: 'W' | 'D' | 'H';
  label: string;
  hint: string;
  placeholder: string;
  Icon: typeof MoveHorizontal;
}> = [
  {
    key: 'width',
    code: 'W',
    label: 'Width',
    hint: 'Left to right',
    placeholder: '260',
    Icon: MoveHorizontal,
  },
  {
    key: 'depth',
    code: 'D',
    label: 'Depth',
    hint: 'Front to back',
    placeholder: '315',
    Icon: MoveUpRight,
  },
  {
    key: 'height',
    code: 'H',
    label: 'Height',
    hint: 'Top to bottom',
    placeholder: '300',
    Icon: MoveVertical,
  },
];

export const UnitDimensionsInput: React.FC<UnitDimensionsInputProps> = ({
  dimensions,
  unitDimensions,
  packageDimensions,
  onChange,
  variant = 'full',
}) => {
  const [focusedField, setFocusedField] = useState<DimField | null>(null);

  const parsed = parseUnitDimensions(dimensions, unitDimensions);
  const values: Record<DimField, number | null> = {
    width: parsed.widthMm,
    depth: parsed.depthMm,
    height: parsed.heightMm,
  };

  const isFieldValid = (field: DimField) => {
    const v = values[field];
    return v !== null && !isNaN(Number(v)) && Number(v) > 0;
  };

  const filledCount = SLOT_META.filter((s) => isFieldValid(s.key)).length;
  const isComplete = filledCount === 3;
  const packageRefText = formatPackageDimensions(packageDimensions);
  const isCompact = variant === 'compact';

  const handleFieldChange = (field: DimField, raw: string) => {
    const trimmed = raw.trim();
    const numVal = trimmed === '' ? null : parseFloat(trimmed);
    const nextUnit: StructuredDimensions = {
      widthMm: field === 'width' ? (numVal !== null && !isNaN(numVal) ? numVal : null) : parsed.widthMm,
      depthMm: field === 'depth' ? (numVal !== null && !isNaN(numVal) ? numVal : null) : parsed.depthMm,
      heightMm: field === 'height' ? (numVal !== null && !isNaN(numVal) ? numVal : null) : parsed.heightMm,
      sourceText: unitDimensions?.sourceText,
      confidence: 'high',
    };
    onChange(formatUnitDimensions(nextUnit), nextUnit);
  };

  const activeStroke = (field: DimField) =>
    focusedField === field ? '#C8281E' : isFieldValid(field) ? '#10B981' : '#94A3B8';

  const activeStrokeWidth = (field: DimField) => (focusedField === field ? 2.5 : 1.75);

  const labelFill = (field: DimField) =>
    focusedField === field ? '#C8281E' : isFieldValid(field) ? '#0F172A' : '#64748B';

  return (
    <div
      className={`rounded-xl border border-border bg-[#F8FAFC] dark:bg-white/[0.02] flex flex-col gap-3 ${
        isCompact ? 'p-3' : 'p-4'
      }`}
    >
      {/* Header + completion badge */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold text-ink leading-tight">
          {isCompact ? 'Unit Dimensions (3 Slots)' : 'Unit Dimensions — Manual Entry for Slot 6'}
        </span>
        <span
          className={`shrink-0 inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded-full font-bold ${
            isComplete
              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
              : 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
          }`}
        >
          {isComplete && <Check className="w-3 h-3 stroke-[3]" />}
          {isComplete ? 'Ready (3/3)' : `${filledCount}/3 filled`}
        </span>
      </div>

      {/* Helper text */}
      <p className="text-[11px] text-muted leading-snug m-0">
        {isCompact
          ? 'Enter each exact measurement in mm — these values are drawn directly on Slot 6.'
          : 'Auto-reading dimensions from PDFs is off so tiny diagrams are never misread. Enter Width, Depth, and Height in their own slot below.'}
      </p>

      {/* Interactive Axis Guide Diagram */}
      <div
        className={`flex items-center gap-3 rounded-lg border border-border bg-gradient-to-b from-[#FDEFEF]/80 to-[#FADBD8]/50 dark:from-white/[0.04] dark:to-white/[0.02] ${
          isCompact ? 'px-3 py-2' : 'px-4 py-3'
        }`}
      >
        <svg
          viewBox="0 0 180 120"
          className={isCompact ? 'w-[128px] h-[86px] shrink-0' : 'w-[152px] h-[102px] shrink-0'}
          role="img"
          aria-label="Product dimension guide showing Width, Depth, and Height arrows"
        >
          <defs>
            <marker
              id={`arrow-${variant}-w`}
              viewBox="0 0 8 8"
              refX="4"
              refY="4"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 7 4 L 0 7 z" fill={activeStroke('width')} />
            </marker>
            <marker
              id={`arrow-${variant}-d`}
              viewBox="0 0 8 8"
              refX="4"
              refY="4"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 7 4 L 0 7 z" fill={activeStroke('depth')} />
            </marker>
            <marker
              id={`arrow-${variant}-h`}
              viewBox="0 0 8 8"
              refX="4"
              refY="4"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 7 4 L 0 7 z" fill={activeStroke('height')} />
            </marker>
          </defs>

          {/* Isometric product box */}
          {/* Top face */}
          <polygon
            points="58,34 80,20 128,20 106,34"
            fill="#FFFFFF"
            fillOpacity="0.9"
            stroke="#CBD5E1"
            strokeWidth="1.2"
          />
          {/* Front face */}
          <rect
            x="58"
            y="34"
            width="48"
            height="58"
            fill="#F1F5F9"
            stroke="#94A3B8"
            strokeWidth="1.2"
          />
          {/* Side face */}
          <polygon
            points="106,34 128,20 128,78 106,92"
            fill="#E2E8F0"
            stroke="#94A3B8"
            strokeWidth="1.2"
          />

          {/* Width arrow (horizontal along bottom) */}
          <line
            x1="56"
            y1="103"
            x2="108"
            y2="103"
            stroke={activeStroke('width')}
            strokeWidth={activeStrokeWidth('width')}
            markerStart={`url(#arrow-${variant}-w)`}
            markerEnd={`url(#arrow-${variant}-w)`}
          />
          <text
            x="82"
            y="116"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill={labelFill('width')}
          >
            {isFieldValid('width') ? `${values.width}mm` : 'W'}
          </text>

          {/* Depth arrow (diagonal left/side perspective) */}
          <line
            x1="34"
            y1="92"
            x2="52"
            y2="78"
            stroke={activeStroke('depth')}
            strokeWidth={activeStrokeWidth('depth')}
            markerStart={`url(#arrow-${variant}-d)`}
            markerEnd={`url(#arrow-${variant}-d)`}
          />
          <text
            x="30"
            y="72"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill={labelFill('depth')}
          >
            {isFieldValid('depth') ? `${values.depth}mm` : 'D'}
          </text>

          {/* Height arrow (vertical along right) */}
          <line
            x1="141"
            y1="22"
            x2="141"
            y2="90"
            stroke={activeStroke('height')}
            strokeWidth={activeStrokeWidth('height')}
            markerStart={`url(#arrow-${variant}-h)`}
            markerEnd={`url(#arrow-${variant}-h)`}
          />
          <text
            x="148"
            y="59"
            textAnchor="start"
            fontSize="10"
            fontWeight="700"
            fill={labelFill('height')}
          >
            {isFieldValid('height') ? `${values.height}mm` : 'H'}
          </text>
        </svg>

        <div className="flex flex-col gap-1 text-[10px] text-ink-2 min-w-0">
          {SLOT_META.map(({ key, code, label }) => {
            const valid = isFieldValid(key);
            const active = focusedField === key;
            return (
              <div
                key={key}
                className={`flex items-center gap-1.5 font-semibold transition-colors ${
                  active ? 'text-[#C8281E]' : valid ? 'text-emerald-700 dark:text-emerald-300' : 'text-muted'
                }`}
              >
                <span
                  className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-extrabold shrink-0 ${
                    active
                      ? 'bg-[#C8281E] text-white'
                      : valid
                      ? 'bg-emerald-500 text-white'
                      : 'bg-white/80 dark:bg-white/10 text-muted border border-border'
                  }`}
                >
                  {code}
                </span>
                <span className="truncate">
                  {label}: {valid ? `${values[key]} mm` : '—'}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* 3 Dedicated Dimension Input Slots */}
      <div className={isCompact ? 'flex flex-col gap-2' : 'grid grid-cols-1 sm:grid-cols-3 gap-2.5'}>
        {SLOT_META.map(({ key, code, label, hint, placeholder, Icon }) => {
          const valid = isFieldValid(key);
          const focused = focusedField === key;

          return (
            <label
              key={key}
              className={`group flex flex-col gap-1.5 p-2.5 rounded-lg border bg-surface transition-all cursor-text ${
                focused
                  ? 'border-[#C8281E] ring-2 ring-[#C8281E]/15'
                  : valid
                  ? 'border-emerald-300 dark:border-emerald-700/60'
                  : 'border-border hover:border-ink/30'
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 transition-colors ${
                      focused
                        ? 'bg-[#C8281E] text-white'
                        : valid
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-page text-muted'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                  </span>
                  <span className="text-[11px] font-bold text-ink truncate">
                    {label} <span className="text-muted font-semibold">({code})</span>
                  </span>
                </div>
                {valid ? (
                  <span className="w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                ) : (
                  <span className="text-[9px] font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                    Req
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5 rounded-md bg-page border border-border px-2.5 py-1.5 focus-within:border-[#C8281E] transition-colors">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={values[key] !== null ? values[key]! : ''}
                  onFocus={() => setFocusedField(key)}
                  onBlur={() => setFocusedField((prev) => (prev === key ? null : prev))}
                  onChange={(e) => handleFieldChange(key, e.target.value)}
                  placeholder={placeholder}
                  aria-label={`${label} in millimeters`}
                  className="w-full bg-transparent text-sm font-bold text-ink placeholder:text-muted/60 placeholder:font-normal focus:outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="text-[11px] font-bold text-muted shrink-0 select-none">mm</span>
              </div>

              <span className="text-[10px] text-muted leading-none">{hint}</span>
            </label>
          );
        })}
      </div>

      {/* Live Preview Strip */}
      {isComplete ? (
        <div className="flex flex-wrap items-center gap-1.5 px-2.5 py-2 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900/50 text-[11px]">
          <span className="font-semibold text-emerald-800 dark:text-emerald-300">
            Slot 6 output:
          </span>
          <span className="font-mono font-bold text-ink bg-surface px-1.5 py-0.5 rounded border border-border">
            {values.width}mm (W)
          </span>
          <span className="text-muted font-bold">×</span>
          <span className="font-mono font-bold text-ink bg-surface px-1.5 py-0.5 rounded border border-border">
            {values.depth}mm (D)
          </span>
          <span className="text-muted font-bold">×</span>
          <span className="font-mono font-bold text-ink bg-surface px-1.5 py-0.5 rounded border border-border">
            {values.height}mm (H)
          </span>
        </div>
      ) : (
        <div className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-amber-800 dark:text-amber-300 text-[11px] font-medium">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            Fill all 3 dimension slots (Width, Depth, Height) before generating Slot 6.
          </span>
        </div>
      )}

      {/* Package Size Reference Line */}
      {packageRefText && (
        <div className="text-[10px] text-muted flex items-center justify-between gap-2 pt-0.5 border-t border-border/60">
          <span>Box / Package size (reference only):</span>
          <span className="font-semibold text-ink truncate">{packageRefText}</span>
        </div>
      )}
    </div>
  );
};
