import crypto from 'crypto';
import { requireUser } from './_lib/requireUser.js';
import { isDuplicateFeature } from './_lib/featureDeduplication.js';

export const config = {
  maxDuration: 300,
};

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const user = await requireUser(req, res);
  if (!user) return;

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        body = {};
      }
    }

    const catalogueImage = body?.catalogueImage || body?.imageDataUrl || body?.image || '';
    const extractedText = body?.extractedText || '';
    const fileName = body?.fileName || 'catalogue.pdf';

    if (!catalogueImage && !extractedText) {
      return res.status(400).json({ error: 'Catalogue image or text is required.' });
    }

    const openaiApiKey = process.env.OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
    if (!openaiApiKey) {
      return res.status(500).json({
        error: 'OPENAI_API_KEY is not configured. Please add OPENAI_API_KEY in your environment variables.',
      });
    }

    const systemPrompt = `You are an elite e-commerce creative director specializing in high-converting product listings for electronics and appliances, patterned exactly after BuySanford e-commerce product pages (e.g., https://www.buysanford.com/products/sanford-camping-emergency-lantern-sf2722el).

TYPOGRAPHY MANDATE FOR SHOPIFY ASSETS (CRITICAL):
All rendered text—including headings, subheadings, Key Features graphics, callout labels, specification overlays, feature lists, annotations, badges, dimension callouts, and marketing banners—MUST strictly use the "Sharp Sans" font family exclusively (geometric, clean contemporary sans-serif with circular counters and sharp modern apexes). Never substitute or fall back to Arial, Helvetica, Roboto, or any other font.

You are given a supplier product catalogue sheet (as an image and/or extracted text).
Analyze all visual and textual elements carefully.

Extract the following in strictly structured JSON:
1. "productName": Complete product commercial title (e.g. "Sanford SF6671HFN Rechargeable Cooling Hand Fan")
2. "modelNumber": Model code (e.g. "SF6671HFN")
3. "brand": Brand name (e.g. "Sanford")
4. "tagline": The main marketing headline or slogan literally printed on the sheet (or "" if none is written).
5. "seriesName": Optional series or product line printed on the sheet (e.g. "PLATINUM ZOOM", or "" if none).
6. "fullFeatures": An array of ONLY the verified bullet-point specifications and technical claims explicitly printed on the catalogue sheet (e.g. wattage, battery capacity, speed levels, charging port, runtime, blade/motor specs). STRICT COMPLIANCE: NEVER invent, assume, or add unlisted features such as digital LED displays, screens, extra ports, folding hinges, or cooling plates unless explicitly written on the sheet. Deduplicate repeated bullets so each spec appears ONCE only.
7. "unitDimensions": Structured physical dimensions belonging EXCLUSIVELY to the drawing/silhouette of the PRODUCT itself (often next to "Unit Weight"):
   - "heightMm": number | null. The vertical arrow measurement along the product in mm (e.g. 198).
   - "widthMm": number | null. The horizontal arrow measurement across the front/base of the product in mm (e.g. 138).
   - "depthMm": number | null. The angled or perspective arrow measurement showing product depth/thickness in mm (e.g. 41).
   - "sourceText": Exact string or labels as printed on the sheet (e.g. "198mm (H) x 138mm (W) x 41mm (D)").
   - "confidence": "high" if clearly printed and verified from the drawing; "low" if blurry, partially cut off, ambiguous, or unreadable.
8. "packageDimensions": Structured physical dimensions belonging EXCLUSIVELY to the drawing of the BOX / CARTON (often next to "Package Weight"):
   - "heightMm": number | null. Vertical arrow measurement of the box in mm (e.g. 203).
   - "widthMm": number | null. Horizontal arrow measurement of the box in mm (e.g. 142).
   - "depthMm": number | null. Depth/thickness arrow measurement of the box in mm (e.g. 45.5).
   - "sourceText": Exact string or labels as printed for package size.
   - "confidence": "high" | "low".
9. "unitWeight": Unit weight as printed (e.g. "225g", or "" if none).
10. "packageWeight": Package weight as printed (e.g. "305g", or "" if none).
11. "dimensions": Formatted unit dimensions string only: "<width>mm (W) x <depth>mm (D) x <height>mm (H)". If any value is null, leave that one out.
12. "weight": Combined weight string if present (e.g. "Unit 225g, Package 305g").
13. "whatsInTheBox": Array of items included (e.g. ["Hand Fan", "Type-C USB Cable", "User Manual"])
14. "warranty": Warranty statement if shown (e.g. "1 Year Service Warranty")
15. "colors": Color options or finishes (e.g. "Graphite Black, Arctic White, Slate Grey")
16. "cropBox": Normalized bounding box [ymin, xmin, ymax, xmax] (values 0.0 to 1.0) of the primary hero product image on this catalogue sheet.
17. "slots": Exactly 6 slots matching the STRICT BuySanford 6-image e-commerce rules:
    - Slot 1: theme "hero", title "Hero Studio View (White Background)"
      * Description: Pure white background (#FFFFFF), studio softbox lighting, soft floor shadow.
      * STRICT: NO text, NO numbers, NO specifications, NO badges.
      * features: []
    - Slot 2: theme "lifestyle", title "Lifestyle In-Use (No Specs)"
      * Description: Exact BuySanford lifestyle template. In the top-LEFT corner, a solid RED rectangle (#E53935) with rounded corners containing crisp white bold sans-serif tagline text. In the bottom-RIGHT corner, small discreet white product type caption. If seriesName is present, top-right shows series name in bold italic silver metallic style. ZERO floating specs across the image. Realistic person naturally using the product in its authentic setting.
      * headline: Short 2-5 word lifestyle tagline from the catalogue (or concise product tagline based strictly on the sheet)
      * STRICT: Slogan/tagline headline only. STRICTLY NO product specifications or technical data.
      * features: []
    - Slot 3: theme "specs_part_1", title "Feature Highlight 1"
      * Description: Exact buysanford.com single-feature focus. Dark atmospheric scene showcasing Banner Feature in action. Full-width red bottom banner showing ONLY Banner Feature (max 36 chars). Overlapping white circle with red ring on left containing one black line icon. Up to 3 supporting callouts (solid red circle icon + large white text) = 4 distinct verified points total in Slot 3. Optional white uppercase top headline (max 40 chars).
      * bannerFeature: Point 1 — strongest verified feature from catalogue (required, max 36 chars, e.g. "4L Capacity"). If the printed bullet is longer, write a concise short version preserving every number and unit accurately (e.g. "60-Minute Timer", "60°C to 200°C Temp"). NEVER cut mid-phrase.
      * callout1: Point 2 — second distinct verified feature for Slot 3 (max 32 chars, e.g. "10 Cooking Modes"). Use a concise short version preserving every number and unit.
      * callout2: Point 3 — third distinct verified feature for Slot 3 (max 32 chars, e.g. "60-Minute Timer"). Use a concise short version preserving every number and unit.
      * callout3: Point 4 — fourth distinct verified feature for Slot 3 (max 32 chars, e.g. "60°C to 200°C Temp"). Use a concise short version preserving every number and unit.
      * topHeadline: Optional uppercase headline (max 40 chars). STRICT: Only if an overarching headline or slogan is explicitly printed in the catalogue. If the catalogue gives NO headline, return "" (EMPTY STRING) so no top headline is drawn. DO NOT invent default headlines like "DESIGNED FOR EVERYDAY USE".
      * headline: Return "" (EMPTY STRING) if no headline is explicitly in the catalogue.
      * promoBanner: Same as bannerFeature
      * STRICT DEDUPLICATION: Do NOT repeat the product name or category in the banner. Zero overlap with Slot 4.
      * features: [Assigned specs for Feature Highlight 1]
    - Slot 4: theme "specs_part_2", title "Feature Highlight 2"
      * Description: Exact buysanford.com single-feature focus. Dark atmospheric scene showcasing second key feature. Full-width red bottom banner showing ONLY Banner Feature (max 36 chars). Overlapping white circle with red ring on left containing one black line icon. Up to 3 supporting callouts = 4 distinct verified points total in Slot 4 (different from Slot 3). Optional white uppercase top headline (max 40 chars).
      * bannerFeature: Point 1 — fifth distinct verified feature from catalogue (required, max 36 chars, e.g. "Digital Touch Control Panel"). Use a concise short version preserving every number and unit. NEVER cut mid-phrase.
      * callout1: Point 2 — sixth distinct verified feature for Slot 4 (max 32 chars, e.g. "1400W Heating"). Use a concise short version preserving every number and unit.
      * callout2: Point 3 — seventh distinct verified feature for Slot 4 (max 32 chars, e.g. "Auto Shut-Off"). Use a concise short version preserving every number and unit.
      * callout3: Point 4 — eighth distinct verified feature for Slot 4 (max 32 chars, e.g. "Overheat Protection"). Use a concise short version preserving every number and unit.
      * topHeadline: Optional uppercase headline (max 40 chars). STRICT: Only if explicitly printed in the catalogue; otherwise "" (EMPTY STRING) so no top headline is drawn. DO NOT invent default headlines like "BUILT FOR PERFORMANCE & RELIABILITY".
      * headline: Return "" (EMPTY STRING) if no headline is explicitly in the catalogue.
      * promoBanner: Same as bannerFeature
      * STRICT DEDUPLICATION: MUST NOT repeat or duplicate any feature (banner or callout) from Slot 3.
      * features: [Assigned specs for Feature Highlight 2]
    - Slot 5: theme "colors", title "Available Colour Models Only"
      * Description: Product lineup / swatches showing all available color models.
      * Note: If the catalogue does NOT specify multiple color options (i.e. product has only 1 color or no color options mentioned), leave "colors" empty or single color. Do NOT hallucinate fake colors.
      * Bottom Banner: Full-width solid red promotional strip with large white typography (e.g. "Light Weight and Easy to Carry").
      * promoBanner: Brand convenience message (e.g. "Light Weight and Easy to Carry")
      * STRICT: Show ONLY available color models. STRICTLY NO technical specifications.
      * features: [List of available color options]
    - Slot 6: theme "size_warranty", title "Unit Dimension & Warranty Only"
      * Description: Exact BuySanford style ("Unit Dimension" header in top left, dual-ribbon red/navy blue "1 YEAR SERVICE WARRANTY" badge in top right, crimson red dimension arrows for height, width, and depth, pale warm peach/pink pastel background).
      * STRICT: Show ONLY unit dimensions and official warranty ribbon. STRICTLY NO product weight, NO "what's in the box", NO cables/accessories, NO other specs.
      * features: [Dimension string, Warranty string]

CRITICAL RULES FOR UNIT VS PACKAGE DIMENSIONS (NEVER CONFUSE OR MIX THEM):
* UNIT dimensions belong strictly to the drawing of the PRODUCT itself (often next to "Unit Weight").
  PACKAGE dimensions belong strictly to the drawing of the BOX/CARTON (often next to "Package Weight"). Never mix them.
* Arrow mapping on the product:
  - Height = the VERTICAL arrow along the product.
  - Width = the HORIZONTAL arrow across the product base/front.
  - Depth = the ANGLED / PERSPECTIVE arrow showing product thickness/depth.
* Copy each number EXACTLY as printed on the sheet (including decimals like 45.5). Do not estimate, round, convert, or calculate.
* If a number is unreadable, ambiguous, or missing, return null for it and set confidence to "low".

Output MUST be valid JSON matching this schema:
{
  "productName": string,
  "modelNumber": string,
  "brand": string,
  "tagline": string,
  "seriesName": string,
  "fullFeatures": string[],
  "unitDimensions": {
    "heightMm": number | null,
    "widthMm": number | null,
    "depthMm": number | null,
    "sourceText": string,
    "confidence": "high" | "low"
  },
  "packageDimensions": {
    "heightMm": number | null,
    "widthMm": number | null,
    "depthMm": number | null,
    "sourceText": string,
    "confidence": "high" | "low"
  },
  "unitWeight": string,
  "packageWeight": string,
  "dimensions": string,
  "weight": string,
  "whatsInTheBox": string[],
  "warranty": string,
  "colors": string,
  "cropBox": { "ymin": number, "xmin": number, "ymax": number, "xmax": number },
  "slots": [
    {
      "slot": number,
      "theme": "hero" | "lifestyle" | "specs_part_1" | "specs_part_2" | "colors" | "size_warranty",
      "title": string,
      "headline": string,
      "bannerFeature": string,
      "callout1": string,
      "callout2": string,
      "callout3": string,
      "topHeadline": string,
      "promoBanner": string,
      "description": string,
      "features": string[]
    }
  ]
}`;

    const contentPayload: any[] = [
      {
        type: 'text',
        text: `Analyze this catalogue document (${fileName}) and return structured product information in JSON format:\n${extractedText ? `\nExtracted Text:\n${extractedText}\n` : ''}`,
      },
    ];

    if (catalogueImage) {
      const url =
        catalogueImage.startsWith('http://') ||
        catalogueImage.startsWith('https://') ||
        catalogueImage.startsWith('data:image/')
          ? catalogueImage
          : `data:image/jpeg;base64,${catalogueImage}`;
      contentPayload.push({
        type: 'image_url',
        image_url: { url, detail: 'high' },
      });
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: contentPayload },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.2,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI catalogue parsing error: ${errorText}`);
    }

    const completion = await response.json();
    let rawContent = completion.choices?.[0]?.message?.content || '{}';
    rawContent = rawContent.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const resultJson = JSON.parse(rawContent);

    // Normalize keys in case model returned snake_case
    const rawProductName = resultJson.productName || resultJson.product_name || resultJson.title || '';
    const rawModelNumber = resultJson.modelNumber || resultJson.model_number || resultJson.sku || resultJson.model || '';
    const rawBrand = resultJson.brand || 'Sanford';
    const rawTagline = resultJson.tagline || resultJson.slogan || '';
    const rawWeight = resultJson.weight || '';
    const rawWarranty = resultJson.warranty || '';
    const rawColors = resultJson.colors || resultJson.color || '';
    const rawWhatsInTheBox = Array.isArray(resultJson.whatsInTheBox)
      ? resultJson.whatsInTheBox
      : Array.isArray(resultJson.whats_in_the_box)
      ? resultJson.whats_in_the_box
      : [];
    const fullFeatures: string[] = Array.isArray(resultJson.fullFeatures)
      ? resultJson.fullFeatures
      : Array.isArray(resultJson.features)
      ? resultJson.features
      : [];

    // Parse package dimensions for reference only. Unit dimensions are ALWAYS entered manually
    // by the user before generating Slot 6 to prevent tiny schematic OCR misreads.
    const rawPkg = resultJson.packageDimensions || {};

    const toNullableNum = (v: any): number | null => {
      if (v === null || v === undefined || v === '') return null;
      const n = typeof v === 'number' ? v : parseFloat(String(v).replace(/[^0-9.]/g, ''));
      return isNaN(n) ? null : n;
    };

    const unitDims = {
      heightMm: null as number | null,
      widthMm: null as number | null,
      depthMm: null as number | null,
      sourceText: '',
      confidence: 'low' as 'high' | 'low',
    };

    const pkgDims = {
      heightMm: toNullableNum(rawPkg.heightMm),
      widthMm: toNullableNum(rawPkg.widthMm),
      depthMm: toNullableNum(rawPkg.depthMm),
      sourceText: typeof rawPkg.sourceText === 'string' ? rawPkg.sourceText.trim() : '',
      confidence: (rawPkg.confidence === 'high' ? 'high' : 'low') as 'high' | 'low',
    };

    const formattedUnitDimensions = '';

    resultJson.productName = rawProductName;
    resultJson.modelNumber = rawModelNumber;
    resultJson.brand = rawBrand;
    resultJson.tagline = rawTagline;
    resultJson.unitDimensions = unitDims;
    resultJson.packageDimensions = pkgDims;
    resultJson.unitWeight = resultJson.unitWeight || '';
    resultJson.packageWeight = resultJson.packageWeight || '';
    resultJson.dimensions = formattedUnitDimensions;
    resultJson.weight = rawWeight;
    resultJson.warranty = rawWarranty;
    resultJson.colors = rawColors;
    resultJson.whatsInTheBox = rawWhatsInTheBox;
    resultJson.fullFeatures = fullFeatures;

    // Post-process to strictly enforce BuySanford 6-image rule compliance

    const cleanBrandModel = (t?: string): string => {
      if (!t) return '';
      return t
        .replace(/\bSanford\b/gi, '')
        .replace(/\b[A-Z]{2,4}\d{4,}[A-Z0-9]*\b/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
    };

    // Filter out brand names/model codes and deduplicate bullet points case-insensitively
    const seenFeatures = new Set<string>();
    const sanitizedFeatures = fullFeatures
      .map((f) => cleanBrandModel(f))
      .filter((f) => {
        if (f.length <= 2) return false;
        const key = f.toLowerCase();
        if (seenFeatures.has(key)) return false;
        seenFeatures.add(key);
        return true;
      });

    // Strictly partition specifications 50/50 between Slot 3 and Slot 4 (Zero overlap!)
    const half = Math.ceil(sanitizedFeatures.length / 2);
    const specsPart1 = sanitizedFeatures.slice(0, half);
    const specsPart2 = sanitizedFeatures.slice(half);

    const colorsStr = resultJson.colors ? String(resultJson.colors).trim() : '';
    const colorItems = colorsStr ? colorsStr.split(/[,;/]+/).map((s: string) => cleanBrandModel(s)).filter(Boolean) : [];
    const hasMultipleColors = colorItems.length > 1;

    const sizeWarrantyFeatures: string[] = [];
    if (resultJson.dimensions) sizeWarrantyFeatures.push(resultJson.dimensions);
    if (resultJson.warranty) sizeWarrantyFeatures.push(resultJson.warranty);

    const cleanProductTitle = cleanBrandModel(resultJson.productName) || 'Product Overview';
    const cleanSeriesName = cleanBrandModel(resultJson.seriesName || '');
    const aiSlot3 = Array.isArray(resultJson.slots) ? resultJson.slots.find((s: any) => s?.slot === 3) : undefined;
    const aiSlot4 = Array.isArray(resultJson.slots) ? resultJson.slots.find((s: any) => s?.slot === 4) : undefined;
    // Rule 1: No default headlines. If the catalogue gives no headline, leave it empty.
    const slot3Headline = cleanBrandModel(aiSlot3?.headline || '');
    const slot4Headline = cleanBrandModel(aiSlot4?.headline || '');

    // Rule 2: Feature Highlight duplicate check:
    // A feature may appear only once across Slot 3 and Slot 4, counting banners AND callouts together.
    // Case-insensitive, and treat variations (e.g. "Adjustable timer" vs "Adjustable timer from 0 to 30 minutes")
    // as duplicate features.
    // If a verified feature is longer than the limit, use the concise short version from the model
    // that preserves numbers/units, or leave it empty so the user can type it. NEVER cut mid-phrase.
    const chosenFeatures: string[] = [];

    const isAlreadyChosen = (candidate?: string) => {
      if (!candidate || !candidate.trim()) return false;
      return chosenFeatures.some((chosen) => isDuplicateFeature(candidate, chosen));
    };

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

    const pickFeature = (
      preferredAiVal: string | undefined,
      maxLen: number,
      fallbackPool: string[] = sanitizedFeatures,
    ): string => {
      // 1. Try preferred AI extracted/shortened value
      const cleanAi = preferredAiVal ? cleanBrandModel(preferredAiVal).trim() : '';
      if (cleanAi && cleanAi.length <= maxLen && !isAlreadyChosen(cleanAi)) {
        chosenFeatures.push(cleanAi);
        return cleanAi;
      }

      // 2. Try verified catalogue features that already fit within maxLen
      for (const raw of fallbackPool) {
        const clean = cleanBrandModel(raw).trim();
        if (clean && clean.length <= maxLen && !isAlreadyChosen(clean)) {
          chosenFeatures.push(clean);
          return clean;
        }
      }

      // 3. Fallback: try a clean phrase before ':' or ',' from remaining verified features
      for (const raw of fallbackPool) {
        const clean = cleanBrandModel(raw).trim();
        if (!clean || isAlreadyChosen(clean)) continue;
        const head = clean.split(/[:;,]/)[0]?.trim() || '';
        if (head && head.length >= 4 && head.length <= maxLen && !isAlreadyChosen(head)) {
          chosenFeatures.push(head);
          return head;
        }
      }

      // 4. Final fallback: word-boundary trim so Slot 3 & Slot 4 still get 3 distinct features each
      for (const raw of fallbackPool) {
        const clean = cleanBrandModel(raw).trim();
        if (!clean || isAlreadyChosen(clean)) continue;
        const shortened = shortenToWordLimit(clean, maxLen);
        if (shortened && !isAlreadyChosen(shortened)) {
          chosenFeatures.push(shortened);
          return shortened;
        }
      }

      return '';
    };

    const s3Banner = pickFeature(aiSlot3?.bannerFeature, 36);
    const s3Callout1 = pickFeature(aiSlot3?.callout1, 32);
    const s3Callout2 = pickFeature(aiSlot3?.callout2, 32);
    const s3Callout3 = pickFeature(aiSlot3?.callout3, 32);
    const s4Banner = pickFeature(aiSlot4?.bannerFeature, 36);
    const s4Callout1 = pickFeature(aiSlot4?.callout1, 32);
    const s4Callout2 = pickFeature(aiSlot4?.callout2, 32);
    const s4Callout3 = pickFeature(aiSlot4?.callout3, 32);

    const s3ChosenAll = [s3Banner, s3Callout1, s3Callout2, s3Callout3].filter(Boolean);
    const s4ChosenAll = [s4Banner, s4Callout1, s4Callout2, s4Callout3].filter(Boolean);
    const matchesAny = (text: string, list: string[]) => list.some((c) => isDuplicateFeature(text, c));
    const slot3FeaturesFinal = Array.from(
      new Set([
        ...s3ChosenAll,
        ...specsPart1.filter((f) => !matchesAny(f, s4ChosenAll) && !matchesAny(f, s3ChosenAll)),
      ]),
    );
    const slot4FeaturesFinal = Array.from(
      new Set([
        ...s4ChosenAll,
        ...specsPart2.filter((f) => !matchesAny(f, s3ChosenAll) && !matchesAny(f, s4ChosenAll)),
      ]),
    );

    const s3TopRaw = cleanBrandModel(aiSlot3?.topHeadline || '');
    const s4TopRaw = cleanBrandModel(aiSlot4?.topHeadline || '');
    const s3TopHeadline = s3TopRaw.length <= 40 ? s3TopRaw : '';
    const s4TopHeadline = s4TopRaw.length <= 40 ? s4TopRaw : '';

    const strictSlots = [
      {
        slot: 1,
        theme: 'hero',
        title: 'Hero Studio View (White Background)',
        headline: '',
        description: 'Pure seamless white background (#FFFFFF) with studio softbox lighting and soft floor shadow. Strictly NO text, badges, or specs.',
        features: [],
      },
      {
        slot: 2,
        theme: 'lifestyle',
        title: 'Lifestyle In-Use (No Specs)',
        headline: cleanBrandModel(resultJson.tagline) || 'Built to Be Your Everyday Companion.',
        seriesName: cleanSeriesName,
        description: 'Exact BuySanford store template: Real person in-use scene, top-left solid red corner card with rounded corners, top-right series name (if filled), bottom-right discreet product caption.',
        features: [],
      },
      {
        slot: 3,
        theme: 'specs_part_1',
        title: 'Feature Highlight 1',
        headline: slot3Headline,
        bannerFeature: s3Banner,
        callout1: s3Callout1,
        callout2: s3Callout2,
        callout3: s3Callout3,
        topHeadline: s3TopHeadline,
        promoBanner: s3Banner,
        seriesName: cleanSeriesName,
        description: 'buysanford.com single-feature focus: Dark atmospheric scene, full-width red bottom banner plus up to 3 supporting callouts (4 distinct verified points total).',
        features: slot3FeaturesFinal,
        excludedFeatures: slot4FeaturesFinal,
      },
      {
        slot: 4,
        theme: 'specs_part_2',
        title: 'Feature Highlight 2',
        headline: slot4Headline,
        bannerFeature: s4Banner,
        callout1: s4Callout1,
        callout2: s4Callout2,
        callout3: s4Callout3,
        topHeadline: s4TopHeadline,
        promoBanner: s4Banner,
        seriesName: cleanSeriesName,
        description: 'buysanford.com single-feature focus: Dark atmospheric scene, full-width red bottom banner plus up to 3 supporting callouts (4 distinct verified points total).',
        features: slot4FeaturesFinal,
        excludedFeatures: slot3FeaturesFinal,
      },
      {
        slot: 5,
        theme: 'colors',
        title: 'Available Colour Models Only',
        headline: hasMultipleColors ? 'Available Colors' : '',
        promoBanner: hasMultipleColors ? 'Available in Multiple Attractive Colors' : '',
        description: hasMultipleColors
          ? 'Product lineup in available color finishes; full-width solid red bottom promotional banner with white typography. Strictly NO brand name and NO model number.'
          : 'Single color product — Slot 5 is skipped because there are no multiple colour options.',
        features: colorItems,
      },
      {
        slot: 6,
        theme: 'size_warranty',
        title: 'Unit Dimension & Warranty Only',
        headline: 'Unit Dimension',
        description: 'Exact BuySanford style: Pale warm pastel background, "Unit Dimension" header in top left, red/navy 1-Year Warranty ribbon badge in top right, crimson red double-ended arrows (<--->) for height/width/depth. Strictly NO weight, NO box contents, NO brand name, and NO model number.',
        features: sizeWarrantyFeatures,
        dimensions: resultJson.dimensions,
        warranty: resultJson.warranty,
      },
    ];

    resultJson.seriesName = cleanSeriesName;
    resultJson.fullFeatures = sanitizedFeatures;
    resultJson.colors = colorsStr;
    resultJson.hasMultipleColors = hasMultipleColors;
    resultJson.slots = strictSlots;

    return res.status(200).json(resultJson);
  } catch (err: any) {
    console.error('Error in parse-catalogue:', err);
    return res.status(500).json({
      error: err.message || 'Failed to parse catalogue.',
    });
  }
}

