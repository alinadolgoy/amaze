import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../_utils/supabase.js';
import { authenticateRequest } from '../_utils/auth.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await authenticateRequest(req, res);
  if (!user) return;

  if (req.method === 'GET') {
    try {
      const { data: deliveries, error } = await supabase
        .from('owlpost_deliveries')
        .select('id, delivery_date, content, email_count, created_at')
        .eq('user_id', user.id)
        .order('delivery_date', { ascending: false })
        .limit(5);

      if (error) {
        console.error('Failed to fetch Owlpost deliveries:', error);
        return res.status(500).json({ error: 'Failed to fetch Owlpost deliveries.' });
      }

      return res.status(200).json({ deliveries: deliveries || [] });
    } catch (err: unknown) {
      console.error('Owlpost GET error:', err);
      return res.status(500).json({ error: 'An unexpected internal server error occurred.' });
    }
  }

  // DELETE: Mark an entire day's delivery as "Done reading" (hard delete)
  const rawId = req.query.id ?? (req.body as { id?: string } | undefined)?.id;
  const deliveryId = Array.isArray(rawId) ? rawId[0] : rawId;

  if (!deliveryId || typeof deliveryId !== 'string') {
    return res.status(400).json({ error: 'Delivery id is required.' });
  }

  try {
    const { error } = await supabase
      .from('owlpost_deliveries')
      .delete()
      .eq('id', deliveryId)
      .eq('user_id', user.id);

    if (error) {
      console.error('Failed to delete Owlpost delivery:', error);
      return res.status(500).json({ error: 'Failed to delete Owlpost delivery.' });
    }

    return res.status(200).json({ ok: true, deletedId: deliveryId });
  } catch (err: unknown) {
    console.error('Owlpost DELETE error:', err);
    return res.status(500).json({ error: 'An unexpected internal server error occurred.' });
  }
}
