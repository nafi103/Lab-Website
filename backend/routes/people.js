import express from 'express';
import { z } from 'zod';
import Person from '../models/Person.js';
import { requireAuth } from '../middleware/auth.js';
import {
  validateBody,
  validateObjectId,
  safeUrlSchema,
  escapeRegex,
} from '../middleware/validate.js';

const router = express.Router();

const personBodySchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120),
  position: z.string().trim().min(1, 'Position is required').max(150),
  department: z.string().trim().max(150).optional().default(''),
  email: z.string().trim().email('Valid email address is required'),
  phone: z.string().trim().max(50).optional().default(''),
  office: z.string().trim().max(150).optional().default(''),
  bio: z.string().max(5000).optional().default(''),
  image: safeUrlSchema.default(''),
  expertise: z.array(z.string().trim().min(1)).optional().default([]),
  education: z.string().max(2000).optional().default(''),
  joinDate: z.union([z.string(), z.date()]).optional(),
  status: z.enum(['active', 'alumni']).optional().default('active'),
  displayOrder: z.coerce.number().int().min(0).max(9999).optional().default(0),
  socialLinks: z
    .object({
      googleScholar: safeUrlSchema.default(''),
      github: safeUrlSchema.default(''),
      linkedin: safeUrlSchema.default(''),
      orcid: safeUrlSchema.default(''),
      website: safeUrlSchema.default(''),
    })
    .optional(),
  awards: z
    .array(
      z.object({
        title: z.string().trim().min(1, 'Award title is required'),
        year: z.string().trim().optional().default(''),
      })
    )
    .optional()
    .default([]),
  publications: z
    .array(
      z.object({
        title: z.string().trim().min(1, 'Publication title is required'),
        journal: z.string().trim().optional().default(''),
        year: z.string().trim().optional().default(''),
      })
    )
    .optional()
    .default([]),
});

// GET /api/people - List team members with optional filtering & limit
router.get('/', async (req, res, next) => {
  try {
    const { status, search, limit } = req.query;
    const query = {};

    if (status === 'active') {
      query.$or = [{ status: 'active' }, { status: { $exists: false } }];
    } else if (status === 'alumni') {
      query.status = 'alumni';
    }

    if (search && search.trim()) {
      const rx = new RegExp(escapeRegex(search.trim()), 'i');
      const searchCond = [
        { name: rx },
        { position: rx },
        { department: rx },
        { expertise: rx },
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchCond }];
        delete query.$or;
      } else {
        query.$or = searchCond;
      }
    }

    let dbQuery = Person.find(query).sort({ displayOrder: 1, createdAt: -1 });
    const parsedLimit = parseInt(limit, 10);
    if (!Number.isNaN(parsedLimit) && parsedLimit > 0) {
      dbQuery = dbQuery.limit(Math.min(parsedLimit, 200));
    }

    const people = await dbQuery.lean();
    res.json(people);
  } catch (error) {
    next(error);
  }
});

// GET /api/people/:id - Get single person by ID
router.get('/:id', validateObjectId('id'), async (req, res, next) => {
  try {
    const person = await Person.findById(req.params.id).lean();
    if (!person) {
      return res.status(404).json({ message: 'Person not found' });
    }
    res.json(person);
  } catch (error) {
    next(error);
  }
});

// POST /api/people - Create new team member (Admin only)
router.post('/', requireAuth, validateBody(personBodySchema), async (req, res, next) => {
  try {
    const payload = { ...req.validatedBody };
    if (!payload.joinDate) delete payload.joinDate;
    const person = new Person(payload);
    const savedPerson = await person.save();
    res.status(201).json(savedPerson);
  } catch (error) {
    next(error);
  }
});

// PUT /api/people/:id - Update team member (Admin only)
router.put(
  '/:id',
  requireAuth,
  validateObjectId('id'),
  validateBody(personBodySchema),
  async (req, res, next) => {
    try {
      const payload = { ...req.validatedBody };
      if (!payload.joinDate) delete payload.joinDate;

      const person = await Person.findByIdAndUpdate(req.params.id, payload, {
        new: true,
        runValidators: true,
      });
      if (!person) {
        return res.status(404).json({ message: 'Person not found' });
      }
      res.json(person);
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/people/:id - Delete team member (Admin only)
router.delete('/:id', requireAuth, validateObjectId('id'), async (req, res, next) => {
  try {
    const person = await Person.findByIdAndDelete(req.params.id);
    if (!person) {
      return res.status(404).json({ message: 'Person not found' });
    }
    res.json({ message: 'Person deleted successfully' });
  } catch (error) {
    next(error);
  }
});

export default router;
