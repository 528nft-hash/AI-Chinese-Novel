import { Router } from 'express';
import { generateNovel, generateOutline } from '../services/aiService.js';
import { supabase } from '../services/supabaseService.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

// Generate Novel (Legacy/Direct)
router.post('/generate', requireAuth, async (req, res) => {
  // ... existing code ...
  // Keeping this for backward compatibility if needed, or redirecting logic
  try {
    const { genre, wordCount, style } = req.body;
    const user = (req as any).user;
    
    // ... same implementation as before ...
    const content = await generateNovel(genre, wordCount, style || 'Default');
    
    // ... save to db ...
     const { data, error } = await supabase
      .from('novels')
      .insert({
        user_id: user.id,
        genre,
        word_count: wordCount,
        style,
        content,
      })
      .select()
      .single();

    if (error) throw error;

    res.status(200).json({
      novelId: data.id,
      content: data.content,
      wordCount: data.word_count,
      genre: data.genre,
    });
  } catch (error) {
     res.status(500).json({ error: 'Internal server error' });
  }
});

// Generate Outline (New 5-step flow)
router.post('/outline', requireAuth, async (req, res) => {
  try {
    const { 
      genre, 
      protagonistType, 
      protagonistPersonality, 
      coreConflict, 
      chapterCount 
    } = req.body;
    
    const user = (req as any).user;

    if (!genre || !protagonistType || !protagonistPersonality || !coreConflict || !chapterCount) {
      res.status(400).json({ error: 'All fields are required' });
      return;
    }

    const outline = await generateOutline({
      genre,
      protagonistType,
      protagonistPersonality,
      coreConflict,
      chapterCount
    });

    if (!outline) {
      res.status(500).json({ error: 'Failed to generate outline' });
      return;
    }

    // Optionally save outline to DB (as a draft novel or separate outline table)
    // For now, we just return it to the frontend for confirmation
    res.status(200).json({ outline });

  } catch (error: any) {
    console.error('Outline Route Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Confirm Outline & Start Generation (New flow)
// This could be the actual "create novel" step that saves the initial state
router.post('/create-from-outline', requireAuth, async (req, res) => {
  try {
    const { outline, params } = req.body;
    const user = (req as any).user;

    // Save the approved outline as the start of the novel
    const { data, error } = await supabase
      .from('novels')
      .insert({
        user_id: user.id,
        genre: params.genre,
        word_count: 0, // Initial state
        style: JSON.stringify(params), // Store config in style or new column
        content: outline, // Start with outline
      })
      .select()
      .single();

    if (error) {
        console.error('Supabase Insert Error:', error);
        throw error;
    }

    res.status(200).json({ novelId: data.id });
  } catch (error: any) {
    console.error('Create from Outline Error:', error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

// Get History
router.get('/history', requireAuth, async (req, res) => {
    // ... existing code ...
    try {
    const user = (req as any).user;
    const { page = 1, limit = 10, genre } = req.query;

    const from = (Number(page) - 1) * Number(limit);
    const to = from + Number(limit) - 1;

    let query = supabase
      .from('novels')
      .select('*', { count: 'exact' })
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .range(from, to);

    if (genre) {
      query = query.eq('genre', genre);
    }

    const { data, count, error } = await query;

    if (error) {
      throw error;
    }

    res.status(200).json({
      data,
      total: count,
      page: Number(page),
      limit: Number(limit),
    });
  } catch (error) {
    console.error('History Error:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

import { generateNovel, generateOutline, generateChapter } from '../services/aiService.js';
// ... existing imports ...

// ... existing endpoints ...

// Get Novel Detail
router.get('/:id', requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { id } = req.params;

    const { data, error } = await supabase
      .from('novels')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Novel not found' });

    res.status(200).json(data);
  } catch (error) {
    console.error('Get Novel Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Generate Next Chapter
router.post('/:id/generate-chapter', requireAuth, async (req, res) => {
  try {
    const user = (req as any).user;
    const { id } = req.params;
    const { chapterTitle, context } = req.body; // Context can be passed or inferred from DB

    // 1. Fetch novel to get outline and current content
    const { data: novel, error: fetchError } = await supabase
      .from('novels')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (fetchError || !novel) {
        return res.status(404).json({ error: 'Novel not found' });
    }

    // 2. Parse style/config
    let styleConfig = {};
    try {
        styleConfig = JSON.parse(novel.style || '{}');
    } catch (e) {}

    // 3. Generate chapter content
    const newContent = await generateChapter({
        outline: novel.content, // Assuming content starts with outline
        chapterTitle: chapterTitle || '新章节',
        previousContent: context || novel.content,
        genre: novel.genre,
        style: JSON.stringify(styleConfig)
    });

    // 4. Append to novel content
    // Note: In a real app, we should use a separate 'chapters' table. 
    // Here we append to the text field for simplicity, adding a separator.
    const updatedContent = (novel.content || '') + '\n\n' + `## ${chapterTitle}\n\n` + newContent;

    const { error: updateError } = await supabase
        .from('novels')
        .update({ 
            content: updatedContent,
            word_count: (novel.word_count || 0) + (newContent?.length || 0)
        })
        .eq('id', id);

    if (updateError) throw updateError;

    res.status(200).json({ 
        content: newContent,
        fullContent: updatedContent 
    });

  } catch (error: any) {
    console.error('Generate Chapter Error:', error);
    res.status(500).json({ error: 'Internal server error: ' + error.message });
  }
});

export default router;
