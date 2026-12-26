import express from 'express';
import { z } from 'zod';
import SiteSettings, { DEFAULT_SITE_SETTINGS } from '../models/SiteSettings.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, safeUrlSchema } from '../middleware/validate.js';

const router = express.Router();

const siteSettingsSchema = z.object({
  labName: z.string().trim().min(1, 'Lab name is required').max(120),
  tagline: z.string().trim().max(300).optional().default(''),
  logoUrl: safeUrlSchema.default(''),
  banner: z
    .object({
      title: z.string().trim().min(1, 'Banner title is required').max(200),
      subtitle: z.string().trim().max(500).optional().default(''),
    })
    .optional(),
  about: z
    .object({
      heroTitle: z.string().trim().max(200).optional().default(''),
      heroSubtitle: z.string().trim().max(500).optional().default(''),
      heroImage: safeUrlSchema.default('/lab-image.png'),
      mission: z.array(z.string().trim()).optional().default([]),
      researchAreas: z
        .array(
          z.object({
            title: z.string().trim().min(1, 'Research area title is required'),
            description: z.string().trim().min(1, 'Research area description is required'),
          })
        )
        .optional()
        .default([]),
      facilities: z.array(z.string().trim()).optional().default([]),
      collaborations: z.array(z.string().trim()).optional().default([]),
      contactNote: z.string().trim().max(1000).optional().default(''),
    })
    .optional(),
  contact: z
    .object({
      addressLines: z.array(z.string().trim()).optional().default([]),
      email: z.string().trim().max(200).optional().default(''),
      phone: z.string().trim().max(100).optional().default(''),
      officeHours: z.array(z.string().trim()).optional().default([]),
      inquiries: z
        .array(
          z.object({
            title: z.string().trim().min(1),
            details: z.array(z.string().trim()).default([]),
          })
        )
        .optional()
        .default([]),
    })
    .optional(),
  socialLinks: z
    .object({
      twitter: safeUrlSchema.default(''),
      linkedin: safeUrlSchema.default(''),
      github: safeUrlSchema.default(''),
      googleScholar: safeUrlSchema.default(''),
      email: z.string().trim().max(200).optional().default(''),
    })
    .optional(),
  footer: z
    .object({
      description: z.string().trim().max(1000).optional().default(''),
    })
    .optional(),
});

// GET /api/settings - Public site configuration
router.get('/', async (req, res, next) => {
  try {
    const doc = await SiteSettings.findOne({ key: 'main' }).lean();
    if (!doc) {
      return res.json(DEFAULT_SITE_SETTINGS);
    }
    res.json({
      ...DEFAULT_SITE_SETTINGS,
      ...doc,
      banner: { ...DEFAULT_SITE_SETTINGS.banner, ...(doc.banner || {}) },
      about: { ...DEFAULT_SITE_SETTINGS.about, ...(doc.about || {}) },
      contact: { ...DEFAULT_SITE_SETTINGS.contact, ...(doc.contact || {}) },
      socialLinks: { ...DEFAULT_SITE_SETTINGS.socialLinks, ...(doc.socialLinks || {}) },
      footer: { ...DEFAULT_SITE_SETTINGS.footer, ...(doc.footer || {}) },
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/settings - Protected admin settings update
router.put('/', requireAuth, validateBody(siteSettingsSchema), async (req, res, next) => {
  try {
    const updated = await SiteSettings.findOneAndUpdate(
      { key: 'main' },
      { ...req.validatedBody, key: 'main' },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
    ).lean();

    res.json(updated);
  } catch (error) {
    next(error);
  }
});

export default router;
