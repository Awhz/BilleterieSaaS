import { Router } from 'express';
import db from '../services/db';
import { authMiddleware, permissionMiddleware } from '../middlewares/auth';
import { z } from 'zod';

const router = Router();

const sessionSchema = z.object({
  label: z.string().min(2).max(100),
  date: z.string().datetime(), // ISO datetime string
  gauge: z.number().int().positive('Gauge must be greater than zero'),
  productId: z.string().uuid(),
  roomId: z.string().uuid(),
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

// GET all sessions
router.get('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const sessions = await db.session.findMany({
      where: { tenantId },
      include: {
        room: { select: { code: true, label: true } },
        product: { select: { code: true, label: true } }
      },
      orderBy: { date: 'asc' }
    });
    return res.json(sessions);
  } catch (err) {
    next(err);
  }
});

// POST create session
router.post('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const bodyResult = sessionSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const { label, date, gauge, productId, roomId, isActive } = bodyResult.data;

    // Verify room exists in tenant
    const room = await db.room.findFirst({
      where: { id: roomId, tenantId, isActive: true }
    });
    if (!room) {
      return res.status(400).json({ error: 'Selected room is invalid or inactive' });
    }

    // Verify product exists in tenant
    const product = await db.product.findFirst({
      where: { id: productId, tenantId, isActive: true }
    });
    if (!product) {
      return res.status(400).json({ error: 'Selected product is invalid or inactive' });
    }

    const session = await db.session.create({
      data: {
        label,
        date: new Date(date),
        gauge,
        productId,
        roomId,
        isActive,
        tenantId
      },
      include: {
        room: { select: { code: true, label: true } },
        product: { select: { code: true, label: true } }
      }
    });

    return res.status(201).json(session);
  } catch (err) {
    next(err);
  }
});

// PUT update session
router.put('/:id', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const { id } = req.params;
    const bodyResult = sessionSchema.partial().safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    // Verify it exists in this tenant
    const existing = await db.session.findFirst({
      where: { id, tenantId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // If updating room, verify it belongs to tenant
    if (bodyResult.data.roomId) {
      const room = await db.room.findFirst({
        where: { id: bodyResult.data.roomId, tenantId, isActive: true }
      });
      if (!room) {
        return res.status(400).json({ error: 'Selected room is invalid or inactive' });
      }
    }

    // If updating product, verify it belongs to tenant
    if (bodyResult.data.productId) {
      const product = await db.product.findFirst({
        where: { id: bodyResult.data.productId, tenantId, isActive: true }
      });
      if (!product) {
        return res.status(400).json({ error: 'Selected product is invalid or inactive' });
      }
    }

    // If updating gauge, make sure it is not less than already sold tickets
    if (bodyResult.data.gauge && bodyResult.data.gauge < existing.soldTickets) {
      return res.status(400).json({ error: `Cannot set gauge below sold tickets count (${existing.soldTickets})` });
    }

    const updated = await db.session.update({
      where: { id },
      data: {
        ...bodyResult.data,
        date: bodyResult.data.date ? new Date(bodyResult.data.date) : undefined
      },
      include: {
        room: { select: { code: true, label: true } },
        product: { select: { code: true, label: true } }
      }
    });

    return res.json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE session
router.delete('/:id', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const { id } = req.params;

    const existing = await db.session.findFirst({
      where: { id, tenantId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Block deletion if tickets have been sold
    if (existing.soldTickets > 0) {
      return res.status(400).json({ error: 'Cannot delete session because tickets have already been sold for it. Deactivate it instead.' });
    }

    await db.session.delete({
      where: { id }
    });

    return res.json({ message: 'Session deleted successfully' });
  } catch (err) {
    next(err);
  }
});

// GET active sessions by product (helper for POS checkout dropdown/filters)
router.get('/by-product/:productId', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const { productId } = req.params;
    const sessions = await db.session.findMany({
      where: {
        productId,
        tenantId,
        isActive: true,
        // Optional: filter out sessions in the past, or keep simple for POC
      },
      include: {
        room: { select: { code: true, label: true } }
      },
      orderBy: { date: 'asc' }
    });
    return res.json(sessions);
  } catch (err) {
    next(err);
  }
});

export default router;
