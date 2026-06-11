import { Router } from 'express';
import db from '../services/db';
import { authMiddleware, permissionMiddleware } from '../middlewares/auth';
import { z } from 'zod';

const router = Router();

const familySchema = z.object({
  code: z.string().min(2).max(10).toUpperCase(),
  label: z.string().min(2).max(100),
  isActive: z.boolean().default(true)
});

// All routes require authentication
router.use(authMiddleware);

// Only allow write requests if the user has accessParametrage permission
router.use((req, res, next) => {
  if (req.method !== 'GET') {
    return permissionMiddleware('accessParametrage')(req, res, next);
  }
  next();
});

// GET all families (scoped by tenant)
router.get('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const families = await db.productFamily.findMany({
      where: { tenantId },
      orderBy: { code: 'asc' }
    });
    return res.json(families);
  } catch (err) {
    next(err);
  }
});

// POST create family
router.post('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const bodyResult = familySchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const { code, label, isActive } = bodyResult.data;

    // Check unique code within tenant
    const existing = await db.productFamily.findFirst({
      where: { code, tenantId }
    });
    if (existing) {
      return res.status(400).json({ error: `Family with code '${code}' already exists` });
    }

    const family = await db.productFamily.create({
      data: {
        code,
        label,
        isActive,
        tenantId
      }
    });

    return res.status(201).json(family);
  } catch (err) {
    next(err);
  }
});

// PUT update family
router.put('/:id', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const { id } = req.params;
    const bodyResult = familySchema.partial().safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    // Verify it exists in this tenant
    const existing = await db.productFamily.findFirst({
      where: { id, tenantId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Product family not found' });
    }

    // If code is updated, check uniqueness
    if (bodyResult.data.code && bodyResult.data.code !== existing.code) {
      const codeExists = await db.productFamily.findFirst({
        where: { code: bodyResult.data.code, tenantId }
      });
      if (codeExists) {
        return res.status(400).json({ error: `Family with code '${bodyResult.data.code}' already exists` });
      }
    }

    const updated = await db.productFamily.update({
      where: { id },
      data: bodyResult.data
    });

    return res.json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE family
router.delete('/:id', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const { id } = req.params;

    const existing = await db.productFamily.findFirst({
      where: { id, tenantId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Product family not found' });
    }

    // Check if family has products associated
    const productCount = await db.product.count({
      where: { familyId: id }
    });
    if (productCount > 0) {
      return res.status(400).json({ error: 'Cannot delete product family because it contains products. Delete those products first.' });
    }

    await db.productFamily.delete({
      where: { id }
    });

    return res.json({ message: 'Product family deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
