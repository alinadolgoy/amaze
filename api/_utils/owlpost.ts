import crypto from 'node:crypto';
import type { VercelRequest } from '@vercel/node';

export interface OwlpostEmailInput {
  subject: string;
  from: string;
  body: string;
}

export interface OwlpostItem {
  headline: string;
  summary: string;
}

export interface OwlpostSection {
  id: string;
  category: string;
  items: OwlpostItem[];
}

export interface OwlpostContent {
  summary: string;
  sections: OwlpostSection[];
}

export interface OwlpostDeliveryRow {
  id: string;
  user_id: string;
  delivery_date: string;
  content: OwlpostContent;
  email_count: number;
  created_at: string;
}

/**
 * Constant-time check of `Authorization: Bearer <OWLPOST_SECRET>`
 */
export function verifyOwlpostSecret(req: VercelRequest): boolean {
  const expected = process.env.OWLPOST_SECRET || '';
  if (!expected) return false;

  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return false;

  const provided = authHeader.slice('Bearer '.length).trim();
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');

  if (expectedBuf.length !== providedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Strip URLs from plain text (defense-in-depth so no links leak into the UI)
 */
export function stripUrls(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\((?:https?:\/\/|mailto:)[^)]+\)/gi, '$1')
    .replace(/<(?:https?:\/\/|mailto:)[^>]+>/gi, '')
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\bwww\.\S+/gi, '')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

/**
 * Clean raw email HTML/text: strip tags, scripts/styles, URLs, tracking boilerplate,
 * and excessive whitespace before sending to the LLM.
 */
export function cleanEmailBody(raw: string): string {
  const withoutBlocks = raw
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');

  const withoutTags = withoutBlocks
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|h[1-6]|tr)>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");

  const withoutUrls = stripUrls(withoutTags);

  // Drop common newsletter unsubscribe / footer tails
  const footerMarkers = [
    /\n\s*unsubscribe\b[\s\S]*$/i,
    /\n\s*manage your subscriptions\b[\s\S]*$/i,
    /\n\s*want to advertise in\b[\s\S]*$/i,
    /\n\s*if you have any comments or feedback\b[\s\S]*$/i
  ];

  let cleaned = withoutUrls;
  for (const marker of footerMarkers) {
    cleaned = cleaned.replace(marker, '');
  }

  cleaned = cleaned
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  // Safety cap per email (~24k chars is plenty for any daily newsletter)
  return cleaned.slice(0, 24000);
}

interface GeminiRawResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
  error?: { message?: string };
}

interface RawLlmOutput {
  summary: string;
  sections: Array<{
    category: string;
    items: Array<{
      headline: string;
      summary: string;
    }>;
  }>;
}

/**
 * Aggregate and summarize cleaned emails into a structured, ad-free, link-free briefing via Gemini.
 */
export async function summarizeEmailsWithGemini(
  emails: OwlpostEmailInput[],
  apiKey: string
): Promise<OwlpostContent> {
  const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const formattedEmails = emails
    .map((email, idx) => {
      const cleaned = cleanEmailBody(email.body);
      return `=== EMAIL ${idx + 1} ===\nFrom: ${email.from}\nSubject: ${email.subject}\n\n${cleaned}`;
    })
    .join('\n\n');

  const systemInstruction = [
    'You are Owlpost, a sharp executive news editor creating a single morning briefing from multiple daily newsletters.',
    'Rules:',
    '1. Remove ALL ads, sponsors (e.g. "(Sponsor)", "Together with ..."), job boards, referral promos, sign-off chatter, and fluff.',
    '2. Deduplicate: if multiple emails cover the same story, merge them into a single concise item.',
    '3. Include ZERO links, URLs, or domain names anywhere in your output.',
    '4. Group the news into 3 to 6 logical, scannable categories (e.g. "AI & Models", "Big Tech & Industry", "Engineering & Dev", "Quick Bites").',
    '5. Keep each item headline punchy and each summary to 2-3 crisp, high-signal sentences.',
    '6. Write a 1-2 sentence top-level "summary" capturing the overall theme of the morning.'
  ].join('\n');

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemInstruction }]
      },
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Aggregate and summarize these ${emails.length} morning email(s) into today's briefing:\n\n${formattedEmails}`
            }
          ]
        }
      ],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          required: ['summary', 'sections'],
          properties: {
            summary: { type: 'STRING' },
            sections: {
              type: 'ARRAY',
              items: {
                type: 'OBJECT',
                required: ['category', 'items'],
                properties: {
                  category: { type: 'STRING' },
                  items: {
                    type: 'ARRAY',
                    items: {
                      type: 'OBJECT',
                      required: ['headline', 'summary'],
                      properties: {
                        headline: { type: 'STRING' },
                        summary: { type: 'STRING' }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }
    })
  });

  const payload = (await response.json()) as GeminiRawResponse;

  if (!response.ok) {
    throw new Error(payload.error?.message || `Gemini API returned HTTP ${response.status}`);
  }

  const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error('Gemini API returned an empty response.');
  }

  const parsed = JSON.parse(rawText) as RawLlmOutput;

  const sections: OwlpostSection[] = (parsed.sections || [])
    .filter((sec) => sec && sec.category && Array.isArray(sec.items) && sec.items.length > 0)
    .map((sec, idx) => ({
      id: `sec-${idx + 1}`,
      category: stripUrls(sec.category),
      items: sec.items
        .filter((item) => item && item.headline && item.summary)
        .map((item) => ({
          headline: stripUrls(item.headline),
          summary: stripUrls(item.summary)
        }))
    }))
    .filter((sec) => sec.items.length > 0);

  return {
    summary: stripUrls(parsed.summary || 'Your morning briefing is ready.'),
    sections
  };
}

/**
 * Compute YYYY-MM-DD date string shifted by `offsetDays` from a base YYYY-MM-DD date.
 */
export function shiftIsoDate(isoDate: string, offsetDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + offsetDays));
  return dt.toISOString().slice(0, 10);
}
