import { Router } from 'express';
import db from '../services/db';
import { authMiddleware, permissionMiddleware } from '../middlewares/auth';
import { z } from 'zod';

const router = Router();

const productSchema = z.object({
  code: z.string().min(2).max(20).toUpperCase(),
  label: z.string().min(2).max(100),
  priceTtc: z.number().positive('Price must be greater than zero'),
  isActive: z.boolean().default(true),
  familyId: z.string().uuid()
});

router.use(authMiddleware);

// Only allow write requests if the user has accessParametrage permission
router.use((req, res, next) => {
  if (req.method !== 'GET') {
    return permissionMiddleware('accessParametrage')(req, res, next);
  }
  next();
});

// GET all products (scoped by tenant, includes family info)
router.get('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const products = await db.product.findMany({
      where: { tenantId },
      include: {
        family: {
          select: { code: true, label: true }
        }
      },
      orderBy: { code: 'asc' }
    });
    return res.json(products);
  } catch (err) {
    next(err);
  }
});

// POST create product
router.post('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const bodyResult = productSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const { code, label, priceTtc, isActive, familyId } = bodyResult.data;

    // Verify product family exists and belongs to the tenant
    const family = await db.productFamily.findFirst({
      where: { id: familyId, tenantId }
    });
    if (!family) {
      return res.status(400).json({ error: 'Invalid product family selected' });
    }

    // Check unique code within tenant
    const existing = await db.product.findFirst({
      where: { code, tenantId }
    });
    if (existing) {
      return res.status(400).json({ error: `Product with code '${code}' already exists` });
    }

    const product = await db.product.create({
      data: {
        code,
        label,
        priceTtc,
        isActive,
        familyId,
        tenantId
      },
      include: {
        family: { select: { code: true, label: true } }
      }
    });

    return res.status(201).json(product);
  } catch (err) {
    next(err);
  }
});

// PUT update product
router.put('/:id', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const { id } = req.params;
    const bodyResult = productSchema.partial().safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    // Verify product exists in tenant
    const existing = await db.product.findFirst({
      where: { id, tenantId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // If updating family, verify it belongs to tenant
    if (bodyResult.data.familyId) {
      const family = await db.productFamily.findFirst({
        where: { id: bodyResult.data.familyId, tenantId }
      });
      if (!family) {
        return res.status(400).json({ error: 'Invalid product family selected' });
      }
    }

    // If updating code, verify unique within tenant
    if (bodyResult.data.code && bodyResult.data.code !== existing.code) {
      const codeExists = await db.product.findFirst({
        where: { code: bodyResult.data.code, tenantId }
      });
      if (codeExists) {
        return res.status(400).json({ error: `Product with code '${bodyResult.data.code}' already exists` });
      }
    }

    const updated = await db.product.update({
      where: { id },
      data: bodyResult.data,
      include: {
        family: { select: { code: true, label: true } }
      }
    });

    return res.json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE product
router.delete('/:id', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const { id } = req.params;

    const existing = await db.product.findFirst({
      where: { id, tenantId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Delete the product
    await db.product.delete({
      where: { id }
    });

    return res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
