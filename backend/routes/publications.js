import express from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import Publication from '../models/Publication.js';
import { requireAuth } from '../middleware/auth.js';
import {
  validateBody,
  validateObjectId,
  safeUrlSchema,
  escapeRegex,
} from '../middleware/validate.js';

const router = express.Router();

const PUBLICATION_TYPES = [
  'Journal Article',
  'Conference Paper',
  'Research Article',
  'Review Article',
  'Book Chapter',
  'Preprint',
];

const authorBodySchema = z.object({
  name: z.string().trim().min(1, 'Author name is required').max(120),
  isLabMember: z.boolean().default(false),
  personId: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || mongoose.Types.ObjectId.isValid(val), {
      message: 'Invalid author personId',
    }),
});

const publicationBodySchema = z.object({
  title: z.string().trim().min(1, 'Publication title is required').max(400),
  authors: z.array(authorBodySchema).min(1, 'At least one author is required'),
  journal: z.string().trim().min(1, 'Journal or venue is required').max(250),
  year: z.coerce.number().int().min(1900).max(2100),
  volume: z.string().trim().max(50).optional().default(''),
  issue: z.string().trim().max(50).optional().default(''),
  pages: z.string().trim().max(50).optional().default(''),
  doi: z.string().trim().max(200).optional().default(''),
  pdfUrl: safeUrlSchema.default(''),
  codeUrl: safeUrlSchema.default(''),
  type: z.enum(PUBLICATION_TYPES),
  abstract: z.string().max(10000).optional().default(''),
  laySummary: z.string().max(3000).optional().default(''),
  keywords: z.array(z.string().trim().min(1)).optional().default([]),
  imageUrl: safeUrlSchema.default(''),
  isHighlighted: z.boolean().optional().default(false),
  citationCount: z.coerce.number().int().min(0).optional().default(0),
});

function sanitizePublicationPayload(data) {
  const payload = { ...data };
  // Normalize DOI: strip leading https://doi.org/ if user pasted full URL, omit if empty for sparse unique index
  if (payload.doi) {
    payload.doi = payload.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').trim();
  }
  if (!payload.doi) {
    delete payload.doi;
  }
  payload.authors = payload.authors.map((a) => {
    const clean = { name: a.name, isLabMember: Boolean(a.isLabMember) };
    if (a.personId) clean.personId = a.personId;
    return clean;
  });
  return payload;
}

// GET /api/publications/stats/summary - Publication summary statistics
router.get('/stats/summary', async (_req, res, next) => {
  try {
    const stats = await Publication.aggregate([
      {
        $group: {
          _id: null,
          totalPublications: { $sum: 1 },
          totalCitations: { $sum: '$citationCount' },
          yearsActive: { $addToSet: '$year' },
          publicationTypes: { $addToSet: '$type' },
        },
      },
      {
        $project: {
          _id: 0,
          totalPublications: 1,
          totalCitations: 1,
          yearsActive: { $size: '$yearsActive' },
          publicationTypes: 1,
        },
      },
    ]);

    const yearlyStats = await Publication.aggregate([
      {
        $group: {
          _id: '$year',
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    res.json({
      summary: stats[0] || {
        totalPublications: 0,
        totalCitations: 0,
        yearsActive: 0,
        publicationTypes: [],
      },
      byYear: yearlyStats,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/publications - List publications with optional filtering
router.get('/', async (req, res, next) => {
  try {
    const { year, type, labMemberOnly, search, limit } = req.query;
    const query = {};

    if (year && year !== 'all') {
      const parsedYear = parseInt(year, 10);
      if (!Number.isNaN(parsedYear)) {
        query.year = parsedYear;
      }
    }

    if (type && type !== 'all') {
      query.type = type;
    }

    if (labMemberOnly === 'true') {
      query['authors.isLabMember'] = true;
    }

    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      query.$or = [
        { title: rx },
        { journal: rx },
        { doi: rx },
        { keywords: rx },
        { 'authors.name': rx },
      ];
    }

    let dbQuery = Publication.find(query).sort({ year: -1, createdAt: -1 });
    const parsedLimit = parseInt(limit, 10);
    if (!Number.isNaN(parsedLimit) && parsedLimit > 0) {
      dbQuery = dbQuery.limit(Math.min(parsedLimit, 200));
    }

    const publications = await dbQuery.lean();
    res.json(publications);
  } catch (error) {
    next(error);
  }
});

// GET /api/publications/:id - Get single publication
router.get('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const publication = await Publication.findById(req.params.id).lean();
    if (!publication) {
      return res.status(404).json({ message: 'Publication not found' });
    }
    res.json(publication);
  } catch (error) {
    next(error);
  }
});

// POST /api/publications - Create new publication (Admin only)
router.post('/', requireAuth, validateBody(publicationBodySchema), async (req, res, next) => {
  try {
    const payload = sanitizePublicationPayload(req.validatedBody);
    const publication = new Publication(payload);
    const savedPublication = await publication.save();
    res.status(201).json(savedPublication);
  } catch (error) {
    next(error);
  }
});

// PUT /api/publications/:id - Update publication (Admin only)
router.put(
  '/:id',
  requireAuth,
  validateObjectId('id'),
  validateBody(publicationBodySchema),
  async (req, res, next) => {
    try {
      const payload = sanitizePublicationPayload(req.validatedBody);
      const updateOp = payload.doi
        ? { $set: payload }
        : { $set: payload, $unset: { doi: 1 } };

      const publication = await Publication.findByIdAndUpdate(req.params.id, updateOp, {
        new: true,
        runValidators: true,
      });
      if (!publication) {
        return res.status(404).json({ message: 'Publication not found' });
      }
      res.json(publication);
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/publications/:id - Delete publication (Admin only)
router.delete('/:id', requireAuth, validateObjectId('id'), async (req, res, next) => {
  try {
    const publication = await Publication.findByIdAndDelete(req.params.id);
    if (!publication) {
      return res.status(404).json({ message: 'Publication not found' });
    }
    res.json({ message: 'Publication deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
