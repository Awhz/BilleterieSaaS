import { Router } from 'express';
import db from '../services/db';
import { authMiddleware, permissionMiddleware } from '../middlewares/auth';
import { z } from 'zod';

const router = Router();

const paymentModeSchema = z.object({
  code: z.string().min(2).max(10).toUpperCase(),
  label: z.string().min(2).max(100),
  isActive: z.boolean().default(true)
});

router.use(authMiddleware);

// Only allow write requests if the user has accessParametrage permission
router.use((req, res, next) => {
  if (req.method !== 'GET') {
    return permissionMiddleware('accessParametrage')(req, res, next);
  }
  next();
});

// GET all payment modes (scoped by tenant)
router.get('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const modes = await db.paymentMode.findMany({
      where: { tenantId },
      orderBy: { code: 'asc' }
    });
    return res.json(modes);
  } catch (err) {
    next(err);
  }
});

// POST create payment mode
router.post('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const bodyResult = paymentModeSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const { code, label, isActive } = bodyResult.data;

    // Check unique code within tenant
    const existing = await db.paymentMode.findFirst({
      where: { code, tenantId }
    });
    if (existing) {
      return res.status(400).json({ error: `Payment mode with code '${code}' already exists` });
    }

    const mode = await db.paymentMode.create({
      data: {
        code,
        label,
        isActive,
        tenantId
      }
    });

    return res.status(201).json(mode);
  } catch (err) {
    next(err);
  }
});

// PUT update payment mode
router.put('/:id', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const { id } = req.params;
    const bodyResult = paymentModeSchema.partial().safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    // Verify it exists in this tenant
    const existing = await db.paymentMode.findFirst({
      where: { id, tenantId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Payment mode not found' });
    }

    // If code is updated, check uniqueness
    if (bodyResult.data.code && bodyResult.data.code !== existing.code) {
      const codeExists = await db.paymentMode.findFirst({
        where: { code: bodyResult.data.code, tenantId }
      });
      if (codeExists) {
        return res.status(400).json({ error: `Payment mode with code '${bodyResult.data.code}' already exists` });
      }
    }

    const updated = await db.paymentMode.update({
      where: { id },
      data: bodyResult.data
    });

    return res.json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE payment mode
router.delete('/:id', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const { id } = req.params;

    const existing = await db.paymentMode.findFirst({
      where: { id, tenantId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Payment mode not found' });
    }

    // Check if payment mode is used in sales
    const salesCount = await db.sale.count({
      where: { paymentModeId: id }
    });
    if (salesCount > 0) {
      return res.status(400).json({ error: 'Cannot delete payment mode because it has transactions associated with it. Deactivate it instead.' });
    }

    await db.paymentMode.delete({
      where: { id }
    });

    return res.json({ message: 'Payment mode deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
