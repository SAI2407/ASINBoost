const axios = require('axios');
let GoogleGenAI;

try {
  GoogleGenAI = require('@google/genai').GoogleGenAI;
} catch (e) {
  GoogleGenAI = null;
}

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_API_URL =
  process.env.GEMINI_API_URL ||
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

if (!GEMINI_API_KEY) {
  console.warn(
    '⚠️ Warning: GEMINI_API_KEY not set. AI calls will fail without a valid key. Use .env or set GEMINI_API_KEY.'
  );
}

/**
 * Builds a refined prompt to optimize Amazon listing content
 */
function buildPrompt(original) {
  const buildPrompt = ({ title, bullets, description }) => `
You are a professional Amazon copywriter and your ONLY output format is valid JSON.

BEFORE YOU BEGIN:
❌ Ignore all emoji characters in the input.
✅ Add 1 relevant emoji at the START of EACH bullet point in the output (no punctuation before the emoji).
✅ Emphasize all KEYWORDS in the TITLE and DESCRIPTION using UPPERCASE (no markdown or formatting symbols).

TASK:
Rewrite the product listing below to be:
- More persuasive and benefit-driven
- More SEO-friendly for Amazon
- Compliant with Amazon listing policies

OUTPUT RULES (IMPORTANT):
- Output ONLY valid JSON — NO explanation, NO extra text.
- Your JSON must have these keys:
  - "title": A single line string (≤200 characters) that includes relevant keywords, written naturally
  - "bullets": An array of 5 strings, each starting with a relevant emoji, and focused on clear buyer benefits (max 1–2 lines each)
  - "description": 2 short, engaging paragraphs (1–2 sentences each) that are vivid, creative, and keyword-optimized
  - "keywords": An array of 5 keyword phrases (each must appear in the title and description, and be UPPERCASED where they appear)

INPUT:
Title:
${title}

Bullet Points:
${bullets.map((b) => `- ${b}`).join('\n')}

Description:
${description}

OUTPUT JSON FORMAT (use this structure exactly):
{
  "title": "...",
  "bullets": ["🔋 ...","📸 ...","⚡ ...","...","..."],
  "description": "...",
  "keywords": ["...","...","...","...","..."],
  "image_prompts": ["Short prompt for image generation (angle/lighting/background)", "...", "..."],
  // OPTIONAL: If available, the model may also provide direct image URLs returned by an image generator
  "generated_images": ["https://...","https://...","https://..."]
}
`.trim();

  /*
    New requirement: also provide image generation prompts for alternative-angle images.
    The model should return an additional key in the JSON:
      - "image_prompts": an array of 3 short image generation prompts (each ≤20 words) describing desired angles/lighting/background for a generative image model.
    Optionally, if the model can provide direct image URLs, it may include:
      - "generated_images": an array of 3 image URLs (optional). If present, they will be used directly by the frontend.
  */

  // return the built prompt for the given original input
  return buildPrompt(original);

}




function extractJsonFromText(text) {
  if (!text || typeof text !== 'string') return null;
  // Try to extract a JSON code block first
  const fenceMatch = text.match(/```(?:json\s*)?([\s\S]*?)```/i);
  let candidate = fenceMatch ? fenceMatch[1].trim() : text.trim();

  // If candidate contains other text, try to find the first { and last }
  const firstBrace = candidate.indexOf('{');
  const lastBrace = candidate.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    candidate = candidate.slice(firstBrace, lastBrace + 1);
  }

  try {
    return JSON.parse(candidate);
  } catch (e) {
    return null;
  }
}

/**
 * Calls Gemini to optimize Amazon listing content
 */
async function optimizeWithAI(original) {
  const prompt = buildPrompt(original);

  if (!GEMINI_API_KEY) {
    // Return mock result when no API key is available
    return {
      title: original.title + ' — Optimized',
      bullets: original.bullets.map((b) => b + ' (optimized)'),
      description: original.description + '\n\n(Optimized description placeholder)',
      keywords: ['sample keyword 1', 'sample keyword 2', 'sample keyword 3'],
      image_prompts: [
        'Studio front view on white background, crisp lighting',
        'Close-up angled shot showing product detail and texture',
        'Lifestyle side view with the product in use, natural light'
      ],
      generated_images: [],
      prompt,
    };
  }

  try {
    // Use official GoogleGenAI SDK if available
    if (GoogleGenAI && GEMINI_API_URL.includes('generativelanguage.googleapis.com')) {
      const client = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
      // choose model based on GEMINI_API_URL if possible
      const modelName = GEMINI_API_URL.includes('gemini-2.5') ? 'gemini-2.5-flash' : 'gemini-1.5-flash';

      const resp = await client.models.generateContent({
        model: modelName,
        contents: [{ parts: [{ text: prompt }] }],
        temperature: 0.4,
        maxOutputTokens: 1024,
      });

      // Normalize text from SDK response
      let text = null;
      try {
        // SDK may provide candidates array
        const candidates = resp?.candidates || resp?.response?.candidates || [];
        if (candidates && candidates.length > 0) {
          const cand = candidates[0];
          if (Array.isArray(cand?.content) && cand.content.length > 0) {
            const parts = cand.content[0].parts || [];
            text = parts.map((p) => p.text || '').join('\n');
          } else if (cand?.output_text) {
            text = cand.output_text;
          }
        }
      } catch (e) {
        text = null;
      }

      if (!text) text = resp?.output_text || resp?.text || JSON.stringify(resp || {}, null, 2);

      // Try to robustly extract JSON from the model output (handles code fences)
      const parsed = extractJsonFromText(text);
      if (parsed?.title) return { ...parsed, prompt };

      // If parsing failed, retry once asking the model to return JSON only
      try {
        const clarifying = `Extract only the JSON object from the text below and return it with no extra text:\n\n${text}`;
        const retryResp = await client.models.generateContent({
          model: modelName,
          contents: [{ parts: [{ text: clarifying }] }],
          temperature: 0.0,
          maxOutputTokens: 512,
        });
        const retryCandidates = retryResp?.candidates || retryResp?.response?.candidates || [];
        const retryText = retryCandidates[0]?.content?.[0]?.parts?.map((p) => p.text).join('\n') || retryResp?.output_text || '';
        const retryParsed = extractJsonFromText(retryText);
        if (retryParsed?.title) return { ...retryParsed, prompt };
      } catch (e) {
        // ignore retry errors
      }

      return {
        title: original.title + ' — Optimized',
        bullets: original.bullets.map((b) => b + ' (optimized)'),
        description: text || 'No AI output',
        keywords: [],
        image_prompts: [],
        generated_images: [],
        prompt,
      };
    }

    // Fallback: Manual HTTP request
    const isGoogleGen = GEMINI_API_URL.includes('generativelanguage.googleapis.com');
    const headers = {
      'Content-Type': 'application/json',
    };

    const body = isGoogleGen
      ? {
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4 },
        }
      : {
          prompt,
          max_tokens: 1024,
        };

    if (isGoogleGen) {
      headers['x-goog-api-key'] = GEMINI_API_KEY;
    } else {
      headers['Authorization'] = `Bearer ${GEMINI_API_KEY}`;
    }

    const response = await axios.post(GEMINI_API_URL, body, {
      headers,
      timeout: 20000,
    });

    let text = null;
    const data = response.data;

    if (Array.isArray(data?.candidates)) {
      const cand = data.candidates[0];
      if (cand?.output) text = cand.output;
      else if (Array.isArray(cand.content)) {
        const parts = cand.content[0]?.parts || [];
        text = parts.map((p) => p.text || '').join('\n');
      }
    }

    if (!text && (data.output_text || data.text)) {
      text = data.output_text || data.text;
    }

    if (!text) text = JSON.stringify(data, null, 2);

    // Try to extract JSON from the text (handles code fences)
    const parsed = extractJsonFromText(text);
    if (parsed?.title) return { ...parsed, prompt };

    // If parsing failed, attempt a clarifying HTTP retry (ask the model to return JSON only)
    try {
      const clarifyingBody = isGoogleGen
        ? { contents: [{ parts: [{ text: `Extract and return only the JSON object from the text below:\n\n${text}` }] }], generationConfig: { temperature: 0.0 } }
        : { prompt: `Extract and return only the JSON object from the text below:\n\n${text}`, max_tokens: 512 };

      const clarHeaders = { 'Content-Type': 'application/json' };
      if (isGoogleGen) clarHeaders['x-goog-api-key'] = GEMINI_API_KEY; else clarHeaders['Authorization'] = `Bearer ${GEMINI_API_KEY}`;

      const clarResp = await axios.post(GEMINI_API_URL, clarifyingBody, { headers: clarHeaders, timeout: 15000 });
      const clarText = clarResp?.data?.candidates?.[0]?.content?.[0]?.parts?.map(p => p.text).join('\n') || clarResp?.data?.output_text || clarResp?.data?.text || JSON.stringify(clarResp.data || {}, null, 2);
      const clarParsed = extractJsonFromText(clarText);
      if (clarParsed?.title) return { ...clarParsed, prompt };
    } catch (e) {
      // ignore clarifying retry errors
    }

    return {
      title: original.title + ' — Optimized',
      bullets: original.bullets.map((b) => b + ' (optimized)'),
      description: text || 'No AI output',
      keywords: [],
      image_prompts: [],
      generated_images: [],
      prompt,
    };
  } catch (err) {
    console.error('❌ AI optimization failed:', err.message || err);
    return {
      title: original.title + ' — Optimized (error)',
      bullets: original.bullets.map((b) => b + ' (optimized - error)'),
      description:
        original.description + '\n\n(AI call failed: ' + (err.message || '') + ')',
      keywords: [],
      image_prompts: [],
      generated_images: [],
      prompt,
    };
  }
}

module.exports = { optimizeWithAI };
