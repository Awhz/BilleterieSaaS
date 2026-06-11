import { Router } from 'express';
import db from '../services/db';
import { authMiddleware, permissionMiddleware } from '../middlewares/auth';
import { z } from 'zod';

const router = Router();

const roomSchema = z.object({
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

// GET all rooms
router.get('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const rooms = await db.room.findMany({
      where: { tenantId },
      orderBy: { code: 'asc' }
    });
    return res.json(rooms);
  } catch (err) {
    next(err);
  }
});

// POST create room
router.post('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const bodyResult = roomSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const { code, label, isActive } = bodyResult.data;

    // Check unique code within tenant
    const existing = await db.room.findFirst({
      where: { code, tenantId }
    });
    if (existing) {
      return res.status(400).json({ error: `Room with code '${code}' already exists` });
    }

    const room = await db.room.create({
      data: {
        code,
        label,
        isActive,
        tenantId
      }
    });

    return res.status(201).json(room);
  } catch (err) {
    next(err);
  }
});

// PUT update room
router.put('/:id', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const { id } = req.params;
    const bodyResult = roomSchema.partial().safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    // Verify it exists in this tenant
    const existing = await db.room.findFirst({
      where: { id, tenantId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Room not found' });
    }

    // If code is updated, check uniqueness
    if (bodyResult.data.code && bodyResult.data.code !== existing.code) {
      const codeExists = await db.room.findFirst({
        where: { code: bodyResult.data.code, tenantId }
      });
      if (codeExists) {
        return res.status(400).json({ error: `Room with code '${bodyResult.data.code}' already exists` });
      }
    }

    const updated = await db.room.update({
      where: { id },
      data: bodyResult.data
    });

    return res.json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE room
router.delete('/:id', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const { id } = req.params;

    const existing = await db.room.findFirst({
      where: { id, tenantId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Room not found' });
    }

    // Check if room is used in sessions
    const sessionsCount = await db.session.count({
      where: { roomId: id }
    });
    if (sessionsCount > 0) {
      return res.status(400).json({ error: 'Cannot delete room because it is linked to sessions. Delete or update those sessions first.' });
    }

    await db.room.delete({
      where: { id }
    });

    return res.json({ message: 'Room deleted successfully' });
  } catch (err) {
    next(err);
  }
});

export default router;
