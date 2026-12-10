import { env } from '../../config/env.js';
import { ApiError } from '../../utils/ApiError.js';

export const isAiConfigured = () => Boolean(env.AI_API_KEY && env.AI_MODEL);

function assertConfigured() {
  if (!isAiConfigured()) {
    throw new ApiError(
      503,
      'AI sozlanmagan: backend/.env faylida AI_API_KEY va AI_MODEL ni kiriting (README ga qarang). Soxta javob qaytarilmaydi.',
      'AI_NOT_CONFIGURED'
    );
  }
}

export const imageBlock = (buffer, mediaType) => ({
  type: 'image',
  source: { type: 'base64', media_type: mediaType, data: buffer.toString('base64') },
});

/** Xatolarni bir xil, tushunarli ko'rinishga keltiradi */
async function failFromResponse(res) {
  let detail = '';
  try { detail = (await res.json())?.error?.message || ''; } catch { /* ignore */ }
  const keyBad = /api key|api_key|permission|unauthor/i.test(detail);
  if (res.status === 401 || res.status === 403 || (res.status === 400 && keyBad)) {
    throw new ApiError(502, 'AI API kaliti noto‘g‘ri yoki ruxsat yo‘q (AI_API_KEY ni tekshiring)', 'AI_AUTH');
  }
  if (res.status === 404) throw new ApiError(502, `AI modeli topilmadi (AI_MODEL="${env.AI_MODEL}"). ${detail}`, 'AI_MODEL');
  if (res.status === 429) throw new ApiError(429, 'AI limiti tugadi yoki so‘rovlar juda ko‘p (bepul tarifda daqiqalik limit kichik). Birozdan so‘ng urinib ko‘ring.', 'AI_RATE_LIMIT');
  if (res.status === 400) throw new ApiError(400, `AI so‘rovni qabul qilmadi: ${detail || 'noto‘g‘ri so‘rov'}`, 'AI_BAD_REQUEST');
  throw new ApiError(502, `AI xizmati xatosi (${res.status}). ${detail}`, 'AI_ERROR');
}

async function post(url, headers, body) {
  try {
    return await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body), signal: AbortSignal.timeout(120_000) });
  } catch (err) {
    const timeout = err.name === 'TimeoutError' || err.name === 'AbortError';
    throw new ApiError(504, timeout ? 'AI javob berishga ulgurmadi (vaqt tugadi). Qayta urinib ko‘ring.' : 'AI xizmatiga ulanib bo‘lmadi', 'AI_UNREACHABLE');
  }
}

async function callAnthropic({ system, messages, maxTokens }) {
  const res = await post(env.AI_API_URL, { 'x-api-key': env.AI_API_KEY, 'anthropic-version': '2023-06-01' }, { model: env.AI_MODEL, max_tokens: maxTokens, system, messages });
  if (!res.ok) await failFromResponse(res);
  const data = await res.json();
  const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
  return { text, truncated: data.stop_reason === 'max_tokens' };
}

/** Anthropic formatidagi xabarlarni Gemini formatiga o'giradi (matn + rasm) */
export function toGeminiContents(messages) {
  return messages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: (typeof m.content === 'string' ? [{ type: 'text', text: m.content }] : m.content).map((b) =>
      b.type === 'image' ? { inlineData: { mimeType: b.source.media_type, data: b.source.data } } : { text: b.text }
    ),
  }));
}

async function callGemini({ system, messages, maxTokens }) {
  const url = `${env.AI_API_URL.replace(/\/$/, '')}/models/${encodeURIComponent(env.AI_MODEL)}:generateContent`;
  const res = await post(url, { 'x-goog-api-key': env.AI_API_KEY }, {
    systemInstruction: { parts: [{ text: system }] },
    contents: toGeminiContents(messages),
    generationConfig: { maxOutputTokens: maxTokens },
  });
  if (!res.ok) await failFromResponse(res);
  const data = await res.json();
  const cand = data.candidates?.[0];
  const text = (cand?.content?.parts || []).map((p) => p.text || '').join('').trim();
  if (!text && data.promptFeedback?.blockReason) {
    throw new ApiError(400, 'AI bu so‘rovga javob bermadi (xavfsizlik filtri). So‘rovni boshqacha yozib ko‘ring.', 'AI_BLOCKED');
  }
  return { text, truncated: cand?.finishReason === 'MAX_TOKENS' };
}

/**
 * Modelga so'rov yuboradi va matnli javobni qaytaradi (vision qo'llaydi).
 * AI_PROVIDER=anthropic (default) yoki gemini. Kalit faqat backendda turadi.
 */
export async function callModel({ system, messages, maxTokens = 2500 }) {
  assertConfigured();
  const result = env.AI_PROVIDER === 'gemini'
    ? await callGemini({ system, messages, maxTokens })
    : await callAnthropic({ system, messages, maxTokens });
  if (!result.text) throw new ApiError(502, 'AI bo‘sh javob qaytardi. Qayta urinib ko‘ring.', 'AI_EMPTY');
  return result;
}

/** JSON matnni xavfsiz ajratib oladi (```json ... ``` va ortiqcha matnlarga chidamli) */
export function extractJSON(text) {
  const cleaned = String(text).replace(/```(?:json)?/gi, '').trim();
  try { return JSON.parse(cleaned); } catch { /* davom etamiz */ }
  const starts = [cleaned.indexOf('{'), cleaned.indexOf('[')].filter((i) => i >= 0);
  if (!starts.length) return null;
  const start = Math.min(...starts);
  const end = cleaned[start] === '{' ? cleaned.lastIndexOf('}') : cleaned.lastIndexOf(']');
  if (end <= start) return null;
  try { return JSON.parse(cleaned.slice(start, end + 1)); } catch { return null; }
}

/** JSON qaytaradigan so'rov. Parse bo'lmasa, modeldan bir marta tuzatishni so'raydi. */
export async function callModelJSON({ system, messages, maxTokens = 4000 }) {
  const first = await callModel({ system, messages, maxTokens });
  let data = extractJSON(first.text);
  if (data) return data;
  const retry = await callModel({
    system,
    maxTokens,
    messages: [...messages, { role: 'assistant', content: first.text }, { role: 'user', content: 'Javob yaroqli JSON emas edi. Faqat yaroqli JSON qaytar, boshqa hech narsa yozma.' }],
  });
  data = extractJSON(retry.text);
  if (!data) throw new ApiError(502, 'AI javobini o‘qib bo‘lmadi. Qayta urinib ko‘ring.', 'AI_BAD_JSON');
  return data;
}