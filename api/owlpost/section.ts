import type { VercelRequest, VercelResponse } from '@vercel/node';
import { supabase } from '../_utils/supabase.js';
import { authenticateRequest } from '../_utils/auth.js';
import type { OwlpostContent } from '../_utils/owlpost.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'DELETE') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const user = await authenticateRequest(req, res);
  if (!user) return;

  const { deliveryId, sectionId } = (req.body || {}) as {
    deliveryId?: string;
    sectionId?: string;
  };

  if (!deliveryId || !sectionId) {
    return res.status(400).json({ error: 'deliveryId and sectionId are required.' });
  }

  try {
    const { data: existing, error: fetchError } = await supabase
      .from('owlpost_deliveries')
      .select('id, delivery_date, content, email_count, created_at')
      .eq('id', deliveryId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (fetchError) {
      console.error('Failed to fetch Owlpost delivery for section dismissal:', fetchError);
      return res.status(500).json({ error: 'Failed to fetch Owlpost delivery.' });
    }

    if (!existing) {
      return res.status(404).json({ error: 'Owlpost delivery not found.' });
    }

    const currentContent = existing.content as OwlpostContent;
    const remainingSections = (currentContent.sections || []).filter((s) => s.id !== sectionId);

    // If that was the last section, delete the whole day's row
    if (remainingSections.length === 0) {
      const { error: deleteError } = await supabase
        .from('owlpost_deliveries')
        .delete()
        .eq('id', deliveryId)
        .eq('user_id', user.id);

      if (deleteError) {
        console.error('Failed to delete empty Owlpost delivery:', deleteError);
        return res.status(500).json({ error: 'Failed to delete completed Owlpost delivery.' });
      }

      return res.status(200).json({ ok: true, deliveryDeleted: true, deliveryId });
    }

    const updatedContent: OwlpostContent = {
      ...currentContent,
      sections: remainingSections
    };

    const { data: updated, error: updateError } = await supabase
      .from('owlpost_deliveries')
      .update({ content: updatedContent })
      .eq('id', deliveryId)
      .eq('user_id', user.id)
      .select('id, delivery_date, content, email_count, created_at')
      .single();

    if (updateError) {
      console.error('Failed to update Owlpost sections:', updateError);
      return res.status(500).json({ error: 'Failed to dismiss section.' });
    }

    return res.status(200).json({ ok: true, deliveryDeleted: false, delivery: updated });
  } catch (err: unknown) {
    console.error('Owlpost section DELETE error:', err);
    return res.status(500).json({ error: 'An unexpected internal server error occurred.' });
  }
}
