import { isDuplicateFeature } from './featureDeduplication.js';

export function parseDimensionMeasurements(dimStr?: string): { height: string; width: string; depth: string } {
  if (!dimStr || !dimStr.trim()) return { height: '', width: '', depth: '' };

  const clean = dimStr.trim();
  const unit = clean.toLowerCase().includes('cm') ? 'cm' : 'mm';

  // 1. Look for explicit (W), (D), (H) or (Width), (Depth), (Height) tags
  const wMatch =
    clean.match(/(\d+(?:\.\d+)?)\s*(?:mm|cm|in|inch|inches)?\s*\((?:W|width)\)/i) ||
    clean.match(/\((?:W|width)\)\s*(\d+(?:\.\d+)?)/i) ||
    clean.match(/\b(?:W|width)\s*[:=]\s*(\d+(?:\.\d+)?)/i);

  const dMatch =
    clean.match(/(\d+(?:\.\d+)?)\s*(?:mm|cm|in|inch|inches)?\s*\((?:D|depth|T|thickness)\)/i) ||
    clean.match(/\((?:D|depth|T|thickness)\)\s*(\d+(?:\.\d+)?)/i) ||
    clean.match(/\b(?:D|depth|thickness)\s*[:=]\s*(\d+(?:\.\d+)?)/i);

  const hMatch =
    clean.match(/(\d+(?:\.\d+)?)\s*(?:mm|cm|in|inch|inches)?\s*\((?:H|height)\)/i) ||
    clean.match(/\((?:H|height)\)\s*(\d+(?:\.\d+)?)/i) ||
    clean.match(/\b(?:H|height)\s*[:=]\s*(\d+(?:\.\d+)?)/i);

  if (wMatch || dMatch || hMatch) {
    return {
      width: wMatch ? `${wMatch[1]}${unit}` : '',
      depth: dMatch ? `${dMatch[1]}${unit}` : '',
      height: hMatch ? `${hMatch[1]}${unit}` : '',
    };
  }

  // 2. Fallback: Parse 3 numbers in standard format without sorting: Width x Depth x Height
  const matches = clean.match(/(\d+(?:\.\d+)?)/g);
  if (matches && matches.length >= 3) {
    const rawNums = matches.map((m) => parseFloat(m)).filter((n) => !isNaN(n));
    if (rawNums.length >= 3) {
      return {
        width: `${rawNums[0]}${unit}`,
        depth: `${rawNums[1]}${unit}`,
        height: `${rawNums[2]}${unit}`,
      };
    }
  }

  return { height: '', width: '', depth: '' };
}

export const PRODUCT_ACCURACY_BLOCK = `STRICT CATALOG ADHERENCE & HARDWARE ACCURACY (ZERO HALLUCINATIONS):
- Treat the uploaded product photograph and the provided catalog specifications as the STRICT, EXCLUSIVE source of truth.
- Faithfully preserve the product's exact shape, proportions, colors, materials, texture, buttons, switches, ports, branding, labels, and visible components from the reference photo.
- STRICT NEGATIVE HARDWARE RULE — DO NOT INVENT OR ADD UNLISTED FEATURES:
  * NEVER add fake digital displays, numeric LED screens (e.g. "100"), LCD panels, touchscreens, or illuminated readouts unless explicitly mentioned in the supplied specifications AND visibly present on the product photo.
  * NEVER invent unmentioned USB ports (such as extra USB-A or Type-C ports), extra control buttons, hinges, 90-degree folding mechanisms, or cooling plates that are not in the supplied specifications.
  * NEVER invent performance metrics, certifications, or technical capabilities not explicitly supplied.`;

export const PRECISE_POINTER_MAPPING_BLOCK = `PRECISE 1-TO-1 CALLOUT POINTER & INSET MAPPING RULE:
- When rendering any pointer lines, leader arrows, or circular zoom-in insets connecting labels/icons to product parts:
  1. STRICT 1-TO-1 MAPPING: Every pointer line or zoom inset MUST map uniquely and accurately to its exact corresponding physical component (e.g., a "Type-C" callout points strictly to the Type-C port; a "USB-A" callout points strictly to the USB-A port; an "LED Indicator" callout points solely to the pinhole LED indicator dot).
  2. NO AMBIGUOUS OR MULTI-TARGET POINTERS: Strictly forbid branching, forked, overlapping, or ambiguous pointer lines that connect one label to multiple unrelated ports/components.
  3. ONLY POINT TO VERIFIED REAL PARTS: Never draw pointer lines or zoom-in detail circles for hardware features that do not exist on the physical product.`;

export const SHARP_SANS_TYPOGRAPHY_BLOCK = `MANDATORY TYPOGRAPHY & FONT MANDATE (SHARP SANS ONLY):
- ALL text, headlines, marketing slogans, specification callouts, labels, numbers, promotional banners, and dimensional measurements rendered anywhere on the image MUST STRICTLY USE THE "Sharp Sans" FONT FAMILY ONLY.
- Font characteristics: "Sharp Sans" is a geometric, contemporary sans-serif typeface with circular counters, sharp modern apexes/vertices, clean lines, and high legibility.
- Use "Sharp Sans Bold" or "Sharp Sans Semibold" for all headlines, banner titles, badge text, and callout headers.
- Use "Sharp Sans Medium" or "Sharp Sans Regular" for supporting body text, slogans, and dimension units.
- STRICT NEGATIVE CONSTRAINT: Absolutely DO NOT use Arial, Helvetica, Roboto, Times New Roman, Georgia, serif fonts, script, handwriting, rounded bubble fonts, or generic system fonts. Every single letter and digit on the image MUST be rendered strictly in "Sharp Sans" font.`;

export const SHOPIFY_TYPOGRAPHY_COMPLIANCE_BLOCK = `SHOPIFY BRAND TYPOGRAPHY & FONT COMPLIANCE RULE (EXCLUSIVE SHARP SANS — ZERO FALLBACKS):
1. MANDATORY EXCLUSIVE FONT FAMILY ("Sharp Sans" ONLY):
   - Always render ALL text elements across this Shopify store asset exclusively in the "Sharp Sans" typeface family.
   - This applies strictly and without exception to EVERY text layer: headings, subheadings, Key Features graphics, specification overlays, feature lists, callout labels, pointer annotations, circular badges, corner cards, warranty ribbons, dimension numbers/units, swatch labels, and marketing banners.
2. GEOMETRIC CHARACTERISTICS & WEIGHT HIERARCHY:
   - Maintain true "Sharp Sans" geometric letterforms: clean circular counters ("O", "e", "a"), flat horizontal/vertical cut terminals, sharp modern pointed vertices ("A", "V", "W", "M"), open aperture curves, and tight balanced kerning.
   - Headings, banner titles, warranty ribbons, badge headlines, and spec values: "Sharp Sans Bold" or "Sharp Sans Semibold".
   - Subheadings, feature descriptions, callout labels, pointer annotations, slogans, and dimension units: "Sharp Sans Medium" or "Sharp Sans Regular".
3. STRICT NO-SUBSTITUTION & ZERO-FALLBACK ENFORCEMENT:
   - NEVER substitute, fall back to, mix, or approximate using ANY other font family — strictly FORBIDDEN: Arial, Helvetica, Roboto, Inter, Open Sans, Segoe UI, Montserrat fallback glyphs, system default sans-serif, serif fonts (Times New Roman, Georgia), monospace, script, condensed grotesque, or rounded bubble fonts.
   - Every single character, letter, digit, symbol, and unit anywhere on this Shopify image MUST strictly utilize "Sharp Sans" for 100% brand consistency.`;

export const NO_BRAND_OR_MODEL_RULE = `STRICT RULE - NO BRAND NAME & NO MODEL NUMBER TEXT:
- ABSOLUTELY DO NOT WRITE THE BRAND NAME (e.g. "Sanford" or any brand name) AS GRAPHICAL TEXT ON THE IMAGE.
- ABSOLUTELY DO NOT WRITE THE MODEL NUMBER OR ANY MODEL CODE/NUMBER ON THE IMAGE.
- STRICTLY FORBIDDEN: Do not create any brand name header, model number badge, model tag box, or "[SF...]" callout.
- The only branding allowed is whatever factory logo is already physically molded onto the source product in the reference photo.
- All text added to the image (callouts, headlines, banners, labels) must describe functional features and benefits ONLY.`;

export function splitPointTitleSubtitle(raw: string): { title: string; subtitle: string } {
  const clean = raw.trim();
  if (!clean) return { title: '', subtitle: '' };
  if (clean.includes(':')) {
    const [head, ...rest] = clean.split(':');
    return { title: head.trim(), subtitle: rest.join(':').trim() };
  }
  const withMatch = clean.match(/^(.+?)\s+(with|for|in)\s+(.+)$/i);
  if (withMatch && withMatch[1].length >= 4 && withMatch[3].length >= 3) {
    return { title: withMatch[1].trim(), subtitle: `${withMatch[2]} ${withMatch[3]}`.trim() };
  }
  const words = clean.split(/\s+/);
  if (words.length >= 4) {
    const cut = Math.min(2, words.length - 2);
    return { title: words.slice(0, cut).join(' '), subtitle: words.slice(cut).join(' ') };
  }
  return { title: clean, subtitle: '' };
}

export function buildSanfordSlotPrompt(params: {
  productName: string;
  theme: 'hero' | 'lifestyle' | 'specs_part_1' | 'specs_part_2' | 'colors' | 'feature_highlight_extra' | 'size_warranty' | 'poster' | string;
  slotTitle: string;
  headline?: string;
  promoBanner?: string;
  bannerFeature?: string;
  callout1?: string;
  callout2?: string;
  callout3?: string;
  topHeadline?: string;
  seriesName?: string;
  brand?: string;
  modelNumber?: string;
  features: string[];
  excludedFeatures?: string[];
  dimensions?: string;
  weight?: string;
  whatsInTheBox?: string[];
  warranty?: string;
  colors?: string;
  accentColor?: string;
  background?: string;
  sanfordStyle?: 'classic_red' | 'modern_clean' | 'editorial_tech';
}): string {
  const {
    productName,
    theme,
    slotTitle,
    headline,
    promoBanner,
    bannerFeature,
    callout1,
    callout2,
    callout3,
    topHeadline,
    seriesName,
    brand = 'Sanford',
    modelNumber = '',
    features,
    excludedFeatures = [],
    dimensions,
    weight,
    whatsInTheBox,
    warranty,
    colors,
    accentColor,
    background,
    sanfordStyle = 'classic_red',
  } = params;

  // Clean brand name and model number regexes
  const brandRegex = new RegExp(`\\b${brand}\\b`, 'gi');
  const modelRegex = modelNumber
    ? new RegExp(`\\b${modelNumber}\\b`, 'gi')
    : /\b[A-Z]{2,4}\d{4,}[A-Z0-9]*\b/gi;

  const cleanText = (t?: string): string => {
    if (!t) return '';
    return t
      .replace(brandRegex, '')
      .replace(modelRegex, '')
      .replace(/\bSanford\b/gi, '')
      .replace(/\b[A-Z]{2,4}\d{4,}[A-Z0-9]*\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const cleanProductTitle = cleanText(productName) || productName;
  const cleanHeadline = cleanText(headline) || headline;
  const cleanPromoBanner = cleanText(promoBanner) || promoBanner;
  const cleanBanner = cleanText(bannerFeature);
  const cleanCallout1 = cleanText(callout1);
  const cleanCallout2 = cleanText(callout2);
  const cleanCallout3 = cleanText(callout3);
  const cleanTopHeadline = cleanText(topHeadline);
  const cleanSeries = cleanText(seriesName);

  // Deduplicate cleaned features strictly
  const seenFeat = new Set<string>();
  const cleanedFeatures: string[] = [];
  for (const f of features) {
    const cleaned = cleanText(f);
    if (cleaned.length > 2) {
      const key = cleaned.toLowerCase();
      if (!seenFeat.has(key)) {
        seenFeat.add(key);
        cleanedFeatures.push(cleaned);
      }
    }
  }

  // Deduplicate excluded features (making sure none overlap with cleanedFeatures)
  const cleanExcluded: string[] = [];
  const seenExcl = new Set<string>();
  for (const ex of excludedFeatures) {
    const cleaned = cleanText(ex);
    if (cleaned.length > 2) {
      const key = cleaned.toLowerCase();
      if (!seenFeat.has(key) && !seenExcl.has(key)) {
        seenExcl.add(key);
        cleanExcluded.push(cleaned);
      }
    }
  }

  const featureListStr = cleanedFeatures.join('; ');

  // Robust check to prevent any technical specification or duplicate feature from appearing as a headline or banner
  const isDuplicateOrTechnicalSpec = (text?: string, featureList: string[] = []): boolean => {
    if (!text) return true;
    const clean = text.toLowerCase().trim();
    if (!clean) return true;

    // Direct or partial match with any bullet feature
    for (const feat of featureList) {
      const f = feat.toLowerCase().trim();
      if (!f) continue;
      if (clean === f || clean.includes(f) || f.includes(clean)) {
        return true;
      }
    }

    // Technical spec keywords that belong ONLY in upper-left badges, never in context slogans
    const specKeywords = [
      'charge', 'charging', 'battery', 'mah', 'rpm', 'watt', 'volt', 'speed', 'gear',
      'blade', 'motor', 'hours', 'hour', 'timer', 'fold', 'folding', 'cable', 'lanyard',
      'usb', 'type-c', 'level', 'dimension', 'weight', 'cold plate', 'screen', 'led'
    ];

    for (const kw of specKeywords) {
      if (new RegExp(`\\b${kw}\\b`, 'i').test(clean)) {
        return true;
      }
    }

    return false;
  };

  const bgDesc = background === 'pale tint' ? 'pale tinted, clean' : 'pure seamless white';
  const accentLine = accentColor && accentColor !== 'Auto' ? `Use ${accentColor} as the subtle accent color.` : '';

  let specificStyle = '';

  switch (theme) {
    case 'hero':
      specificStyle = `SLOT 1: HERO STUDIO VIEW (PURE WHITE BACKGROUND)
- Make the product the undisputed hero, centered at a clean front or three-quarter angle.
- Clean pure seamless white (#FFFFFF) studio background with soft, natural contact floor shadow.
- Studio softbox lighting creating crisp highlights on the product's metallic and matte surfaces.
- STRICT CONSTRAINT: ABSOLUTELY NO text, NO numbers, NO specifications, NO badges, NO watermarks, NO icons. Flawless commercial product photograph on pure white only.`;
      break;

    case 'lifestyle': {
      // 1. Prepare Top-Left Red Badge Tagline (e.g. "Built to Be\nYour Ultimate\nNight\nCompanion.")
      let rawTagline = cleanHeadline;
      if (!rawTagline || isDuplicateOrTechnicalSpec(rawTagline, cleanedFeatures)) {
        const baseName = cleanProductTitle.replace(/\b(sanford|sf\d+[a-z0-9]*)\b/gi, '').trim();
        if (/fan|cooling|air|ventilator/i.test(baseName)) {
          rawTagline = 'Built to Be Your Ultimate Cooling Companion.';
        } else if (/lantern|light|torch|lamp|emergency/i.test(baseName)) {
          rawTagline = 'Built to Be Your Ultimate Night Companion.';
        } else if (/grinder|mixer|blender|juicer|chopper/i.test(baseName)) {
          rawTagline = 'Built to Be Your Ultimate Kitchen Companion.';
        } else if (/kettle|cooker|oven|fryer|toaster|stove/i.test(baseName)) {
          rawTagline = 'Built to Be Your Ultimate Cooking Companion.';
        } else if (/iron|steamer/i.test(baseName)) {
          rawTagline = 'Built to Be Your Ultimate Wardrobe Companion.';
        } else {
          rawTagline = `Built to Be Your Ultimate ${baseName || 'Everyday'} Companion.`;
        }
      }

      // Format tagline into 2 to 4 clean, punchy lines for the top-left red rounded card
      const words = rawTagline.split(' ').filter(Boolean);
      let badgeTextLines: string;
      if (words.length <= 4) {
        badgeTextLines = words.join('\n');
      } else if (words.length <= 7) {
        const mid = Math.ceil(words.length / 2);
        badgeTextLines = `${words.slice(0, mid).join(' ')}\n${words.slice(mid).join(' ')}`;
      } else {
        const p1 = Math.ceil(words.length / 3);
        const p2 = Math.ceil((2 * words.length) / 3);
        badgeTextLines = `${words.slice(0, p1).join(' ')}\n${words.slice(p1, p2).join(' ')}\n${words.slice(p2).join(' ')}`;
      }

      // 2. Prepare Product Type / Caption for Bottom-Right Corner (Change 5)
      const cleanProductType = cleanProductTitle
        .replace(/\b(sanford|sf\d+[a-z0-9]*)\b/gi, '')
        .replace(/["']/g, '')
        .trim();

      // 3. Optional Series Logo for Top-Right (Change 6)
      const seriesLogoSection = cleanSeries
        ? `  2. TOP-RIGHT SERIES / PRODUCT LINE BADGE (BOLD ITALIC SILVER METALLIC):
     * Position: Pinned to the top-right corner of the canvas.
     * Styling: Bold italic silver metallic typography strictly in "Sharp Sans Bold Italic": "${cleanSeries.toUpperCase()}".
     * High-end brushed silver chrome metallic sheen with subtle bevel highlights.`
        : `  2. TOP-RIGHT CORNER (CLEAN - NO SERIES NAME):
     * Keep the top-right corner clean with NO text, logo, or badge.
     * STRICT CONSTRAINT: Do NOT invent or render any series name or product line.`;

      // 4. Dynamic lifestyle scene setting based on product category
      let sceneEnvironment = '';
      if (/lantern|light|torch|lamp|emergency/i.test(cleanProductTitle)) {
        sceneEnvironment = 'Outdoor evening campsite with lit tent and pine trees, or warm atmospheric room during evening. A person in outdoor jacket or casual wear holding or placing the glowing lantern, with warm luminous light illuminating their face and surroundings.';
      } else if (/fan|cooling|air|ventilator/i.test(cleanProductTitle)) {
        sceneEnvironment = 'Bright, clean, modern indoor living room or study desk with laptop and notebook. A relaxed, smiling person comfortably sitting at the desk or sofa, enjoying refreshing cooling breeze from the running fan placed near them.';
      } else if (/grinder|mixer|blender|juicer|kettle|cooker|oven|fryer/i.test(cleanProductTitle)) {
        sceneEnvironment = 'Sleek, bright modern kitchen countertop with fresh ingredients nearby. A smiling home cook actively using or preparing food/drinks with the appliance in realistic action.';
      } else {
        sceneEnvironment = 'Bright, authentic contemporary living space. A person actively and naturally interacting with the product in its everyday context.';
      }

      const modelLine = modelNumber
        ? `  * Do NOT write "${modelNumber}" or any model code anywhere on the picture.`
        : `  * Do NOT write any model code or model number anywhere on the picture.`;

      specificStyle = `SLOT 2: LIFESTYLE & IN-USE SCENE (EXACT BUYSANFORD STORE REFERENCE TEMPLATE)
- MANDATORY BUYSANFORD BRAND TEMPLATE:
  1. TOP-LEFT SOLID RED CORNER BADGE (BRAND LIFESTYLE HEADLINE):
     * Position: Pinned directly to the TOP-LEFT corner of the image canvas (top: 0, left: 0), flush with the top and left edges.
     * Shape: Solid vibrant RED rectangular card (#C8281E / #E52414 / Sanford Crimson Red).
     * Distinct Corner Geometry: The bottom-right corner of this red card is prominently rounded (border-bottom-right-radius: ~36px / rounded-br-3xl). The top edge, left edge, and top-right corner are rectangular and flush with the frame.
     * Typography: Crisp, high-contrast, bold pure WHITE heading text (#FFFFFF) strictly in "Sharp Sans Bold" font (NO Arial, Helvetica, or Roboto substitution):
"${badgeTextLines}"
     * Formatting: Left-aligned with comfortable padding inside the red card, 2 to 4 clean lines, ending with a period.

${seriesLogoSection}

  3. BOTTOM-RIGHT PRODUCT TYPE CAPTION (DISCREET WHITE TEXT ONLY):
     * Position: Pinned subtly to the bottom-right corner of the canvas.
     * Style: Clean, modest, discreet pure WHITE caption text in "Sharp Sans Medium" font: "${cleanProductType}".
     * STRICT CONSTRAINT: Never put this in a red banner or colored box. Pure floating white caption only.

- SCENE & COMPOSITION (PHOTOREALISTIC COMMERCIAL LIFESTYLE IN-USE):
  * Setting: ${sceneEnvironment}
  * Model: A real, natural human model actively using, holding, or enjoying the product in realistic everyday context.
  * Active Product State: The product must be turned on and operational (lantern glowing with luminous light, fan blowing air, blender active).
  * Product Fidelity: The product must accurately match the uploaded source reference photograph in shape, proportions, materials, colors, and components.
  * Photographic Quality: Commercial lifestyle advertising standard, cinematic depth of field, authentic environment, sharp focus on the product and person.

- STRICT NEGATIVE CONSTRAINTS (CRITICAL):
  * ABSOLUTELY NO technical specification callouts, NO bullet points, NO circular badges, NO battery/power numbers, NO dimension arrows.
  * ABSOLUTELY NO BRAND NAME ("Sanford") written on the canvas.
  * ABSOLUTELY NO MODEL NUMBER (${modelNumber || 'SF...'}) written on the canvas.
${modelLine}
  * ABSOLUTELY NO RED BANNER AT THE BOTTOM (red banners belong exclusively to Feature Highlight slots).
  * STRICT TYPOGRAPHY RULE: Do NOT substitute or fall back to Arial, Helvetica, Roboto, or any non-Sharp-Sans font.
  * NO other floating text anywhere else on the image.`;
      break;
    }

    case 'specs_part_1':
    case 'specs_part_2':
    case 'feature_highlight_1':
    case 'feature_highlight_2': {
      const isPart1 = theme === 'specs_part_1' || theme === 'feature_highlight_1' || slotTitle.includes('1');
      const slotNumLabel = isPart1 ? 'SLOT 3: FEATURE HIGHLIGHT 1' : 'SLOT 4: FEATURE HIGHLIGHT 2';

      // 1. Resolve Banner Feature (max 40 characters, e.g. "4L Capacity", "Adjustable Zoom Function")
      let resolvedBanner = cleanBanner;
      if (!resolvedBanner) {
        const nonTitleFeature = cleanedFeatures.find(
          (f) => f.length <= 40 && f.toLowerCase() !== cleanProductTitle.toLowerCase() && !cleanProductTitle.toLowerCase().includes(f.toLowerCase())
        );
        resolvedBanner = nonTitleFeature || (cleanPromoBanner && cleanPromoBanner.length <= 40 && cleanPromoBanner.toLowerCase() !== cleanProductTitle.toLowerCase() ? cleanPromoBanner : '');
      }

      // 2. Resolve Supporting Callouts (TARGET: 3 distinct supporting callouts so each slot shows up to 4 points total: 1 banner + 3 callouts)
      const isExcludedByOtherSlot = (cand: string) =>
        cleanExcluded.some((ex) => isDuplicateFeature(cand, ex));
      const nonDuplicateCandidates = cleanedFeatures.filter(
        (f) => f.length <= 35 && !isDuplicateFeature(f, resolvedBanner) && !isExcludedByOtherSlot(f)
      );
      let resolvedCallout1 = cleanCallout1 || nonDuplicateCandidates[0] || '';
      if (isDuplicateFeature(resolvedCallout1, resolvedBanner)) {
        resolvedCallout1 = nonDuplicateCandidates.find((f) => !isDuplicateFeature(f, resolvedBanner)) || '';
      }
      let resolvedCallout2 = cleanCallout2 || nonDuplicateCandidates.find((f) => !isDuplicateFeature(f, resolvedBanner) && !isDuplicateFeature(f, resolvedCallout1)) || '';
      if (isDuplicateFeature(resolvedCallout2, resolvedBanner) || isDuplicateFeature(resolvedCallout2, resolvedCallout1)) {
        resolvedCallout2 = nonDuplicateCandidates.find((f) => !isDuplicateFeature(f, resolvedBanner) && !isDuplicateFeature(f, resolvedCallout1)) || '';
      }
      let resolvedCallout3 = cleanCallout3 || nonDuplicateCandidates.find((f) => !isDuplicateFeature(f, resolvedBanner) && !isDuplicateFeature(f, resolvedCallout1) && !isDuplicateFeature(f, resolvedCallout2)) || '';
      if (isDuplicateFeature(resolvedCallout3, resolvedBanner) || isDuplicateFeature(resolvedCallout3, resolvedCallout1) || isDuplicateFeature(resolvedCallout3, resolvedCallout2)) {
        resolvedCallout3 = nonDuplicateCandidates.find((f) => !isDuplicateFeature(f, resolvedBanner) && !isDuplicateFeature(f, resolvedCallout1) && !isDuplicateFeature(f, resolvedCallout2)) || '';
      }

      // 3. Resolve Top Headline (optional, max 40 characters, e.g. "FOCUS THE TARGET!")
      let resolvedTopHeadline = cleanTopHeadline;
      if (!resolvedTopHeadline && cleanHeadline && cleanHeadline.toLowerCase() !== cleanProductTitle.toLowerCase() && !isDuplicateOrTechnicalSpec(cleanHeadline, [resolvedBanner])) {
        resolvedTopHeadline = cleanHeadline;
      }
      if (resolvedTopHeadline && resolvedTopHeadline.length > 40) {
        resolvedTopHeadline = '';
      }

      // 4. Series Logo in top-right (Change 6)
      const seriesSection = cleanSeries
        ? `  * TOP-RIGHT SERIES / PRODUCT LINE BADGE: In the top-right corner, render "${cleanSeries.toUpperCase()}" in bold italic silver metallic typography strictly in "Sharp Sans Bold Italic" font with subtle brushed chrome highlights.`
        : `  * TOP-RIGHT AREA: Completely clean. Do NOT render any series name, logo, or badge in the top-right corner. NEVER invent a series name.`;

      // 5. Callouts presentation (up to 3 callouts + 1 banner = 4 points total)
      const calloutItems: string[] = [];
      if (resolvedCallout1) calloutItems.push(resolvedCallout1);
      if (resolvedCallout2) calloutItems.push(resolvedCallout2);
      if (resolvedCallout3) calloutItems.push(resolvedCallout3);

      const headlineSection = resolvedTopHeadline
        ? `  * TOP HEADLINE: Display "${resolvedTopHeadline.toUpperCase()}" in clean, bold, large pure WHITE uppercase typography strictly in "Sharp Sans Bold" font at the top of the image (above or instead of callouts).`
        : '';

      const excludedSection = cleanExcluded.length > 0
        ? `\n- FORBIDDEN DUPLICATES (ASSIGNED EXCLUSIVELY TO THE OTHER FEATURE HIGHLIGHT SLOT):\n  * The following features belong strictly to the OTHER feature slot and MUST NOT appear anywhere on this image (neither in banner, callouts, or annotations):\n    [ ${cleanExcluded.join(' | ')} ]`
        : '';

      const modelLine = modelNumber
        ? `  * Do NOT write "${modelNumber}" or any model code/number anywhere on the picture.`
        : `  * Do NOT write any model code or number anywhere on the picture.`;

      const allAssignedPoints = [resolvedBanner, ...calloutItems].filter(Boolean);
      const formattedPoints = allAssignedPoints.map((pt, idx) => {
        const { title, subtitle } = splitPointTitleSubtitle(pt);
        return subtitle
          ? `    ${idx + 1}. Bold "Sharp Sans Bold" title: "${title}" + lighter "Sharp Sans Regular" subtitle directly underneath: "${subtitle}"`
          : `    ${idx + 1}. Bold "Sharp Sans Bold" title: "${title}"`;
      }).join('\n');

      if (sanfordStyle === 'modern_clean') {
        specificStyle = isPart1
          ? `${slotNumLabel} (BUYSANFORD MODERN CLEAN STYLE — PATTERNED AFTER SF2450AF-03)
- NO RED BOTTOM BANNER: Do NOT draw a full-width red strip along the bottom edge.
- LEFT-COLUMN STACKED ICON BADGES (DISPLAY ALL ${allAssignedPoints.length} ASSIGNED POINTS CLEARLY):
  * Align all ${allAssignedPoints.length} verified feature rows cleanly down the upper-left side over the dark background, separated by thin crisp white horizontal hairline divider lines:
${formattedPoints}
  * Each row has a solid vibrant RED circular icon badge (#E52414) with a crisp white minimalist line icon on the left, paired with high-contrast pure white "Sharp Sans" typography on the right.
${headlineSection}
${seriesSection}
- SCENE & COMPOSITION:
  * Dark, moody, authentic commercial environment (e.g., sleek dark kitchen/home backdrop) showcasing the product in active realistic use with natural context props.
  * Product placed prominently lower-right/center so the left-column icons sit over clean dark negative space.
  * Product must be 100% identical to the uploaded reference photo.
- STRICT NEGATIVE CONSTRAINTS:
  * Render ALL ${allAssignedPoints.length} assigned points — do NOT drop, merge, or invent any feature.
  * ABSOLUTELY NO brand name ("Sanford") text overlay and NO model number (${modelNumber || 'SF...'}).
${modelLine}
  * STRICT "Sharp Sans" font family ONLY (bold title + lighter regular subtitle).
${excludedSection}`
          : `${slotNumLabel} (BUYSANFORD MODERN CLEAN 2×2 GRID STYLE — PATTERNED AFTER SF2450AF-04)
- NO RED BOTTOM BANNER: Do NOT draw a full-width red strip along the bottom edge.
- TOP 2×2 ICON GRID (DISPLAY ALL ${allAssignedPoints.length} ASSIGNED POINTS CLEARLY):
  * Across the top band over pure black/deep charcoal negative space, arrange all ${allAssignedPoints.length} verified points in a crisp 2-column × 2-row grid with subtle thin vertical hairline dividers between the left and right columns:
${formattedPoints}
  * Each grid cell has a solid vibrant RED circular icon badge (#E52414) with a crisp white minimalist icon, paired with high-contrast white "Sharp Sans Bold" title + lighter "Sharp Sans Regular" subtitle.
${headlineSection}
${seriesSection}
- VISUAL DETAIL INSET & SCENE:
  * Dramatic pure black / deep charcoal commercial studio lighting showing the product dynamically in the lower-right/center.
  * On the lower-left side, include one clean rounded-rectangle zoom-in/detail inset highlighting a real visible component or active action on the product, with a small rounded red pill caption matching the primary verified feature ("${resolvedBanner || allAssignedPoints[0] || ''}").
  * Keep every physical component 100% faithful to the uploaded reference photo (never invent hidden displays or extra parts).
- STRICT NEGATIVE CONSTRAINTS:
  * Render ALL ${allAssignedPoints.length} assigned points — do NOT drop, merge, or invent any feature.
  * ABSOLUTELY NO brand name ("Sanford") text overlay and NO model number (${modelNumber || 'SF...'}).
${modelLine}
  * STRICT "Sharp Sans" font family ONLY (bold title + lighter regular subtitle).
${excludedSection}`;
      } else if (sanfordStyle === 'editorial_tech') {
        const accentNote = accentColor && accentColor !== 'Auto'
          ? `Use ${accentColor} as the restrained single accent color (icons, circular inset border, subtle highlights).`
          : 'Auto-match ONE restrained accent color directly to the product finish/LED glow (e.g., warm sand/beige tone for white/cream products, or vibrant green/cyan/amber on dark charcoal for modern tech appliances).';
        specificStyle = `${slotNumLabel} (BUYSANFORD EDITORIAL / TECH ACCENT STYLE — PATTERNED AFTER SF2910GS & SF6671HFN)
- NO RED BOTTOM BANNER AND NO HEAVY RED BOXES: Match the product's own refined design language instead of generic red banners.
- COLOR PALETTE & ATMOSPHERE:
  * ${accentNote}
  * Clean editorial backdrop matching the product's mood (warm minimal studio gradient for light/home products, or dramatic dark charcoal studio surface for tech/cooling/personal-care gadgets).
${headlineSection}
${seriesSection}
- TYPOGRAPHIC CALLOUTS & DETAIL INSET (DISPLAY ALL ${allAssignedPoints.length} ASSIGNED POINTS CLEARLY):
  * Present all ${allAssignedPoints.length} verified feature points using clean, modern typographic callouts (large bold numeric metric/title + lighter "Sharp Sans Regular" subtitle, with crisp minimalist accent-colored circular badges where appropriate):
${formattedPoints}
  * Include one sleek circular or rounded-rectangle zoom-in inset (accent-colored thin ring + crisp dashed pointer line pointing strictly to the matching real component) when helpful.
- PRODUCT FIDELITY:
  * Product must be large, sharp, hero-lit, and 100% identical to the uploaded reference photo.
- STRICT NEGATIVE CONSTRAINTS:
  * Render ALL ${allAssignedPoints.length} assigned points — do NOT drop, merge, or invent any feature.
  * ABSOLUTELY NO brand name ("Sanford") text overlay and NO model number (${modelNumber || 'SF...'}).
${modelLine}
  * STRICT "Sharp Sans" font family ONLY (bold title + lighter regular subtitle).
${excludedSection}`;
      } else {
        specificStyle = `${slotNumLabel} (BUYSANFORD CLASSIC RED STORE STYLE — PATTERNED AFTER SF2722EL / SF1869EK / SF9678HD / SF6669MFN)
- MANDATORY FULL-WIDTH SOLID RED BOTTOM BANNER:
  * Across the very bottom of the canvas spanning 100% edge-to-edge, render a solid, vibrant RED banner strip (#C8281E / #E52414).
  * Inside this red banner: display ONLY the Banner Feature text in large, bold, clean pure WHITE sans-serif typography strictly in "Sharp Sans Bold" font:
    "${resolvedBanner}"
  * CRITICAL FORBIDDEN RULE: NEVER put the product name (e.g. "Air Fryer"), product category, or brand ("Sanford") inside the red banner. The banner is EXCLUSIVELY for the single key feature/benefit.
  * OVERLAPPING ICON CIRCLE (LEFT END): A large pure WHITE circular badge with a thick solid RED outer ring overlaps the left end of the banner. Inside this white circle, place exactly ONE clean, simple, minimalist BLACK line icon that directly matches and illustrates "${resolvedBanner}".

- UPPER AREA (HEADLINE & STACKED CALLOUTS WITH HAIRLINE DIVIDERS):
${headlineSection}
${calloutItems.length > 0
  ? `  * UPPER-LEFT SUPPORTING CALLOUTS (MUST DISPLAY ALL ${calloutItems.length} CALLOUT(S) WITH THIN HORIZONTAL HAIRLINE DIVIDERS):
${calloutItems.map((c, i) => {
  const { title, subtitle } = splitPointTitleSubtitle(c);
  const label = subtitle ? `"${title}" (Sharp Sans Bold) + "${subtitle}" underneath (Sharp Sans Regular)` : `"${title}" (Sharp Sans Bold)`;
  return `    ${i + 1}. A solid, vibrant RED circular icon badge (#C8281E / #E52414) with a clean white minimalist symbol, beside crisp pure WHITE text: ${label}.`;
}).join('\n')}
    - Separate stacked rows with delicate thin white horizontal hairline dividers.
    - MANDATORY: Render ALL ${calloutItems.length} supporting callout(s) above PLUS the red bottom banner feature (${1 + calloutItems.length} distinct features total on this image). Do NOT omit, drop, or merge any callout.`
  : '  * UPPER AREA: Minimalist clean dark atmospheric backdrop without bullet lists or extra spec badges.'}
${seriesSection}

- BACKGROUND & ATMOSPHERE:
  * A dark, atmospheric, realistic scene that vividly demonstrates the Banner Feature "${resolvedBanner}" in active use (for example food cooking inside for capacity, a dramatic focused light beam for brightness/illumination, an active refreshing breeze for airflow, or power/motor surge).
  * Dramatic, moody, premium commercial studio lighting that highlights product craftsmanship and hardware materials.

- PRODUCT FIDELITY & COMPOSITION:
  * The product must be large, sharp, centered or dramatic 3/4 angle, and 100% identical to the uploaded reference photo: same exact shape, colours, buttons, dials, proportions, and physically molded logo.
  * Preserve every number and unit exactly as supplied (e.g. "4L", "1500W", "600mAh").

- STRICT NEGATIVE CONSTRAINTS (MOBILE-FIRST READABILITY LOCK):
  * NO other text. NO bullet lists, NO small print, NO specification tables, NO multi-row icon stacks.
  * Display ONLY the ${1 + calloutItems.length} assigned feature(s) (1 red bottom banner + ${calloutItems.length} supporting callout badge(s)) — do NOT skip any assigned callout and do NOT invent extra ones. Every line must be large and readable on a phone.
  * ABSOLUTELY NO BRAND NAME ("Sanford") and NO MODEL NUMBER (${modelNumber || 'SF...'}) written as text overlays.
${modelLine}
  * The two feature images never repeat the same feature.
  * STRICT SHOPIFY FONT ENFORCEMENT: ALL text (banner, callouts, headline) MUST render exclusively in "Sharp Sans" (NO Arial, Helvetica, Roboto, or generic sans-serif fallback).
${excludedSection}`;
      }
      break;
    }

    case 'colors': {
      const bannerSection = cleanPromoBanner
        ? `- MANDATORY FULL-WIDTH SOLID RED BOTTOM MARKETING BANNER:
  * Across the very bottom of the image, include a full-width solid RED strip (#E53935 / #D32F2F) spanning 100% edge-to-edge.
  * Inside this red banner: large, bold, clean WHITE heading typography strictly in "Sharp Sans Bold" font ONLY delivering the brand message: "${cleanPromoBanner}". Zero substitution to Arial, Helvetica, or Roboto.`
        : '';

      const colorList = colors ? colors : 'all available color variants';

      specificStyle = `SLOT 5: AVAILABLE COLOUR MODELS (EXACT BUYSANFORD BRAND STYLE)
- SHOW AVAILABLE COLOR VARIANTS:
  * Display the product in its available color finishes / models: ${colorList}.
  * Products arranged cleanly side-by-side or fanned out showing each available color option.
  * Clean, bright studio background with soft natural floor contact shadow.
${bannerSection ? bannerSection + '\n' : ''}- STRICT SHOPIFY FONT REQUIREMENT: Any color labels, swatch annotations, badges, headings, or marketing banner typography MUST render exclusively in "Sharp Sans" ("Sharp Sans Bold" / "Sharp Sans Medium"). Do NOT substitute Arial, Helvetica, Roboto, or generic sans-serif fonts.
- STRICT CONSTRAINT: STRICTLY NO technical product specifications, NO wattage, NO battery numbers, NO feature descriptions.
- STRICT CONSTRAINT: ABSOLUTELY NO brand name and NO model number written on the image.`;
      break;
    }

    case 'feature_highlight_extra': {
      const heroHighlight = cleanBanner || cleanPromoBanner || cleanedFeatures[0] || '';
      const highlightLabel = heroHighlight || 'Built for Everyday Convenience';
      specificStyle = `SLOT 5: SINGLE-COLOR CLOSE-UP & KEY HIGHLIGHT SHOWCASE (PATTERNED AFTER BUYSANFORD SF2450AF-05 & SF2450AF-06)
- PURPOSE: Because this product comes in a single colour finish, showcase a dramatic close-up / contextual highlight instead of fake color variants.
- COMPOSITION:
  * Zoomed-in commercial studio or warm authentic setting highlighting the product's defining physical detail (controls, finish, capacity/scale, or window/nozzle).
  * Clean rounded inset close-up crop on the left showing the product's key physical feature with a crisp rounded red pill caption (${sanfordStyle === 'editorial_tech' ? 'accent-colored pill caption' : 'solid red pill caption'}): "${highlightLabel}".
  * Subtle clean secondary typography in "Sharp Sans" highlighting the verified specification only — NO bullet list spam, NO unverified claims.
- STRICT CONSTRAINTS:
  * DO NOT invent fake color variants. Keep the exact single colour from the reference photo.
  * ABSOLUTELY NO brand name ("Sanford") text overlay and NO model number.
  * STRICT "Sharp Sans" font family ONLY.`;
      break;
    }

    case 'size_warranty':
    case 'infographic': {
      const { height, width, depth } = parseDimensionMeasurements(dimensions);
      const cleanWarranty = warranty ? cleanText(warranty) : '';
      const durationMatch = cleanWarranty ? cleanWarranty.match(/(\d+\s*(?:year|month|yr)s?)/i) : null;
      const topRibbonText = durationMatch ? durationMatch[1].toUpperCase() : (cleanWarranty ? cleanWarranty.toUpperCase() : '1 YEAR');
      const isEditorialDim = sanfordStyle === 'editorial_tech';

      const warrantyBadgeSection = cleanWarranty
        ? `- TOP-RIGHT WARRANTY BADGE (EXACT SANFORD DUAL-RIBBON BANNER WITH EXCLUSIVE SHARP SANS FONT):
  * In the top-right corner, place the official Sanford folded ribbon banner badge:
    - Top folded angled ribbon: Bright VIBRANT RED banner with bold white text "${topRibbonText}" strictly in "Sharp Sans Bold" font.
    - Lower folded angled ribbon: Rich NAVY BLUE banner with bold white text "SERVICE WARRANTY" strictly in "Sharp Sans Bold" font.
    - Clean folded ribbon 3D geometry with notched/folded banner ends.
    - STRICT: DO NOT use a golden shield. MUST use the RED and NAVY BLUE folded ribbon banner.`
        : `- TOP-RIGHT AREA:
  * Keep the top-right area completely clean. Do NOT draw any warranty badge because no warranty was specified in source catalogue.`;

      specificStyle = `SLOT 6: UNIT DIMENSION & WARRANTY ONLY (EXACT BUYSANFORD STYLE)
- BACKGROUND & COMPOSITION:
  * ${isEditorialDim
    ? 'Subtle squared-grid editorial studio background matching the product palette (warm beige grid for light/cream products, or deep charcoal grid for dark/tech appliances — matching SF2910GS & SF6671HFN).'
    : 'Soft, pale warm pastel background with a delicate blush peach/pink tint (#FDEFEF to #FADBD8, matching BuySanford specification artwork SF2450AF-07 / SF2722EL-06 / SF1869EK-07).'}
  * Flat studio surface horizon line where the product stands upright in the center with a realistic soft floor contact shadow.
  * Flawless centered product facing forward.

- TOP-LEFT HEADING (EXCLUSIVE SHARP SANS FONT):
  * In the top-left corner, display clean, modest-sized header text strictly in "Sharp Sans Regular" / "Sharp Sans Medium" font (${isEditorialDim ? 'crisp pure white text' : 'dark charcoal/black'}): "Unit Dimension".
  * Clean, elegant geometric typography with generous margins from the edges (never Arial, Helvetica, or Roboto).

${warrantyBadgeSection}

- DIMENSION ARROWS & CALLOUT LABELS (${isEditorialDim ? 'MINIMALIST MATCHING LINES' : 'EXACT CRIMSON RED ARROWS'} & EXCLUSIVE SHARP SANS FONT):
  * ${isEditorialDim
    ? 'Crisp thin straight dimension lines with end-caps in white (on beige) or subtle product-matched accent color (on dark charcoal).'
    : 'Dimension arrows MUST be crisp, thin double-ended arrows in bright CRIMSON RED (<───────>) with solid red triangular arrowheads on both ends.'}
${height ? `  * Height callout annotation: A vertical double-ended arrow along the side of the product with crisp light/regular legible text strictly in "Sharp Sans Regular" / "Sharp Sans Medium" font: "${height}".` : ''}
${width ? `  * Width callout annotation: A horizontal double-ended arrow beneath the product base with crisp light/regular legible text strictly in "Sharp Sans Regular" / "Sharp Sans Medium" font: "${width}".` : ''}
${depth ? `  * Depth callout annotation: An angled perspective double-ended arrow showing product depth/thickness with crisp light/regular legible text strictly in "Sharp Sans Regular" / "Sharp Sans Medium" font: "${depth}".` : ''}
  * Copy every measurement number and unit EXACTLY as supplied above — NEVER alter, round, estimate, or invent any number.
  * Every measurement number and unit MUST render exclusively in clean ${isEditorialDim ? 'white' : 'dark'} "Sharp Sans" — never Arial, Helvetica, Roboto, or monospace fallback.

- STRICT NEGATIVE RULES (CRITICAL):
  * STRICTLY NO PRODUCT WEIGHT. Absolutely NO "Unit Weight", NO "Package Weight", NO "225g", NO "305g", NO weight icons, NO scales.
  * STRICTLY NO "WHAT'S IN THE BOX". Absolutely NO box contents, NO USB cables, NO user manual drawings, NO accessories, NO inset boxes.
  * STRICTLY NO BRAND NAME AND NO MODEL NUMBER TEXT ON THE IMAGE.
  * The image must contain ONLY: the centered product, "Unit Dimension" in top left (in Sharp Sans font), ${cleanWarranty ? `the red/navy ribbon "${topRibbonText} SERVICE WARRANTY" badge in top right (in Sharp Sans font)` : 'no warranty badge'}, and the clean dimension arrows with exact measurements (in Sharp Sans font).`;
      break;
    }

    default:
      specificStyle = `SLOT FEATURE ARTWORK
- Feature artwork for: ${featureListStr}.
- Clean ${bgDesc} background with high-contrast headings, subheadings, annotations, feature lists, and callout labels exclusively in "Sharp Sans" font (NO Arial, Helvetica, or Roboto fallback). ${accentLine}
- STRICTLY NO brand name and NO model number written on the image.`;
      break;
  }

  const isHero = theme === 'hero';
  const shopifyFontSection = isHero
    ? ''
    : `\n${SHOPIFY_TYPOGRAPHY_COMPLIANCE_BLOCK}\n`;
  const shopifyFontFooter = isHero
    ? ''
    : `\nCRITICAL SHOPIFY FONT MANDATE (EXCLUSIVE SHARP SANS — ZERO FALLBACKS):\nEvery single rendered text element—headings, subheadings, Key Features graphics, callout labels, specification overlays, badges, annotations, feature lists, dimension numbers/units, and marketing banners—MUST strictly use "Sharp Sans" ONLY. Absolutely NO substitution or fallback to Arial, Helvetica, Roboto, or any other font family is permitted.\n`;

  return `Create ONE premium 1:1 square e-commerce product image for BuySanford Shopify online store (patterned after BuySanford product page rules: https://www.buysanford.com).

PRODUCT INFORMATION
Product: ${cleanProductTitle}
Highlight Theme: ${slotTitle}
Key Specs: ${featureListStr}
Language: English

${PRODUCT_ACCURACY_BLOCK}

${PRECISE_POINTER_MAPPING_BLOCK}

${NO_BRAND_OR_MODEL_RULE}
${shopifyFontSection}
${specificStyle}
${shopifyFontFooter}
OUTPUT
Generate exactly ONE complete 1:1 square image.
No outer borders, no watermark, no production notes.`;
}

export function buildFeaturePrompt(params: {
  productName: string;
  fullFeatures: string[];
  selectedFeatureGroup: string[];
  slot: number;
  platform?: string;
  accentColor?: string;
  background?: string;
}): string {
  const { productName, fullFeatures, selectedFeatureGroup, slot, platform = 'shopify', accentColor, background } = params;

  const isShopify = platform === 'shopify';
  const fontBlock = isShopify ? SHOPIFY_TYPOGRAPHY_COMPLIANCE_BLOCK : SHARP_SANS_TYPOGRAPHY_BLOCK;
  const accentLine = accentColor && accentColor !== 'Auto' ? `Use ${accentColor} as the accent colour.` : '';
  const bgDesc = background === 'pale tint' ? 'pale tinted' : 'white';

  return `Create ONE premium square e-commerce feature image using the attached product photograph and the supplied product information.

PRODUCT INFORMATION
Product name: ${productName}
All verified key features: ${fullFeatures.join('; ')}
Features to highlight in THIS image: ${selectedFeatureGroup.join('; ')}
Image number: ${slot} of 5
Language: English

${PRODUCT_ACCURACY_BLOCK}

${PRECISE_POINTER_MAPPING_BLOCK}

${fontBlock}

VISUAL STYLE
Create polished e-commerce feature artwork with realistic product photography, soft studio lighting, subtle shadows, and a clean ${bgDesc} background.
Choose one restrained accent color that complements the actual product.
${accentLine}
Typography Mandate: Use dark, high-contrast text exclusively in the "Sharp Sans" font family ("Sharp Sans Bold" / "Sharp Sans Semibold" for headings and banner titles, "Sharp Sans Medium" / "Sharp Sans Regular" for subheadings, annotations, callout labels, and feature lists). NEVER substitute Arial, Helvetica, Roboto, or generic sans-serif fonts.
Keep the overall style consistent across the image series.

LAYOUT
Make the product prominent, with a balanced arrangement of product, headline, icons, and supporting text.
Keep the product's defining parts visible.
Use a short headline, one clear main benefit, and up to three concise supporting callouts, all strictly rendered in "Sharp Sans" font.
Leave generous spacing and safe margins. Ensure text is readable on a mobile screen.

COPY
Write clear, concise English based only on the selected feature group.
Preserve every supplied number, unit, and technical specification accurately.

CRITICAL FONT MANDATE (EXCLUSIVE SHARP SANS ONLY):
Every piece of text—headings, subheadings, Key Features graphics, callout labels, specification overlays, badges, annotations, feature lists, and marketing banners—MUST be rendered strictly in the "Sharp Sans" font family. Do NOT substitute or fall back to Arial, Helvetica, Roboto, or any other font.

OUTPUT
Generate exactly ONE complete 1:1 square image.
This is one individual feature image, not a collage, contact sheet, or three-panel design.
No outer frame or watermark.`;
}

export function buildPosterPrompt(params: {
  productName: string;
  fullFeatures: string[];
  colors?: string;
  platform?: string;
  accentColor?: string;
  background?: string;
}): string {
  const { productName, fullFeatures, colors, platform = 'shopify', accentColor, background } = params;

  const isShopify = platform === 'shopify';
  const fontBlock = isShopify ? SHOPIFY_TYPOGRAPHY_COMPLIANCE_BLOCK : SHARP_SANS_TYPOGRAPHY_BLOCK;
  const accentLine = accentColor && accentColor !== 'Auto' ? `Use ${accentColor} as the primary accent colour.` : '';
  const bgDesc = background === 'pale tint' ? 'pale tinted' : 'clean white';

  return `Create ONE premium portrait e-commerce poster using the attached product photograph and the supplied product information.

PRODUCT INFORMATION
Product name: ${productName}
All verified key features: ${fullFeatures.join('; ')}
Colour options: ${colors && colors.trim() !== '' ? colors : 'none supplied'}
Language: English

${PRODUCT_ACCURACY_BLOCK}

${PRECISE_POINTER_MAPPING_BLOCK}

${fontBlock}

POSTER STYLE
Make the product the hero: large, sharp, realistic, with soft studio lighting and a subtle shadow or reflection.
Use a clean ${bgDesc} background or a soft gradient of one restrained accent colour that complements the actual product. ${accentLine}
Place one bold headline of no more than six words near the top and a one-line subheading under it strictly in "Sharp Sans Bold" / "Sharp Sans Medium".
Add three or four short feature callouts with small, simple icons, taken only from the supplied features, strictly in "Sharp Sans" font.
Show colour options as labelled swatches only when colours are supplied (swatch labels strictly in "Sharp Sans").
Typography Mandate: Use dark, high-contrast text exclusively in the "Sharp Sans" font family ("Sharp Sans Bold" for headings, "Sharp Sans Medium" for subheadings, annotations, badges, and feature lists). NEVER substitute Arial, Helvetica, Roboto, or generic sans-serif fonts. Keep generous margins; all text must be readable on a phone.

COPY
Use only the supplied information. Preserve every number, unit and specification exactly.
Do not add prices, discounts, logos, certifications or claims that were not supplied.

CRITICAL FONT MANDATE (EXCLUSIVE SHARP SANS ONLY):
Every piece of text—headings, subheadings, feature callouts, badges, annotations, swatch labels, and marketing banners—on this poster MUST be rendered strictly in the "Sharp Sans" font family. Do NOT substitute or fall back to Arial, Helvetica, Roboto, or any other font.

OUTPUT
Generate exactly ONE complete portrait poster. Not a collage.
No outer frame, watermark, instructions, placeholders or production notes.`;
}

/**
 * Amazon Product Listing Image Prompt Builder
 * Generates 100% compliant Amazon product images following official Amazon Seller Central guidelines:
 * - 2000 × 2000 px production standard (1:1 square)
 * - Image 1: Main hero on pure white (#FFFFFF), 85-90% coverage, zero text/badges/props
 * - Image 2: Photorealistic lifestyle, zero text/badge overlays
 * - Image 3 & 4: Primary & secondary infographics, red circular badges, Sharp Sans typography, red bottom benefits banner
 * - Image 5: Multi-color variants only (auto-skipped if single color)
 * - Image 6: Technical dimension arrows (<--->) & verified warranty badge only (no weight/box contents)
 */
export function buildAmazonSlotPrompt(params: {
  productName: string;
  theme: 'hero' | 'lifestyle' | 'specs_part_1' | 'specs_part_2' | 'colors' | 'size_warranty' | string;
  slotNumber: number;
  slotTitle: string;
  headline?: string;
  promoBanner?: string;
  bannerFeature?: string;
  callout1?: string;
  callout2?: string;
  callout3?: string;
  topHeadline?: string;
  seriesName?: string;
  brand?: string;
  modelNumber?: string;
  features: string[];
  excludedFeatures?: string[];
  dimensions?: string;
  warranty?: string;
  colors?: string;
}): string {
  const {
    productName,
    theme,
    slotNumber,
    slotTitle,
    headline,
    promoBanner,
    bannerFeature,
    callout1,
    callout2,
    callout3,
    topHeadline,
    seriesName,
    brand = 'Sanford',
    modelNumber = '',
    features = [],
    excludedFeatures = [],
    dimensions,
    warranty,
    colors,
  } = params;

  // Clean brand name and model number regexes for text layers
  const brandRegex = new RegExp(`\\b${brand}\\b`, 'gi');
  const modelRegex = modelNumber ? new RegExp(`\\b${modelNumber}\\b`, 'gi') : /\b[A-Z]{2,4}\d{4,}[A-Z0-9]*\b/gi;

  const cleanText = (t?: string): string => {
    if (!t) return '';
    return t
      .replace(brandRegex, '')
      .replace(modelRegex, '')
      .replace(/\bSanford\b/gi, '')
      .replace(/\b[A-Z]{2,4}\d{4,}[A-Z0-9]*\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const cleanProductTitle = cleanText(productName) || productName;
  const cleanHeadline = cleanText(headline) || headline;
  const cleanPromoBanner = cleanText(promoBanner) || promoBanner;
  const cleanBanner = cleanText(bannerFeature);
  const cleanCallout1 = cleanText(callout1);
  const cleanCallout2 = cleanText(callout2);
  const cleanCallout3 = cleanText(callout3);
  const cleanTopHeadline = cleanText(topHeadline);
  const cleanSeries = cleanText(seriesName);

  const seenFeat = new Set<string>();
  const cleanedFeatures: string[] = [];
  for (const f of features) {
    const cleaned = cleanText(f);
    if (cleaned.length > 2) {
      const key = cleaned.toLowerCase();
      if (!seenFeat.has(key)) {
        seenFeat.add(key);
        cleanedFeatures.push(cleaned);
      }
    }
  }

  const cleanExcluded: string[] = [];
  const seenExcl = new Set<string>();
  for (const ex of excludedFeatures) {
    const cleaned = cleanText(ex);
    if (cleaned.length > 2) {
      const key = cleaned.toLowerCase();
      if (!seenFeat.has(key) && !seenExcl.has(key)) {
        seenExcl.add(key);
        cleanExcluded.push(cleaned);
      }
    }
  }

  const verifiedPointList = [cleanCallout1, cleanCallout2, cleanCallout3].filter(Boolean);
  const activeAmazonSpecs =
    (slotNumber === 3 || slotNumber === 4) && (cleanBanner || verifiedPointList.length > 0)
      ? [cleanBanner, ...verifiedPointList].filter(Boolean)
      : cleanedFeatures;
  const featureListStr = activeAmazonSpecs.join('; ');
  const exclusiveListText = activeAmazonSpecs.length > 0
    ? activeAmazonSpecs.map((f, idx) => `    ${idx + 1}. ${f}`).join('\n')
    : '    (Render clean hardware close-up view only)';
  const excludedWarning = cleanExcluded.length > 0
    ? `\n- FORBIDDEN DUPLICATES (ALREADY SHOWN IN ANOTHER SLOT — STRICTLY DO NOT MENTION OR RENDER): [ ${cleanExcluded.join(' | ')} ]`
    : '';

  let slotDirective = '';

  switch (slotNumber) {
    case 1:
      // IMAGE 01 — MAIN PRODUCT HERO (STRICT AMAZON MAIN IMAGE RULES)
      slotDirective = `IMAGE 01 — AMAZON MAIN PRODUCT HERO (STRICT COMPLIANCE MANDATE):
- PRIMARY OBJECTIVE: Generate the compliant Amazon MAIN listing image.
- BACKGROUND: Seamless pure white (#FFFFFF / RGB 255, 255, 255) across the entire canvas with zero gradient or tint.
- COMPOSITION & SCALE: Product is centered and must occupy 85% to 90% of the image frame without touching or clipping any border.
- LIGHTING & SHADOW: Balanced commercial studio softbox illumination. Only a subtle, natural contact floor shadow directly under the base is permitted.
- PRODUCT FIDELITY: Depict the exact product from the reference photograph. Preserve its real proportions, buttons, knobs, ports, screen, finish, and factory molding.
- STRICT AMAZON MAIN IMAGE RESTRICTIONS (ZERO TOLERANCE):
  * ABSOLUTELY NO text, NO numbers, NO letters, NO words of any kind anywhere on the canvas.
  * ABSOLUTELY NO promotional badges, NO warranty ribbons, NO seals, NO discount tags, NO callouts.
  * ABSOLUTELY NO watermarks, NO added brand logos, NO graphic borders.
  * ABSOLUTELY NO lifestyle props, NO human hands/models, NO unrelated background objects.
  * Only show the actual product being sold. Flawless standalone studio photograph on pure white background (#FFFFFF).`;
      break;

    case 2:
      // IMAGE 02 — PREMIUM LIFESTYLE IMAGE (NO TEXT OVERLAYS)
      slotDirective = `IMAGE 02 — AMAZON PREMIUM LIFESTYLE IN-USE (STRICT ZERO-TEXT OVERLAY RULE):
- PRIMARY OBJECTIVE: Show the product naturally in an authentic, aspirational, photorealistic commercial setting.
- CONTEXT ENVIRONMENT:
  * Select an environment tailored to the product category:
    - Kitchen appliances: Modern premium kitchen countertop with natural morning window light.
    - Personal care/grooming: Clean contemporary bathroom counter or minimalist dressing vanity.
    - Fans, heaters, air coolers: Modern living room or bedroom with clean architecture and tasteful furnishings.
    - Lighting & outdoor: Realistic ambient home interior or evening terrace.
    - Electronics & office: Clean contemporary wooden work desk.
- PHOTOGRAPHY STYLE: Commercial editorial photography, realistic ambient illumination, true-to-life reflections, proper scale, soft depth-of-field background blur.
- PRODUCT VISIBILITY: The product is the clear primary subject and remains sharply in focus.
- STRICT AMAZON LIFESTYLE RULE:
  * ABSOLUTELY NO text, NO icons, NO badges, NO callouts, NO specifications, and NO promotional banners or overlays on this image.
  * Flawless commercial lifestyle photograph only.`;
      break;

    case 3:
      // IMAGE 03 — PRIMARY PRODUCT FEATURES INFOGRAPHIC
      slotDirective = `IMAGE 03 — AMAZON PRIMARY PRODUCT FEATURES INFOGRAPHIC:
- PRIMARY OBJECTIVE: Clearly communicate EXCLUSIVELY these ${activeAmazonSpecs.length} assigned specification(s):
${exclusiveListText}
- BACKGROUND: Clean white or light neutral grey studio environment (#F8F9FA).
- INFOGRAPHIC DESIGN SYSTEM:
  * Upper-left: Vertical stack of ONLY ${activeAmazonSpecs.length} red circular icon badge row(s) matching the numbered items above. DO NOT invent extra items.
  * Each feature item consists of:
    1. A solid vibrant RED circular icon badge (#E53935) with a clean white minimalist pictogram for that exact spec.
    2. Bold, short specification text matching the exact wording in clean "Sharp Sans Bold" / "Sharp Sans Medium" font.
    3. Fine horizontal hairline dividers between items.${excludedWarning}
- FULL-WIDTH RED BENEFIT BANNER:
  * Across the bottom 10% of the canvas, include a solid vibrant RED full-width rectangular banner.
  * Inside the red banner: Large, bold, clean WHITE typography in "Sharp Sans Bold" delivering the main benefit: "${cleanBanner || cleanPromoBanner || cleanHeadline || 'Built for Everyday Performance'}".
- ANTI-DUPLICATION RULE: Each feature appears once and only once. Zero repetition with Image 04. No extra brand watermarks or model numbers.`;
      break;

    case 4:
      // IMAGE 04 — ADDITIONAL PRODUCT FEATURES INFOGRAPHIC
      slotDirective = `IMAGE 04 — AMAZON SECONDARY FEATURES INFOGRAPHIC:
- PRIMARY OBJECTIVE: Highlight EXCLUSIVELY these ${activeAmazonSpecs.length} secondary specification(s) not covered in Image 03:
${exclusiveListText}
- DESIGN SYSTEM: Matches Image 03 in typography, red circular icon badges (EXACTLY ${activeAmazonSpecs.length} badge row(s) only), alignment, and full-width red bottom benefits banner.${excludedWarning}
- PRODUCT ANGLE & HARDWARE FIDELITY: Features a detailed close-up, functional angle, or 1-to-1 pointer callouts of genuine ports/components visible on the uploaded product. DO NOT invent digital LED screens, extra ports, or color thumbnails.
- BENEFIT BANNER: Full-width solid red banner at the bottom with pure white typography in "Sharp Sans Bold": "${cleanBanner || cleanPromoBanner || cleanHeadline || 'Engineered for Everyday Use'}".
- STRICT RULE: Each feature appears ONCE. Zero repetition with Image 03.`;
      break;

    case 5:
      // IMAGE 05 — AVAILABLE COLOUR OPTIONS (CONDITIONAL)
      slotDirective = `IMAGE 05 — AMAZON AVAILABLE COLOUR OPTIONS:
- PRIMARY OBJECTIVE: Display officially confirmed colour variants of the product side by side.
- CONFIRMED COLOURS: ${colors || 'Standard colour range'}.
- COMPOSITION: Clean white studio background. Product variants arranged in a balanced lineup or staggered front-to-back perspective.
- VISUAL STYLE: Exact structural identity across all units; clean circular colour indicator badges and labels in Sharp Sans font.
- BENEFIT BANNER: Full-width solid red banner at the bottom with white typography.
- STRICT RULE: Do not invent unconfirmed colours or fantasy editions.`;
      break;

    case 6:
      // IMAGE 06 — PRODUCT DIMENSIONS AND WARRANTY
      {
        const dims = parseDimensionMeasurements(dimensions);
        const hasWarranty = Boolean(warranty && warranty.trim());
        const warrantyBadgeText = hasWarranty ? (warranty!.trim()) : '';

        slotDirective = `IMAGE 06 — AMAZON PRODUCT DIMENSIONS & WARRANTY:
- PRIMARY OBJECTIVE: Clearly explain physical dimensions with clean technical callouts.
- BACKGROUND: Clean neutral white technical illustration studio canvas.
- COMPOSITION: Product centered upright in a clear front or three-quarter view.
- MEASUREMENT ARROWS & CALLOUTS:
  * Display ONLY the exact supplied unit dimensions using crimson red double-ended technical dimension arrows (<----->):
${dims.height ? `    - Height: ${dims.height} (vertical arrow beside product)` : ''}
${dims.width ? `    - Width: ${dims.width} (horizontal arrow at base)` : ''}
${dims.depth ? `    - Depth: ${dims.depth} (angled perspective arrow for depth/thickness)` : ''}
  * Copy each measurement EXACTLY as supplied. NEVER invent or estimate any dimension.
  * Numbers and millimeter/centimeter units must be crisp and readable in "Sharp Sans Medium" font.
- WARRANTY BADGE:${hasWarranty ? `\n  * In the top-right corner, place a compact official red seal/ribbon badge: "${warrantyBadgeText}".` : '\n  * No warranty badge (omit warranty claim because not specified in source).'}
- STRICT PROHIBITED CONTENT:
  * ABSOLUTELY DO NOT DISPLAY product weight, package weight, box contents, or "What's in the box" listings.
  * Keep the focus strictly on unit dimensions and warranty.`;
      }
      break;

    default:
      slotDirective = `INFOGRAPHIC VIEW: Product featured prominently with red circular badges and Sharp Sans typography.`;
  }

  return `Create ONE high-definition Amazon-ready product listing image (2000 × 2000 px square standard) using the attached reference photograph and supplied product details.

PRODUCT SPECIFICATIONS:
- Product Name: ${cleanProductTitle}
- Model Number: ${modelNumber || 'None'}
- Category: Home & Kitchen Appliances / Electronics
- Key Features: ${featureListStr}
- Dimensions: ${dimensions || 'Not specified'}
- Warranty: ${warranty || 'Not specified'}
- Available Colours: ${colors || 'Single'}

${PRODUCT_ACCURACY_BLOCK}

${PRECISE_POINTER_MAPPING_BLOCK}

${SHARP_SANS_TYPOGRAPHY_BLOCK}

${NO_BRAND_OR_MODEL_RULE}

AMAZON TEMPLATE DIRECTIVE:
${slotDirective}

OUTPUT REQUIREMENT:
Generate exactly ONE 1:1 square image (rendered at 2000 × 2000 px production standard).
Clean commercial photography and graphic design. No outer canvas borders or watermarks.`;
}

/**
 * Amazon A+ Content Module Prompt Builder
 * Generates modular banners and rich comparison cards for Amazon Enhanced Brand Content (A+ Content):
 * - Standard Banner: 970 × 300 px
 * - Premium Full-Width Banner: 1464 × 600 px
 * - Triple Feature Card: 300 × 300 px
 * - Technical Deep-Dive / Comparison: 970 × 600 px
 */
export function buildAmazonAPlusPrompt(params: {
  productName: string;
  moduleType: 'standard_banner_970x300' | 'premium_banner_1464x600' | 'triple_card_300x300' | 'technical_deepdive_970x600' | string;
  brand?: string;
  modelNumber?: string;
  headline?: string;
  features: string[];
}): string {
  const { productName, moduleType, brand = 'Sanford', modelNumber = '', headline = '', features = [] } = params;

  let moduleSpec = '';
  switch (moduleType) {
    case 'standard_banner_970x300':
      moduleSpec = `MODULE: AMAZON STANDARD A+ HEADER BANNER (970 × 300 Aspect Ratio)
- Wide cinematic header composition featuring the product placed dynamically on the right side.
- Left side: Bold, inspiring brand headline in Sharp Sans Bold: "${headline || 'Engineered For Superior Performance'}" with 2 short benefit bullets.
- Background: Elegant dark or sleek studio environment with atmospheric lighting matching the product finish.
- Amazon A+ Rule: No pricing, no promotional terms, no external URLs, no claims not supported by product specs.`;
      break;

    case 'premium_banner_1464x600':
      moduleSpec = `MODULE: AMAZON PREMIUM A+ ULTRA-WIDE HERO BANNER (1464 × 600 Aspect Ratio)
- Ultra-wide high-impact premium brand banner showcasing the product in a breathtaking, photorealistic modern setting.
- Clean negative space on one side for rich typography in Sharp Sans font.
- Premium craftsmanship focus, cinematic depth of field, high-contrast crisp product details.`;
      break;

    case 'triple_card_300x300':
      moduleSpec = `MODULE: AMAZON A+ FEATURE SPOTLIGHT CARD (1:1 Square)
- Macro close-up focus on one key functional innovation or core technology of the product.
- Red circular icon badge with white pictogram at the top.
- Clear, bold title and 2-sentence explanatory paragraph in Sharp Sans font.`;
      break;

    case 'technical_deepdive_970x600':
    default:
      moduleSpec = `MODULE: AMAZON A+ TECHNICAL SPECIFICATIONS & COMPARISON (970 × 600 Aspect Ratio)
- Comprehensive technical breakdown highlighting components, motor/power mechanism, ergonomic controls, and engineering durability.
- Product centered with clean callout lines connecting to key components.
- Modern high-tech commercial visualization.`;
      break;
  }

  return `Create ONE Amazon A+ Content (Enhanced Brand Content) marketing module using the attached reference photograph.

PRODUCT DETAILS:
- Product: ${productName}
- Model: ${modelNumber}
- Verified Features: ${features.join('; ')}

${PRODUCT_ACCURACY_BLOCK}

${PRECISE_POINTER_MAPPING_BLOCK}

${SHARP_SANS_TYPOGRAPHY_BLOCK}

${moduleSpec}

OUTPUT:
Generate exactly ONE clean, high-resolution Amazon A+ graphic module adhering strictly to Amazon A+ Content content guidelines.`;
}

/**
 * Noon UAE Product Listing Image Prompt Builder
 * Generates 100% compliant Noon UAE listing images following official Noon Seller Help Center guidelines:
 * - 2000 × 2000 px production standard (1:1 square, JPEG export)
 * - Strict marketplace visual sequencing:
 *   1. Front Hero: Pure white (#FFFFFF), front-facing, balanced margins (70–80% fill), zero text/badges
 *   2. Back View: Rear view with authentic visible components, studio lighting, zero text
 *   3. Side View: Profile perspective showing true depth/thickness, zero text
 *   4. Three-Quarter View: Commercial 3/4 angle showcasing physical structure, zero text
 *   5. Product Detail: Close-up macro view of control panel, display, or key mechanism, zero text
 *   6. Lifestyle In-Use: Photorealistic aspirational environment, zero text, zero badges
 * - Strict Noon Rule: Standard gallery contains ZERO promotional overlays, banners, or warranty badges.
 */
export function buildNoonSlotPrompt(params: {
  productName: string;
  theme: string;
  slotNumber: number;
  slotTitle: string;
  brand?: string;
  modelNumber?: string;
  features?: string[];
  dimensions?: string;
  colors?: string;
}): string {
  const {
    productName,
    slotNumber,
    brand = 'Sanford',
    modelNumber = '',
    features = [],
    colors = '',
  } = params;

  // Clean brand and model numbers
  const brandRegex = new RegExp(`\\b${brand}\\b`, 'gi');
  const modelRegex = modelNumber ? new RegExp(`\\b${modelNumber}\\b`, 'gi') : /\b[A-Z]{2,4}\d{4,}[A-Z0-9]*\b/gi;

  const cleanText = (t?: string): string => {
    if (!t) return '';
    return t
      .replace(brandRegex, '')
      .replace(modelRegex, '')
      .replace(/\bSanford\b/gi, '')
      .replace(/\b[A-Z]{2,4}\d{4,}[A-Z0-9]*\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  };

  const cleanProductTitle = cleanText(productName) || productName;
  const cleanedFeatures = features.map((f) => cleanText(f)).filter((f) => f.length > 2);
  const featureListStr = cleanedFeatures.join('; ');

  let slotDirective = '';

  switch (slotNumber) {
    case 1:
      // IMAGE 01 — PRIMARY FRONT VIEW (Clean White Product Hero)
      slotDirective = `IMAGE 01 — NOON UAE PRIMARY FRONT VIEW (CLEAN WHITE PRODUCT HERO):
- PRIMARY OBJECTIVE: Official Noon UAE Primary Listing Image.
- ORIENTATION: Direct straight-on front view showing the primary controls and face of the product.
- BACKGROUND: Pure seamless white background (#FFFFFF / RGB 255, 255, 255) across the entire canvas with zero gradient or tint.
- FRAMING & MARGINS: Product occupies approximately 75% to 80% of the canvas with balanced breathing margins on all sides.
- LIGHTING & SHADOW: Clean commercial studio softbox lighting. Soft, minimal, natural contact grounding shadow only.
- STRICT NOON PRIMARY IMAGE NEGATIVE CONSTRAINTS (ZERO TOLERANCE):
  * ABSOLUTELY NO text, NO numbers, NO letters, NO words of any kind on the canvas.
  * ABSOLUTELY NO promotional badges, NO banners, NO warranty ribbons, NO price tags, NO watermarks, NO borders.
  * ABSOLUTELY NO lifestyle props, NO human hands, NO unrelated decorative objects.
  * ABSOLUTELY NO packaging box or retail carton. Standalone product only.
  * Preserve original factory molding, buttons, and physical logos from the reference photograph.`;
      break;

    case 2:
      // IMAGE 02 — REAR PRODUCT PHOTOGRAPHY (BACK VIEW)
      slotDirective = `IMAGE 02 — NOON UAE BACK VIEW (REAR PRODUCT PHOTOGRAPHY):
- PRIMARY OBJECTIVE: Show the actual product from the back with complete structural accuracy.
- ORIENTATION: Direct rear perspective of the product.
- BACKGROUND: Seamless pure white (#FFFFFF) studio background.
- PRODUCT FIDELITY: Accurately depict visible rear components, ventilation grilles, power cord entry/socket, rear switches, and authentic structural casing based on the reference product. Do not invent arbitrary fantasy parts.
- LIGHTING: Crisp professional studio illumination with subtle grounding shadow.
- STRICT NOON RULE: Zero text, zero icons, zero promotional badges, zero overlays. Commercial studio photograph only.`;
      break;

    case 3:
      // IMAGE 03 — PRODUCT PROFILE VIEW (SIDE VIEW)
      slotDirective = `IMAGE 03 — NOON UAE SIDE VIEW (PRODUCT PROFILE VIEW):
- PRIMARY OBJECTIVE: Clean profile view communicating exact physical depth and thickness.
- ORIENTATION: 90-degree side profile perspective.
- BACKGROUND: Seamless pure white (#FFFFFF) studio background.
- DETAILS: Accurate product depth, handle curvature, side buttons, dials, or cord attachments.
- LIGHTING: Soft studio rim and key lighting accentuating the clean silhouette of the appliance.
- STRICT NOON RULE: Zero text, zero icons, zero marketing graphics. Standalone studio photograph only.`;
      break;

    case 4:
      // IMAGE 04 — THREE-QUARTER PRODUCT VIEW (PREMIUM ANGLE)
      slotDirective = `IMAGE 04 — NOON UAE THREE-QUARTER PRODUCT VIEW (PREMIUM PRODUCT ANGLE):
- PRIMARY OBJECTIVE: Dynamic 3/4 perspective revealing the product's volumetric depth, front face, and side form simultaneously.
- ORIENTATION: Three-quarter commercial studio angle.
- BACKGROUND: Clean white studio background (#FFFFFF).
- LIGHTING: High-end commercial catalog photography with gentle softbox reflections and subtle natural grounding shadow.
- STRICT NOON RULE: Zero text, zero badges, zero graphic overlays. Premium studio photograph only.`;
      break;

    case 5:
      // IMAGE 05 — PRODUCT DETAIL PHOTOGRAPHY (CLOSE-UP DETAIL)
      slotDirective = `IMAGE 05 — NOON UAE PRODUCT DETAIL PHOTOGRAPHY (CLOSE-UP DETAIL):
- PRIMARY OBJECTIVE: High-resolution macro close-up of a key functional feature or control interface.
- SUBJECT: Focus closely on one prominent verified detail of this ${cleanProductTitle}:
  * E.g., digital LED touch panel, temperature control dial, precision blade assembly, stainless steel finish, or ergonomic grip.
- COMPOSITION: Elegant tight crop with shallow depth-of-field, highlighting engineering precision, premium texture, and tactile craftsmanship.
- STRICT NOON RULE: Standard Noon gallery prohibits textual feature labels or decorative icons. Clean, realistic photographic detail view only.`;
      break;

    case 6:
      // IMAGE 06 — REALISTIC LIFESTYLE IMAGE (PRODUCT IN USE)
      slotDirective = `IMAGE 06 — NOON UAE REALISTIC LIFESTYLE IMAGE (PRODUCT IN USE):
- PRIMARY OBJECTIVE: Photorealistic aspirational commercial photography showing the product in its authentic usage environment.
- CONTEXT ENVIRONMENT:
  * Kitchen appliances: Modern luxury kitchen countertop with natural ambient morning sunlight.
  * Personal care / grooming: Elegant minimalist bathroom vanity or contemporary dressing area.
  * Fans / climate control: Tastefully decorated modern living room or bedroom.
  * Lighting & electronics: Clean contemporary home or office workspace.
- PHOTOGRAPHY STYLE: Hyper-realistic commercial editorial photography, accurate scale relative to countertops and furnishings, soft background blur.
- PRODUCT FOCUS: Product is the sharp, prominent hero subject.
- STRICT NOON RULE: ABSOLUTELY NO text, NO icons, NO badges, NO promotional banners or overlays on this image. Flawless commercial lifestyle photograph only.`;
      break;

    default:
      slotDirective = `COMMERCIAL STUDIO VIEW: Product photographed on seamless pure white background (#FFFFFF) with studio lighting and zero text overlays.`;
  }

  return `Create ONE high-definition Noon UAE product listing image (2000 × 2000 px square standard, sRGB) using the attached reference photograph and supplied specifications.

PRODUCT DETAILS:
- Product Name: ${cleanProductTitle}
- Model Number: ${modelNumber || 'None'}
- Category: Home & Kitchen Appliances / Electronics
- Key Specifications: ${featureListStr}
- Colors: ${colors || 'Standard'}

${PRODUCT_ACCURACY_BLOCK}

NOON UAE MARKETPLACE DIRECTIVE:
${slotDirective}

OUTPUT:
Generate exactly ONE complete, standalone 1:1 square image.
Strictly adhere to Noon UAE Seller Help Center image standards (photographic realism, pure white studio backgrounds where specified, and ZERO added text or promotional elements).`;
}

/**
 * Noon UAE A+ Content Module Prompt Builder
 * Generates premium branded A+ graphics for Noon UAE Enhanced Brand Content:
 * - Supports English and Arabic sets
 * - 2400 px width standard
 * - Templates: 01 Hero Intro, 02 Primary Features, 03 Additional Features, 04 Lifestyle, 05 Dimensions, 06 Colors
 */
export function buildNoonAPlusPrompt(params: {
  productName: string;
  moduleType: string;
  slotNumber?: number;
  modelNumber?: string;
  features?: string[];
  dimensions?: string;
  colors?: string;
  lang?: 'en' | 'ar';
}): string {
  const {
    productName,
    moduleType,
    slotNumber = 1,
    modelNumber = '',
    features = [],
    dimensions,
    colors,
    lang = 'en',
  } = params;

  const isArabic = lang === 'ar';
  const cleanFeatures = (features || []).filter((f) => f && f.trim().length > 2);
  const dims = parseDimensionMeasurements(dimensions);

  let moduleSpec = '';

  switch (moduleType) {
    case 'intro_banner_2400x1000':
      moduleSpec = `A+ TEMPLATE 01 — PRODUCT INTRODUCTION (2400 × 1000 px WIDE HERO BANNER):
- COMPOSITION: Full-width panoramic branded hero banner.
- PRODUCT: Prominently centered or positioned with dramatic architectural presence.
- BACKGROUND: Sophisticated modern interior tailored to appliance category.
- TYPOGRAPHY: ${
        isArabic
          ? 'Arabic typography (Cairo / Neo Sans Arabic aesthetic, Right-to-Left alignment). Clean Arabic headline introducing the appliance with understated subtitle.'
          : 'Sharp Sans Bold typography. Clean English headline celebrating product innovation with minimal supporting subtitle.'
      }
- STYLE: Luxurious commercial advertisement aesthetic with crisp studio lighting.`;
      break;

    case 'primary_features_2400x1200':
      moduleSpec = `A+ TEMPLATE 02 — PRIMARY FEATURES INFOGRAPHIC (2400 × 1200 px):
- COMPOSITION: Product hero flanked by 3 to 4 key verified specifications: ${cleanFeatures.slice(0, 4).join('; ')}.
- FEATURE CALLOUTS:
  * Vibrant red circular badges (#E53935) with minimalist white pictograms.
  * ${
    isArabic
      ? 'Arabic headline and benefit text positioned on the RIGHT with RTL alignment.'
      : 'Sharp Sans Bold / Medium feature headlines and benefit descriptions.'
  }
- FULL-WIDTH RED BENEFIT BANNER:
  * Solid vibrant red banner spanning the bottom 12% of the canvas.
  * Pure white typography stating key selling proposition in ${isArabic ? 'Arabic' : 'Sharp Sans Bold'}.
- NOON RULE: Feature claims must strictly reflect verified catalogue specifications.`;
      break;

    case 'additional_features_2400x1200':
      moduleSpec = `A+ TEMPLATE 03 — ADDITIONAL FEATURES DEEP-DIVE (2400 × 1200 px):
- COMPOSITION: Close-up macro engineering perspective displaying secondary features: ${cleanFeatures.slice(4, 8).join('; ') || cleanFeatures.join('; ')}.
- DESIGN LANGUAGE: Identical visual hierarchy to Template 02 with red circular icon badges and full-width red benefits banner.
- LANGUAGE: ${isArabic ? 'Arabic RTL typography and translation.' : 'Sharp Sans typography.'}
- ANTI-DUPLICATION: Non-overlapping features from Template 02.`;
      break;

    case 'lifestyle_banner_2400x1000':
      moduleSpec = `A+ TEMPLATE 04 — PRODUCT LIFESTYLE STORY (2400 × 1000 px):
- COMPOSITION: Expansive premium lifestyle photography placing the product in an upscale contemporary residence.
- OVERLAY: Minimalist translucent benefit pill with a single verified claim in ${isArabic ? 'Arabic' : 'Sharp Sans'}.
- MOOD: Warm, inviting, commercial editorial quality.`;
      break;

    case 'dimensions_2400x1200': {
      const dimParts: string[] = [];
      if (dims.height) dimParts.push(`Height (${dims.height})`);
      if (dims.width) dimParts.push(`Width (${dims.width})`);
      if (dims.depth) dimParts.push(`Depth (${dims.depth})`);
      const dimSummary = dimParts.length > 0 ? dimParts.join(', ') : 'only the exact dimensions provided';
      moduleSpec = `A+ TEMPLATE 05 — PRODUCT DIMENSIONS SPECIFICATION (2400 × 1200 px):
- COMPOSITION: Upright front or 3/4 angle on neutral light studio canvas.
- DIMENSION ARROWS:
  * Crisp crimson red double-ended arrows (<----->) marking ${dimSummary}.
  * Copy exact measurement numbers in mm/cm. NEVER invent or estimate missing values.
- STRICT NOON A+ RULE: DO NOT display warranty graphics or price badges. Exclude packaging weight and box contents.`;
      break;
    }

    case 'colors_2400x1000':
      moduleSpec = `A+ TEMPLATE 06 — AVAILABLE COLOUR FINISHES (2400 × 1000 px):
- COMPOSITION: Multi-unit lineup exhibiting verified colour options: ${colors || 'Standard finishes'}.
- STYLE: Clean white studio background with circular colour indicator swatches and matching red bottom banner.`;
      break;

    default:
      moduleSpec = `A+ BANNER: Branded product showcase adhering to Noon UAE A+ Content design guidelines.`;
  }

  return `Create ONE high-impact Noon UAE A+ Content banner (${isArabic ? 'Arabic Edition (RTL)' : 'English Edition'}) using the attached reference photograph.

PRODUCT DETAILS:
- Product: ${productName}
- Model: ${modelNumber}
- Target Language: ${isArabic ? 'Arabic (RTL)' : 'English'}
- Verified Specifications: ${cleanFeatures.join('; ')}

${PRODUCT_ACCURACY_BLOCK}

${PRECISE_POINTER_MAPPING_BLOCK}

${SHARP_SANS_TYPOGRAPHY_BLOCK}

${
  isArabic
    ? `ARABIC TYPOGRAPHY & RTL MANDATE:
- All text overlays, headlines, and feature descriptions MUST be rendered in professional, grammatically correct Arabic.
- Text must follow standard Right-to-Left (RTL) reading flow and alignment.
- Use a modern, elegant Arabic sans-serif typeface (Cairo / Neo Sans Arabic style) that matches the precision of Sharp Sans.
- Keep model numbers (e.g. "${modelNumber}") in their original alphanumeric form.`
    : ''
}

NOON A+ MODULE SPECIFICATION:
${moduleSpec}

OUTPUT:
Generate exactly ONE clean, high-resolution Noon UAE A+ Content banner.`;
}

export function buildSocialPosterPrompt(params: {
  productName: string;
  modelNumber?: string;
  brand?: string;
  socialPlatform: 'meta' | 'youtube' | 'tiktok';
  formatName: string;
  aspectRatio: string;
  dimensionsLabel: string;
  headline: string;
  supportingLine: string;
  cta: string;
  variantConcept: 'hero_benefit' | 'lifestyle' | 'feature_spotlight';
  fullFeatures: string[];
  colors?: string;
  lang?: 'en' | 'ar' | 'dual';
}): string {
  const {
    productName,
    modelNumber = '',
    socialPlatform,
    formatName,
    aspectRatio,
    dimensionsLabel,
    headline,
    supportingLine,
    cta,
    variantConcept,
    fullFeatures = [],
    colors = '',
    lang = 'en',
  } = params;

  const isArabic = lang === 'ar';
  const isDual = lang === 'dual';
  const isVertical = aspectRatio === '9:16';
  const isLandscape = aspectRatio === '16:9' || aspectRatio === '1.91:1';

  const stripBrandModel = (txt: string) =>
    txt
      .replace(/\bsanford\b/gi, '')
      .replace(/\b[A-Z]{2,4}\d{3,}[A-Z0-9]*\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim();

  const cleanHeadline = stripBrandModel(headline) || headline.trim();
  const cleanSupporting = stripBrandModel(supportingLine);
  const cleanTag = stripBrandModel(cta);
  const topSpecs = fullFeatures
    .map((f) => stripBrandModel(String(f || '')))
    .filter((f) => f.length > 2)
    .slice(0, 3);

  const platformName =
    socialPlatform === 'meta'
      ? 'Instagram / Facebook (organic social feed & stories)'
      : socialPlatform === 'youtube'
      ? 'YouTube'
      : 'TikTok';

  const safeZoneRule = isVertical
    ? `- 9:16 VERTICAL SAFE-ZONE & ZERO-CLIPPING MANDATE (CRITICAL):
  * Leave the TOP 16% completely free of text (handle / progress bar area).
  * Leave the BOTTOM 24% completely free of text (caption / reply bar / buttons area).
  * Leave at least 10% empty margin on the LEFT and RIGHT edges.
  * Every single letter MUST sit completely inside the central frame with generous breathing room — NEVER cropped, cut off, or touching an edge.`
    : isLandscape
    ? `- LANDSCAPE SAFE-ZONE & ZERO-CLIPPING MANDATE:
  * Asymmetric editorial split (product hero on one side, bold display headline on the opposite side).
  * Leave at least 10% empty breathing margin on all four edges so ZERO letters ever touch or clip the border.`
    : `- FEED SAFE-ZONE & ZERO-CLIPPING MANDATE (CRITICAL):
  * Leave at least 10% empty breathing margin on ALL four edges (top, bottom, left, right).
  * Every single word and graphic element must be fully visible inside the canvas with airy padding — NEVER cut off at the top or bottom edge.`;

  const conceptDirective =
    variantConcept === 'hero_benefit'
      ? `ART DIRECTION 1 — LUXURY EDITORIAL STUDIO (MAGAZINE-COVER IMPACT):
- Think Dyson / Apple / Smeg flagship Instagram launch post.
- Moody, ultra-refined studio backdrop (deep charcoal, rich espresso wood, or dramatic matte stone gradient) with crisp rim lighting, natural reflections, and subtle realistic atmospheric cues (e.g., delicate steam wisps for cooking appliances, cool mist/airflow shimmer for fans, soft golden light glow for lamps).
- Oversized, ultra-clean "Sharp Sans Bold" display headline layered with strong depth and generous negative space.
- ZERO cluttered boxes, ZERO red circular icon stickers, ZERO brochure lists — pure high-fashion product drama.`
      : variantConcept === 'lifestyle'
      ? `ART DIRECTION 2 — WARM GOLDEN-HOUR LIFESTYLE (SAVE-WORTHY INSTAGRAM PHOTO):
- Think Kinfolk / Zara Home / KitchenAid organic editorial photography.
- Bright, sunlit, authentic modern home/kitchen/living scene photographed on natural textures (warm oak, cream linen, travertine marble, lush indoor greenery) with delicious realistic plated food or contextual everyday props and shallow cinematic depth of field.
- Soft natural window light casting gentle shadows across the product.
- Minimal, airy, magazine-style typography tucked cleanly into an open quiet corner of the photo — looks effortlessly organic, NOT like a sales ad.`
      : `ART DIRECTION 3 — BOLD MODERN GRAPHIC POSTER (DESIGN-FORWARD COLOR BLOCK):
- Think contemporary design agency poster on Instagram / Pinterest — fresh, punchy, collectible.
- Rich modern color-blocked or sculptural plinth studio set tailored harmoniously to the product (warm cream, terracotta, deep slate, subtle Sanford crimson accent — clean geometric arch or stepped pedestal, crisp studio shadows).
- Feature 2 to 3 crisp, minimal big-number typographic stats integrated artfully into the layout (NO chunky red circular sticker badges and NO cluttered white text boxes!):
${topSpecs.length > 0 ? topSpecs.map((s, i) => `  ${i + 1}. ${s}`).join('\n') : '  (Highlight only verified specs from the copy above)'}
- Clean, balanced, ultra-shareable poster aesthetic.`;

  const langDirective = isArabic
    ? `LANGUAGE & TYPOGRAPHY (ARABIC):
- Render all text in crisp, natural Arabic (Right-to-Left).
- Use a refined modern geometric Arabic sans-serif typeface (Cairo / Neo Sans Arabic style).`
    : isDual
    ? `LANGUAGE & TYPOGRAPHY (DUAL ENGLISH + ARABIC):
- Render English strictly in "Sharp Sans" alongside a concise Arabic translation in a clean modern geometric Arabic sans-serif.`
    : `LANGUAGE & TYPOGRAPHY (ENGLISH — SHARP SANS ONLY):
- Render ALL text strictly in the "Sharp Sans" font family ("Sharp Sans Bold" for display headline, "Sharp Sans Medium" / "Sharp Sans Regular" for supporting line and minimal spec numbers). ZERO fallback to Arial, Helvetica, Roboto, or generic sans-serif fonts.`;

  return `Create ONE scroll-stopping, agency-grade organic social media visual for ${platformName} — ${formatName} (${aspectRatio}, target ${dimensionsLabel}).

PRODUCT (HERO SUBJECT — 100% PHOTOGRAPHIC FIDELITY):
- Subject: ${cleanHeadline || productName}
- Preserve the EXACT product geometry, proportions, buttons, handles, finishes, colors, and physically molded factory logo from the uploaded reference photo.
${colors ? `- Colours on reference: ${colors}` : ''}

${PRODUCT_ACCURACY_BLOCK}

${conceptDirective}

${safeZoneRule}

MINIMAL COPY TO RENDER (EXACT — DO NOT ADD EXTRA WORDS OR CLUTTER):
- Display Headline: "${cleanHeadline}"
${cleanSupporting ? `- Short Supporting Line: "${cleanSupporting}"` : ''}
${cleanTag ? `- Subtle plain text caption tag (NO button, NO pill, NO arrow): "${cleanTag}"` : '- NO footer tag, NO button, NO call-to-action strip.'}

STRICT ANTI-AD / ANTI-BROCHURE RULES (CRITICAL):
- ABSOLUTELY NO clickable buttons, NO pill buttons, NO ">" chevrons, NO "Shop Now" / "Buy Now" / "Shop at Stores & Online" banners, NO website URLs, NO QR codes, NO prices, NO discount tags.
- ABSOLUTELY NO oversized "sanford" text logo header at the top and NO model code (e.g. "${modelNumber || 'SF...'}") overlaid anywhere on the graphic. Keep ONLY whatever tiny factory logo is physically printed on the product itself.
- ABSOLUTELY NO repetitive template look — this visual must feel like a fresh, unique, save-worthy Instagram post crafted by a senior art director.
- NEVER clip or crop any letter against any edge of the canvas.

${langDirective}

OUTPUT:
Generate exactly ONE complete, edge-to-edge, visually arresting ${aspectRatio} (${dimensionsLabel}) social media image. No mockup phone frame, no outer border, no watermark.`;
}

