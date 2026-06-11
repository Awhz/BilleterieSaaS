import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../services/db';
import { authMiddleware, roleMiddleware } from '../middlewares/auth';
import { z } from 'zod';

const router = Router();

router.use(authMiddleware);
router.use(roleMiddleware(['ADMIN']));

const userCreateSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(4, 'Le mot de passe doit faire au moins 4 caractères'),
  name: z.string().min(2, 'Le nom doit faire au moins 2 caractères'),
  role: z.enum(['ADMIN', 'USER']),
  accessCaisse: z.boolean(),
  accessParametrage: z.boolean(),
  accessReservations: z.boolean()
});

const userUpdateSchema = z.object({
  email: z.string().email('Email invalide'),
  password: z.string().min(4, 'Le mot de passe doit faire au moins 4 caractères').optional().or(z.literal('')),
  name: z.string().min(2, 'Le nom doit faire au moins 2 caractères'),
  role: z.enum(['ADMIN', 'USER']),
  accessCaisse: z.boolean(),
  accessParametrage: z.boolean(),
  accessReservations: z.boolean()
});

// GET list of users in tenant
router.get('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const users = await db.user.findMany({
      where: { tenantId },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        accessCaisse: true,
        accessParametrage: true,
        accessReservations: true,
        createdAt: true
      },
      orderBy: { name: 'asc' }
    });
    return res.json(users);
  } catch (err) {
    next(err);
  }
});

// POST create user in tenant
router.post('/', async (req, res, next) => {
  try {
    const bodyResult = userCreateSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation échouée', details: bodyResult.error.format() });
    }

    const { email, password, name, role, accessCaisse, accessParametrage, accessReservations } = bodyResult.data;
    const tenantId = req.user!.tenantId;

    // Check if email already registered
    const existing = await db.user.findUnique({
      where: { email }
    });
    if (existing) {
      return res.status(400).json({ error: 'Cet email est déjà utilisé' });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const newUser = await db.user.create({
      data: {
        email,
        passwordHash,
        name,
        role,
        tenantId,
        accessCaisse,
        accessParametrage,
        accessReservations
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        accessCaisse: true,
        accessParametrage: true,
        accessReservations: true
      }
    });

    return res.status(201).json(newUser);
  } catch (err) {
    next(err);
  }
});

// PUT update user in tenant
router.put('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const tenantId = req.user!.tenantId;

    const bodyResult = userUpdateSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation échouée', details: bodyResult.error.format() });
    }

    const { email, password, name, role, accessCaisse, accessParametrage, accessReservations } = bodyResult.data;

    // Verify user belongs to same tenant
    const user = await db.user.findFirst({
      where: { id, tenantId }
    });
    if (!user) {
      return res.status(404).json({ error: 'Utilisateur introuvable' });
    }

    // Check if email is taken by another user
    if (email !== user.email) {
      const emailTaken = await db.user.findUnique({
        where: { email }
      });
      if (emailTaken) {
        return res.status(400).json({ error: 'Cet email est déjà utilisé par un autre compte' });
      }
    }

    const updateData: any = {
      email,
      name,
      role,
      accessCaisse,
      accessParametrage,
      accessReservations
    };

    if (password && password.trim() !== '') {
      updateData.passwordHash = await bcrypt.hash(password, 10);
    }

    // Block Tenant Admin from downgrading their own role
    if (id === req.user!.userId && role !== 'ADMIN') {
      return res.status(400).json({ error: 'Vous ne pouvez pas retirer votre propre rôle Administrateur' });
    }

    const updated = await db.user.update({
      where: { id },
      data: updateData,
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        accessCaisse: true,
        accessParametrage: true,
        accessReservations: true
      }
    });

    return res.json(updated);
  } catch (err) {
    next(err);
  }
});

// DELETE user in tenant
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    const tenantId = req.user!.tenantId;

    if (id === req.user!.userId) {
      return res.status(400).json({ error: 'Vous ne pouvez pas supprimer votre propre compte' });
    }

    // Verify user belongs to tenant
    const user = await db.user.findFirst({
      where: { id, tenantId }
    });
    if (!user) {
      return res.status(404).json({ error: 'Utilisateur introuvable' });
    }

    await db.user.delete({
      where: { id }
    });

    return res.json({ message: 'Utilisateur supprimé avec succès' });
  } catch (err) {
    next(err);
  }
});

export default router;
