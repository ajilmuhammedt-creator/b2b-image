import crypto from 'crypto';
import { supabaseAdmin } from './_lib/supabase-server.js';
import { requireUser } from './_lib/requireUser.js';
import {
  buildFeaturePrompt,
  buildPosterPrompt,
  buildSocialPosterPrompt,
  buildSanfordSlotPrompt,
  buildAmazonSlotPrompt,
  buildAmazonAPlusPrompt,
  buildNoonSlotPrompt,
  buildNoonAPlusPrompt,
  parseDimensionMeasurements,
  SHOPIFY_TYPOGRAPHY_COMPLIANCE_BLOCK,
} from './_lib/prompts.js';

export const config = {
  maxDuration: 300,
};

export default async function handler(req: any, res: any) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  // 1. Authenticate user
  const user = await requireUser(req, res);
  if (!user) return;
  const userId = user.id;

  const generationId = crypto.randomUUID();

  try {
    let body = req.body;
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch {
        body = {};
      }
    }

    const {
      projectId = crypto.randomUUID(),
      kind = 'feature',
      slot = 1,
      productName = 'Product',
      modelNumber = '',
      brand = 'Sanford',
      tagline = '',
      seriesName = '',
      fullFeatures = [],
      featureGroup = [],
      excludedFeatures = [],
      colors = '',
      sourceImagePath,
      sourceImageDataUrl,
      styleRefPath,
      sanfordSlot,
      settings = {},
      platform = 'shopify',
      aplusType,
      noonAplusType,
      lang = 'en',
      customInstructions,
    } = body || {};

    // 2. Project ownership verification: project's user_id must match verified user id
    if (projectId) {
      try {
        const { data: project } = await supabaseAdmin
          .from('projects')
          .select('user_id')
          .eq('id', projectId)
          .maybeSingle();

        if (project && project.user_id && project.user_id !== userId) {
          return res.status(403).json({ error: 'Forbidden: You do not have permission for this project.' });
        }

        if (!project) {
          await supabaseAdmin.from('projects').insert({
            id: projectId,
            user_id: userId,
            product_name: productName || 'Product',
            model_number: modelNumber || '',
            tagline: tagline || '',
            features: fullFeatures || [],
            colors: colors || '',
            source_image_path: sourceImagePath || '',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        }
      } catch (projErr) {
        // Table might not exist or be queried yet
      }
    }

    // 3. Daily generation limit: max 100 generations per 24 hours
    try {
      const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { count: dailyCount, error: countErr } = await supabaseAdmin
        .from('generations')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
        .gte('created_at', twentyFourHoursAgo);

      if (!countErr && dailyCount !== null && dailyCount >= 100) {
        return res.status(429).json({
          error: 'Daily generation limit reached: Maximum 100 image generations allowed per 24 hours.',
        });
      }
    } catch (limitErr) {
      // Allow generation if limit count fails
    }

    // 4. Slot 5 (Available Colour Models) verification: only generate colors slide if product has multiple colors
    // (Single-color products may use theme 'feature_highlight_extra' instead!)
    const isSocialPoster = kind === 'social_poster';
    const colorItems = String(colors || '').split(/[,;/]+/).map((s) => s.trim()).filter(Boolean);
    const isExtraHighlightSlot5 = sanfordSlot?.theme === 'feature_highlight_extra';
    if (!isSocialPoster && !isExtraHighlightSlot5 && (slot === 5 || sanfordSlot?.theme === 'colors') && colorItems.length <= 1) {
      return res.status(400).json({
        id: generationId,
        error: 'Slot 5 (Available Colour Models) cannot be generated because this product has only one colour or no colour options. Switch Single-color Slot 5 to "Highlight" to generate a close-up highlight instead.',
      });
    }

    // 4b. Slot 6 (Unit Dimension & Warranty) verification: require manual Width, Depth, and Height
    if (
      kind !== 'poster' &&
      !isSocialPoster &&
      (platform === 'shopify' || platform === 'amazon' || !platform) &&
      (slot === 6 || sanfordSlot?.theme === 'size_warranty')
    ) {
      const parsedDims = parseDimensionMeasurements(sanfordSlot?.dimensions);
      if (!parsedDims.width || !parsedDims.depth || !parsedDims.height) {
        return res.status(400).json({
          id: generationId,
          error: 'Slot 6 (Unit Dimension & Warranty) requires manual Width, Depth, and Height dimensions before generating.',
        });
      }
    }

    const openaiApiKey = process.env.OPENAI_API_KEY;
    if (!openaiApiKey) {
      return res.status(500).json({
        error: 'OPENAI_API_KEY is not configured on Vercel. Please add OPENAI_API_KEY in Vercel Project Settings > Environment Variables and redeploy.',
      });
    }

    // 1. Prepare Reference Image Buffer
    let imageBuffer: Buffer | null = null;

    if (sourceImageDataUrl && sourceImageDataUrl.includes('base64,')) {
      const base64Data = sourceImageDataUrl.split('base64,')[1];
      imageBuffer = Buffer.from(base64Data, 'base64');
    } else if (sourceImagePath) {
      // Try downloading from Supabase storage
      try {
        const { data, error } = await supabaseAdmin.storage
          .from('source-images')
          .download(sourceImagePath);

        if (!error && data) {
          const arrayBuffer = await data.arrayBuffer();
          imageBuffer = Buffer.from(arrayBuffer);
        }
      } catch (dlErr) {
        console.warn('Could not download image from Supabase storage:', dlErr);
      }

      // If that failed and sourceImagePath is a full URL, fetch it
      if (!imageBuffer && (sourceImagePath.startsWith('http://') || sourceImagePath.startsWith('https://'))) {
        const imgFetch = await fetch(sourceImagePath);
        if (imgFetch.ok) {
          const ab = await imgFetch.arrayBuffer();
          imageBuffer = Buffer.from(ab);
        }
      }
    }

    if (!imageBuffer || imageBuffer.length === 0) {
      return res.status(400).json({
        error: 'Product photograph is required. Please provide a valid sourceImagePath or sourceImageDataUrl.',
      });
    }

    // 2. Build the exact prompt based on kind
    const selectedModel = settings.model || 'gpt-image-2.5-sunburst';
    const selectedQuality = settings.quality || 'medium';
    const socialAspectRatio = body?.aspectRatio || '4:5';
    const selectedSize = isSocialPoster
      ? socialAspectRatio === '16:9' || socialAspectRatio === '1.91:1'
        ? '1536x1024'
        : socialAspectRatio === '1:1'
          ? '1024x1024'
          : '1024x1536'
      : kind === 'poster'
        ? (settings.posterSize || '1024x1536')
        : (settings.featureSize || '1024x1024');

    const dedupFeatures = (list: unknown[]): string[] => {
      const seen = new Set<string>();
      const out: string[] = [];
      for (const item of list) {
        const clean = String(item || '').trim();
        if (!clean) continue;
        const key = clean.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          out.push(clean);
        }
      }
      return out;
    };

    const uniqueFullFeatures = dedupFeatures(Array.isArray(fullFeatures) ? fullFeatures : []);
    const resolvedTheme =
      sanfordSlot?.theme ||
      (slot === 1
        ? 'hero'
        : slot === 2
          ? 'lifestyle'
          : slot === 3
            ? 'specs_part_1'
            : slot === 4
              ? 'specs_part_2'
              : slot === 5
                ? 'colors'
                : slot === 6
                  ? 'size_warranty'
                  : 'specs_part_1');

    const rawSlotFeatures = dedupFeatures(
      Array.isArray(sanfordSlot?.features) && sanfordSlot.features.length > 0
        ? sanfordSlot.features
        : Array.isArray(featureGroup)
          ? featureGroup
          : [],
    );

    const halfIdx = Math.ceil(uniqueFullFeatures.length / 2);
    const defaultPart1 = uniqueFullFeatures.slice(0, halfIdx);
    const defaultPart2 = uniqueFullFeatures.slice(halfIdx);

    const isSpecsPart1 =
      resolvedTheme === 'specs_part_1' || (slot === 3 && (platform === 'shopify' || platform === 'amazon'));
    const isSpecsPart2 =
      resolvedTheme === 'specs_part_2' || (slot === 4 && (platform === 'shopify' || platform === 'amazon'));

    let assignedFeatures = rawSlotFeatures;
    let computedExcludedFeatures = dedupFeatures([
      ...(Array.isArray(sanfordSlot?.excludedFeatures) ? sanfordSlot.excludedFeatures : []),
      ...(Array.isArray(excludedFeatures) ? excludedFeatures : []),
    ]);

    if (isSpecsPart1) {
      if (
        assignedFeatures.length === 0 ||
        (uniqueFullFeatures.length > 1 && assignedFeatures.length >= uniqueFullFeatures.length)
      ) {
        assignedFeatures = defaultPart1;
      }
      const assignedKeys = new Set(assignedFeatures.map((f) => f.toLowerCase()));
      computedExcludedFeatures = dedupFeatures([...computedExcludedFeatures, ...uniqueFullFeatures]).filter(
        (f) => !assignedKeys.has(f.toLowerCase()),
      );
    } else if (isSpecsPart2) {
      if (
        assignedFeatures.length === 0 ||
        (uniqueFullFeatures.length > 0 && assignedFeatures.length >= uniqueFullFeatures.length)
      ) {
        assignedFeatures = defaultPart2;
      }
      const assignedKeys = new Set(assignedFeatures.map((f) => f.toLowerCase()));
      computedExcludedFeatures = dedupFeatures([...computedExcludedFeatures, ...uniqueFullFeatures]).filter(
        (f) => !assignedKeys.has(f.toLowerCase()),
      );
    } else if (assignedFeatures.length === 0) {
      assignedFeatures = uniqueFullFeatures;
    }

    let prompt = '';
    if (isSocialPoster) {
      const socialPlatformRaw = String(body?.socialPlatform || 'meta').toLowerCase();
      const resolvedSocialPlatform: 'meta' | 'youtube' | 'tiktok' =
        socialPlatformRaw === 'youtube'
          ? 'youtube'
          : socialPlatformRaw === 'tiktok'
            ? 'tiktok'
            : 'meta';
      const resolvedConcept: 'hero_benefit' | 'lifestyle' | 'feature_spotlight' =
        body?.variantConcept === 'lifestyle'
          ? 'lifestyle'
          : body?.variantConcept === 'feature_spotlight'
            ? 'feature_spotlight'
            : 'hero_benefit';
      prompt = buildSocialPosterPrompt({
        productName,
        modelNumber,
        brand,
        socialPlatform: resolvedSocialPlatform,
        formatName: body?.formatName || 'Social Post',
        aspectRatio: socialAspectRatio,
        dimensionsLabel: body?.dimensionsLabel || '1080 × 1350 px',
        headline: body?.headline || productName,
        supportingLine: body?.supportingLine || tagline || uniqueFullFeatures.slice(0, 2).join(' · '),
        cta: body?.cta || 'Shop at Sanford Stores & Online',
        variantConcept: resolvedConcept,
        fullFeatures: uniqueFullFeatures,
        colors,
        lang: lang === 'ar' ? 'ar' : lang === 'dual' ? 'dual' : 'en',
      });
    } else if (kind === 'poster') {
      prompt = buildPosterPrompt({
        productName,
        fullFeatures: uniqueFullFeatures,
        colors,
        platform: platform || 'shopify',
        accentColor: settings.accentColor,
        background: settings.background,
      });
    } else if (platform === 'amazon') {
      // Amazon Product Listing Template
      const resolvedSeriesName = seriesName || body?.seriesLogo || sanfordSlot?.seriesName || '';
      prompt = buildAmazonSlotPrompt({
        productName,
        theme: resolvedTheme,
        slotNumber: slot || 1,
        slotTitle: sanfordSlot?.title || `Amazon Image ${slot}`,
        headline: sanfordSlot?.headline,
        promoBanner: sanfordSlot?.promoBanner,
        bannerFeature: sanfordSlot?.bannerFeature || body?.bannerFeature,
        callout1: sanfordSlot?.callout1 || body?.callout1,
        callout2: sanfordSlot?.callout2 || body?.callout2,
        callout3: sanfordSlot?.callout3 || body?.callout3,
        topHeadline: sanfordSlot?.topHeadline || body?.topHeadline,
        seriesName: resolvedSeriesName,
        brand,
        modelNumber,
        features: assignedFeatures,
        excludedFeatures: computedExcludedFeatures,
        dimensions: sanfordSlot?.dimensions,
        warranty: sanfordSlot?.warranty,
        colors,
      });
    } else if (platform === 'amazon_aplus') {
      // Amazon A+ Content Module
      prompt = buildAmazonAPlusPrompt({
        productName,
        moduleType: aplusType || sanfordSlot?.aplusType || 'standard_banner_970x300',
        brand,
        modelNumber,
        headline: sanfordSlot?.headline,
        features: assignedFeatures.length > 0 ? assignedFeatures : uniqueFullFeatures,
      });
    } else if (platform === 'noon') {
      // Noon UAE Product Listing Images (Slots 1-6)
      prompt = buildNoonSlotPrompt({
        productName,
        theme: sanfordSlot?.theme || `noon_slot_${slot}`,
        slotNumber: slot || 1,
        slotTitle: sanfordSlot?.title || `Noon Image ${slot}`,
        brand,
        modelNumber,
        features: assignedFeatures.length > 0 ? assignedFeatures : uniqueFullFeatures,
        dimensions: sanfordSlot?.dimensions,
        colors,
      });
    } else if (platform === 'noon_aplus') {
      // Noon UAE A+ Content Module (English or Arabic)
      prompt = buildNoonAPlusPrompt({
        productName,
        moduleType: noonAplusType || sanfordSlot?.noonAplusType || 'intro_banner_2400x1000',
        slotNumber: slot || 1,
        modelNumber,
        features: assignedFeatures.length > 0 ? assignedFeatures : uniqueFullFeatures,
        dimensions: sanfordSlot?.dimensions,
        colors,
        lang: lang || sanfordSlot?.noonLanguage || 'en',
      });
    } else if (sanfordSlot && sanfordSlot.theme) {
      // Shopify / BuySanford Pattern
      const isSizeWarranty = sanfordSlot.theme === 'size_warranty' || sanfordSlot.slot === 6;
      const resolvedSeriesName = seriesName || body?.seriesLogo || sanfordSlot.seriesName || '';
      prompt = buildSanfordSlotPrompt({
        productName,
        brand,
        modelNumber,
        theme: sanfordSlot.theme,
        slotTitle: sanfordSlot.title || `Image ${slot}`,
        headline: sanfordSlot.headline,
        promoBanner: sanfordSlot.promoBanner,
        bannerFeature: sanfordSlot.bannerFeature || body?.bannerFeature,
        callout1: sanfordSlot.callout1 || body?.callout1,
        callout2: sanfordSlot.callout2 || body?.callout2,
        callout3: sanfordSlot.callout3 || body?.callout3,
        topHeadline: sanfordSlot.topHeadline || body?.topHeadline,
        seriesName: resolvedSeriesName,
        features: assignedFeatures,
        excludedFeatures: computedExcludedFeatures,
        dimensions: sanfordSlot.dimensions,
        weight: isSizeWarranty ? undefined : sanfordSlot.weight,
        whatsInTheBox: isSizeWarranty ? undefined : sanfordSlot.whatsInTheBox,
        warranty: sanfordSlot.warranty,
        colors,
        accentColor: settings.accentColor,
        background: settings.background,
        sanfordStyle: settings.sanfordStyle || 'classic_red',
      });
    } else {
      prompt = buildFeaturePrompt({
        productName,
        fullFeatures: uniqueFullFeatures,
        selectedFeatureGroup: assignedFeatures.length > 0 ? assignedFeatures : featureGroup,
        slot: slot || 1,
        platform: platform || 'shopify',
        accentColor: settings.accentColor,
        background: settings.background,
      });
    }

    // 3. Style Lock Prompt Guidance
    if (settings.styleLock && slot > 1) {
      prompt += '\n\nSTYLE CONSISTENCY MANDATE: Match the exact studio lighting, perspective, realism, color temperature, and clean studio aesthetic of the approved Slot 1 hero image. Maintain identical product material textures and finish.';
    }

    // 3b. Slot-Specific Feedback & Error Correction (User Iterative Refinement)
    if (customInstructions && typeof customInstructions === 'string' && customInstructions.trim()) {
      prompt += `\n\nUSER MODIFICATION AND ERROR CORRECTION INSTRUCTIONS (HIGHEST PRIORITY OVERRIDE):\n${customInstructions.trim()}\nApply these exact fixes and revisions to the product visualization while strictly preserving all other valid product design specifications, brand aesthetics, and photorealistic studio quality.`;
    }

    // 3c. Strict Typography Compliance Lock — enforce "Sharp Sans" for EVERY letter rendered in any text-bearing image
    const isZeroTextSlot =
      !isSocialPoster &&
      (((kind !== 'poster' && (resolvedTheme === 'hero' || slot === 1) && platform !== 'amazon_aplus' && platform !== 'noon_aplus') ||
        (platform === 'amazon' && (slot === 2 || resolvedTheme === 'lifestyle')) ||
        platform === 'noon'));
    const isArabicOnly =
      (platform === 'noon_aplus' && (lang === 'ar' || sanfordSlot?.noonLanguage === 'ar')) ||
      (isSocialPoster && lang === 'ar');

    if (!isZeroTextSlot && !isArabicOnly) {
      prompt += `\n\n${SHOPIFY_TYPOGRAPHY_COMPLIANCE_BLOCK}\nFINAL SHARP SANS FONT VERIFICATION (ALL LETTERS & DIGITS): Every single letter, word, number, symbol, and unit rendered anywhere on this generated image—including headings, subheadings, red banners, circular callouts, feature points, badges, annotations, labels, warranty ribbons, dimension numbers, and user-requested edits—MUST render strictly in the "Sharp Sans" font family ONLY. ZERO substitution or fallback to Arial, Helvetica, Roboto, Inter, Open Sans, or any generic sans-serif font is allowed.`;
    }

    // 4. Call OpenAI Images Edit API with retry
    const hashedUserId = crypto.createHash('sha256').update(userId).digest('hex');

    const callOpenAi = async (): Promise<any> => {
      const form = new FormData();
      const imageBlob = new Blob([new Uint8Array(imageBuffer!)], { type: 'image/png' });
      form.append('image', imageBlob, 'product.png');

      form.append('model', selectedModel);
      form.append('prompt', prompt);
      form.append('size', selectedSize);
      form.append('quality', selectedQuality);
      form.append('output_format', 'png');
      form.append('n', '1');
      form.append('safety_identifier', hashedUserId);

      const response = await fetch('https://api.openai.com/v1/images/edits', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openaiApiKey}`,
        },
        body: form,
      });

      if (!response.ok) {
        const errText = await response.text();
        let parsedErr: any;
        try {
          parsedErr = JSON.parse(errText);
        } catch {
          parsedErr = { message: errText };
        }
        const error: any = new Error(parsedErr.error?.message || parsedErr.message || `OpenAI error ${response.status}`);
        error.status = response.status;
        error.data = parsedErr;
        throw error;
      }

      return await response.json();
    };

    let result: any;
    try {
      result = await callOpenAi();
    } catch (firstErr: any) {
      // Step 8 in plan: Retry once after 3s on 429 or 5xx
      if (firstErr.status === 429 || (firstErr.status && firstErr.status >= 500)) {
        console.log(`Received status ${firstErr.status}, retrying OpenAI request in 3s...`);
        await new Promise((resolve) => setTimeout(resolve, 3000));
        result = await callOpenAi();
      } else {
        throw firstErr;
      }
    }

    const b64Json = result.data?.[0]?.b64_json;
    if (!b64Json) {
      throw new Error('OpenAI did not return image data.');
    }

    const pngBuffer = Buffer.from(b64Json, 'base64');
    const imagePath = `${userId}/${projectId}/${generationId}.png`;

    // 5. Upload to Supabase Storage: generated-images
    let publicUrl = '';
    try {
      const { error: uploadError } = await supabaseAdmin.storage
        .from('generated-images')
        .upload(imagePath, pngBuffer, {
          contentType: 'image/png',
          upsert: true,
        });

      if (uploadError) {
        console.warn('Storage upload error:', uploadError.message);
      }

      // Get signed URL (bucket is private)
      const { data: urlData } = await supabaseAdmin.storage
        .from('generated-images')
        .createSignedUrl(imagePath, 3600);

      publicUrl = urlData?.signedUrl || '';
    } catch (storageErr) {
      console.warn('Supabase storage upload error:', storageErr);
    }

    // Fallback URL if public URL not accessible
    const dataUrl = `data:image/png;base64,${b64Json}`;
    const effectiveUrl = publicUrl || dataUrl;

    // 6. Record row in generations table
    try {
      await supabaseAdmin.from('generations').insert({
        id: generationId,
        project_id: projectId,
        user_id: userId,
        kind,
        slot: kind === 'poster' ? null : slot,
        theme: sanfordSlot?.theme || (kind === 'poster' ? 'poster' : 'hero'),
        slot_title: sanfordSlot?.title || (kind === 'poster' ? 'Poster' : `Image ${slot}`),
        model: selectedModel,
        quality: selectedQuality,
        size: selectedSize,
        settings,
        prompt,
        status: 'done',
        image_path: imagePath,
        image_url: effectiveUrl,
        usage: result.usage || null,
        created_at: new Date().toISOString(),
      });
    } catch (dbErr) {
      console.warn('Could not save to generations table (table might not exist yet):', dbErr);
    }

    return res.status(200).json({
      id: generationId,
      projectId,
      kind,
      slot: kind === 'poster' ? null : slot,
      imagePath,
      imageUrl: effectiveUrl,
      b64_json: b64Json,
      prompt,
      usage: result.usage || null,
      model: selectedModel,
      size: selectedSize,
    });
  } catch (err: any) {
    console.error('Error generating image:', err);
    return res.status(err.status || 500).json({
      id: generationId,
      error: err.message || 'An error occurred while generating the image.',
      details: err.data || null,
    });
  }
}
