export interface StructuredDimensions {
  heightMm: number | null;
  widthMm: number | null;
  depthMm: number | null;
  sourceText?: string;
  confidence?: 'high' | 'low';
}

/**
 * Builds the standard Slot 6 dimension string from unit dimensions:
 * "<width>mm (W) x <depth>mm (D) x <height>mm (H)".
 * If any value is null or undefined, leaves that one out.
 */
export function formatUnitDimensions(dims: {
  widthMm: number | null | undefined;
  depthMm: number | null | undefined;
  heightMm: number | null | undefined;
}): string {
  const parts: string[] = [];
  if (dims.widthMm !== null && dims.widthMm !== undefined && !isNaN(Number(dims.widthMm))) {
    parts.push(`${dims.widthMm}mm (W)`);
  }
  if (dims.depthMm !== null && dims.depthMm !== undefined && !isNaN(Number(dims.depthMm))) {
    parts.push(`${dims.depthMm}mm (D)`);
  }
  if (dims.heightMm !== null && dims.heightMm !== undefined && !isNaN(Number(dims.heightMm))) {
    parts.push(`${dims.heightMm}mm (H)`);
  }
  return parts.join(' x ');
}

/**
 * Parses separate Width, Depth, and Height fields from a dimension string or StructuredDimensions object.
 */
export function parseUnitDimensions(
  dimStr?: string,
  existing?: StructuredDimensions
): {
  widthMm: number | null;
  depthMm: number | null;
  heightMm: number | null;
  confidence: 'high' | 'low';
} {
  let widthMm: number | null =
    existing?.widthMm !== undefined && existing?.widthMm !== null ? Number(existing.widthMm) : null;
  let depthMm: number | null =
    existing?.depthMm !== undefined && existing?.depthMm !== null ? Number(existing.depthMm) : null;
  let heightMm: number | null =
    existing?.heightMm !== undefined && existing?.heightMm !== null ? Number(existing.heightMm) : null;
  let confidence: 'high' | 'low' = existing?.confidence || 'high';

  if ((widthMm === null || depthMm === null || heightMm === null) && dimStr) {
    const clean = dimStr.trim();

    // 1. Look for explicit (W), (D), (H) or (Width), (Depth), (Height)
    const wMatch =
      clean.match(/(\d+(?:\.\d+)?)\s*(?:mm|cm|in)?\s*\((?:W|width)\)/i) ||
      clean.match(/\((?:W|width)\)\s*(\d+(?:\.\d+)?)/i) ||
      clean.match(/\b(?:W|width)\s*[:=]\s*(\d+(?:\.\d+)?)/i);

    const dMatch =
      clean.match(/(\d+(?:\.\d+)?)\s*(?:mm|cm|in)?\s*\((?:D|depth|T|thickness)\)/i) ||
      clean.match(/\((?:D|depth|T|thickness)\)\s*(\d+(?:\.\d+)?)/i) ||
      clean.match(/\b(?:D|depth|thickness)\s*[:=]\s*(\d+(?:\.\d+)?)/i);

    const hMatch =
      clean.match(/(\d+(?:\.\d+)?)\s*(?:mm|cm|in)?\s*\((?:H|height)\)/i) ||
      clean.match(/\((?:H|height)\)\s*(\d+(?:\.\d+)?)/i) ||
      clean.match(/\b(?:H|height)\s*[:=]\s*(\d+(?:\.\d+)?)/i);

    if (wMatch && widthMm === null) widthMm = parseFloat(wMatch[1]);
    if (dMatch && depthMm === null) depthMm = parseFloat(dMatch[1]);
    if (hMatch && heightMm === null) heightMm = parseFloat(hMatch[1]);

    // 2. If still unpopulated, parse 3 numbers in standard order: Width x Depth x Height
    if (widthMm === null && depthMm === null && heightMm === null) {
      const numMatches = clean.match(/(\d+(?:\.\d+)?)/g);
      if (numMatches && numMatches.length >= 3) {
        widthMm = parseFloat(numMatches[0]);
        depthMm = parseFloat(numMatches[1]);
        heightMm = parseFloat(numMatches[2]);
      }
    }
  }

  const isComplete =
    widthMm !== null &&
    !isNaN(widthMm) &&
    widthMm > 0 &&
    depthMm !== null &&
    !isNaN(depthMm) &&
    depthMm > 0 &&
    heightMm !== null &&
    !isNaN(heightMm) &&
    heightMm > 0;

  if (!isComplete) {
    confidence = 'low';
  }

  return { widthMm, depthMm, heightMm, confidence };
}

/**
 * Checks if all three unit dimension values (width, depth, height) are present and > 0.
 */
export function isUnitDimensionsComplete(
  dimStr?: string,
  existing?: StructuredDimensions
): boolean {
  const parsed = parseUnitDimensions(dimStr, existing);
  return (
    parsed.widthMm !== null &&
    parsed.widthMm > 0 &&
    parsed.depthMm !== null &&
    parsed.depthMm > 0 &&
    parsed.heightMm !== null &&
    parsed.heightMm > 0
  );
}

/**
 * Helper to display package dimensions for reference.
 */
export function formatPackageDimensions(pkg?: StructuredDimensions): string {
  if (!pkg) return '';
  if (pkg.sourceText && pkg.sourceText.trim()) return pkg.sourceText.trim();
  const parts: string[] = [];
  if (pkg.widthMm !== null && pkg.widthMm !== undefined) parts.push(`${pkg.widthMm}mm (W)`);
  if (pkg.depthMm !== null && pkg.depthMm !== undefined) parts.push(`${pkg.depthMm}mm (D)`);
  if (pkg.heightMm !== null && pkg.heightMm !== undefined) parts.push(`${pkg.heightMm}mm (H)`);
  return parts.join(' x ');
}
