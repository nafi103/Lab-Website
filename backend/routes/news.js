import express from 'express';
import { z } from 'zod';
import News from '../models/News.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import {
  validateBody,
  validateObjectId,
  safeUrlSchema,
  escapeRegex,
} from '../middleware/validate.js';

const router = express.Router();

const NEWS_CATEGORIES = [
  'Research',
  'Publication',
  'Event',
  'Award',
  'Conference',
  'Collaboration',
  'General',
];

const newsBodySchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(250),
  content: z.string().min(1, 'Content is required'),
  excerpt: z.string().trim().max(1000).optional().default(''),
  category: z.enum(NEWS_CATEGORIES),
  author: z.string().trim().min(1, 'Author is required').max(120),
  image: safeUrlSchema.default(''),
  tags: z.array(z.string().trim().min(1)).optional().default([]),
  publishDate: z.union([z.string(), z.date()]).optional(),
  featured: z.boolean().optional().default(false),
  status: z.enum(['published', 'draft']).optional().default('published'),
  readTime: z.coerce.number().int().min(1).max(120).optional(),
});

function estimateReadTime(content) {
  const plain = String(content).replace(/<[^>]*>/g, ' ').trim();
  const words = plain ? plain.split(/\s+/).length : 0;
  return Math.max(1, Math.ceil(words / 200));
}

// GET /api/news/categories/all - Distinct categories for published news
router.get('/categories/all', async (_req, res, next) => {
  try {
    const categories = await News.distinct('category', {
      $or: [{ status: 'published' }, { status: { $exists: false } }],
    });
    res.json(categories);
  } catch (error) {
    next(error);
  }
});

// GET /api/news - List news articles with optional filters
router.get('/', optionalAuth, async (req, res, next) => {
  try {
    const { category, featured, limit, search, status, includeDrafts } = req.query;
    const andFilters = [];

    // Only authenticated admins can view drafts
    const canSeeDrafts = Boolean(req.admin) && (includeDrafts === 'true' || status === 'draft');
    if (canSeeDrafts) {
      if (status === 'draft') {
        andFilters.push({ status: 'draft' });
      } else if (status === 'published') {
        andFilters.push({ $or: [{ status: 'published' }, { status: { $exists: false } }] });
      }
    } else {
      andFilters.push({ $or: [{ status: 'published' }, { status: { $exists: false } }] });
    }

    if (category && category !== 'all') {
      andFilters.push({ category });
    }

    if (featured === 'true') {
      andFilters.push({ featured: true });
    }

    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      andFilters.push({
        $or: [{ title: rx }, { excerpt: rx }, { author: rx }, { tags: rx }],
      });
    }

    const query = andFilters.length > 1 ? { $and: andFilters } : andFilters[0] || {};
    let newsQuery = News.find(query).sort({ featured: -1, publishDate: -1 });

    const parsedLimit = parseInt(limit, 10);
    if (!Number.isNaN(parsedLimit) && parsedLimit > 0) {
      newsQuery = newsQuery.limit(Math.min(parsedLimit, 200));
    }

    const news = await newsQuery.lean();
    res.json(news);
  } catch (error) {
    next(error);
  }
});

// GET /api/news/:id - Get single news article
router.get('/:id', optionalAuth, validateObjectId('id'), async (req, res, next) => {
  try {
    const news = await News.findById(req.params.id).lean();
    if (!news) {
      return res.status(404).json({ message: 'News article not found' });
    }
    if (news.status === 'draft' && !req.admin) {
      return res.status(404).json({ message: 'News article not found' });
    }
    res.json(news);
  } catch (error) {
    next(error);
  }
});

// POST /api/news - Create new article (Admin only)
router.post('/', requireAuth, validateBody(newsBodySchema), async (req, res, next) => {
  try {
    const payload = { ...req.validatedBody };
    if (!payload.publishDate) delete payload.publishDate;
    if (!payload.readTime) {
      payload.readTime = estimateReadTime(payload.content);
    }

    const news = new News(payload);
    const savedNews = await news.save();
    res.status(201).json(savedNews);
  } catch (error) {
    next(error);
  }
});

// PUT /api/news/:id - Update article (Admin only)
router.put(
  '/:id',
  requireAuth,
  validateObjectId('id'),
  validateBody(newsBodySchema),
  async (req, res, next) => {
    try {
      const payload = { ...req.validatedBody };
      if (!payload.publishDate) delete payload.publishDate;
      if (!payload.readTime) {
        payload.readTime = estimateReadTime(payload.content);
      }

      const news = await News.findByIdAndUpdate(req.params.id, payload, {
        new: true,
        runValidators: true,
      });
      if (!news) {
        return res.status(404).json({ message: 'News article not found' });
      }
      res.json(news);
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/news/:id - Delete article (Admin only)
router.delete('/:id', requireAuth, validateObjectId('id'), async (req, res, next) => {
  try {
    const news = await News.findByIdAndDelete(req.params.id);
    if (!news) {
      return res.status(404).json({ message: 'News article not found' });
    }
    res.json({ message: 'News article deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
