import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../_utils/supabase.js';
import {
  verifyOwlpostSecret,
  summarizeEmailsWithGemini,
  shiftIsoDate,
  type OwlpostEmailInput
} from '../_utils/owlpost.js';

const RETENTION_DAYS = 2;

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!verifyOwlpostSecret(req)) {
    return res.status(401).json({ error: 'Unauthorized: Invalid Owlpost secret.' });
  }

  const userId = process.env.OWLPOST_USER_ID || '';
  const geminiApiKey = process.env.GEMINI_API_KEY || '';

  if (!userId || !geminiApiKey) {
    console.error('Missing OWLPOST_USER_ID or GEMINI_API_KEY environment variables.');
    return res.status(500).json({ error: 'Server misconfigured: missing Owlpost credentials.' });
  }

  const { date, emails } = (req.body || {}) as {
    date?: string;
    emails?: OwlpostEmailInput[];
  };

  if (!Array.isArray(emails) || emails.length === 0) {
    return res.status(400).json({ error: 'Request must include a non-empty emails array.' });
  }

  const validEmails = emails.filter(
    (e) => e && typeof e.body === 'string' && e.body.trim().length > 0
  );

  if (validEmails.length === 0) {
    return res.status(400).json({ error: 'No emails with readable body content were provided.' });
  }

  const deliveryDate =
    typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)
      ? date
      : new Date().toISOString().slice(0, 10);

  try {
    // 1. Summarize & strip ads/fluff/links via Gemini
    const content = await summarizeEmailsWithGemini(validEmails, geminiApiKey);

    // 2. Upsert today's delivery for the configured user
    const { data: delivery, error: upsertError } = await supabase
      .from('owlpost_deliveries')
      .upsert(
        {
          user_id: userId,
          delivery_date: deliveryDate,
          content,
          email_count: validEmails.length
        },
        { onConflict: 'user_id,delivery_date' }
      )
      .select()
      .single();

    if (upsertError) {
      console.error('Failed to save Owlpost delivery:', upsertError);
      return res.status(500).json({ error: 'Failed to save Owlpost delivery to database.' });
    }

    // 3. Auto-prune deliveries older than RETENTION_DAYS
    const cutoffDate = shiftIsoDate(deliveryDate, -RETENTION_DAYS);
    const { error: pruneError } = await supabase
      .from('owlpost_deliveries')
      .delete()
      .eq('user_id', userId)
      .lt('delivery_date', cutoffDate);

    if (pruneError) {
      console.warn('Owlpost retention prune failed (non-fatal):', pruneError);
    }

    return res.status(200).json({ ok: true, delivery });
  } catch (err: unknown) {
    console.error('Owlpost delivery error:', err);
    const message = err instanceof Error ? err.message : 'Unexpected error generating Owlpost delivery.';
    return res.status(500).json({ error: message });
  }
}
