import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../services/db';
import { generateToken } from '../utils/jwt';
import { authMiddleware } from '../middlewares/auth';
import { z } from 'zod';

const router = Router();

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4)
});

router.post('/login', async (req, res, next) => {
  try {
    const bodyResult = loginSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Invalid inputs', details: bodyResult.error.format() });
    }

    const { email, password } = bodyResult.data;

    // Find user
    const user = await db.user.findUnique({
      where: { email }
    });

    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate JWT
    const token = generateToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      tenantId: user.tenantId,
      accessCaisse: user.accessCaisse,
      accessParametrage: user.accessParametrage,
      accessReservations: user.accessReservations
    });

    return res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.tenantId,
        accessCaisse: user.accessCaisse,
        accessParametrage: user.accessParametrage,
        accessReservations: user.accessReservations
      }
    });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const user = await db.user.findUnique({
      where: { id: req.user.userId }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenantId: user.tenantId,
        accessCaisse: user.accessCaisse,
        accessParametrage: user.accessParametrage,
        accessReservations: user.accessReservations
      }
    });
  } catch (err) {
    next(err);
  }
});

const registerTenantSchema = z.object({
  tenantCode: z.string().min(2, 'Le code doit faire au moins 2 caractères').regex(/^[a-z0-9-]+$/, 'Le code ne doit contenir que des lettres minuscules, chiffres et tirets'),
  tenantName: z.string().min(2, 'Le nom doit faire au moins 2 caractères'),
  adminEmail: z.string().email('Email invalide'),
  adminName: z.string().min(2, 'Le nom de l\'administrateur doit faire au moins 2 caractères'),
  adminPassword: z.string().min(4, 'Le mot de passe doit faire au moins 4 caractères')
});

router.post('/register-tenant', async (req, res, next) => {
  try {
    const bodyResult = registerTenantSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation échouée', details: bodyResult.error.format() });
    }

    const { tenantCode, tenantName, adminEmail, adminName, adminPassword } = bodyResult.data;

    // Check if tenant code exists
    const existingTenant = await db.tenant.findUnique({
      where: { code: tenantCode }
    });
    if (existingTenant) {
      return res.status(400).json({ error: 'Ce code d\'organisation est déjà utilisé' });
    }

    // Check if user email exists
    const existingUser = await db.user.findUnique({
      where: { email: adminEmail }
    });
    if (existingUser) {
      return res.status(400).json({ error: 'Cet email d\'administrateur est déjà utilisé' });
    }

    // Hash admin password
    const passwordHash = await bcrypt.hash(adminPassword, 10);

    // Create everything inside transaction
    const result = await db.$transaction(async (tx) => {
      // 1. Create Tenant
      const tenant = await tx.tenant.create({
        data: {
          code: tenantCode,
          name: tenantName
        }
      });

      // 2. Create Admin User
      const admin = await tx.user.create({
        data: {
          email: adminEmail,
          passwordHash,
          name: adminName,
          role: 'ADMIN',
          tenantId: tenantCode,
          accessCaisse: true,
          accessParametrage: true,
          accessReservations: true
        }
      });

      // 3. Seed Default Tenant Data (so the organization works immediately)
      const family = await tx.productFamily.create({
        data: {
          code: 'BILLET',
          label: 'Billetterie',
          tenantId: tenantCode
        }
      });

      const room = await tx.room.create({
        data: {
          code: 'SALLE-A',
          label: 'Grande Salle',
          tenantId: tenantCode
        }
      });

      const product = await tx.product.create({
        data: {
          code: 'STANDARD',
          label: 'Billet Standard',
          priceTtc: 15.00,
          familyId: family.id,
          tenantId: tenantCode
        }
      });

      const dateToday14h = new Date();
      dateToday14h.setHours(14, 0, 0, 0);

      await tx.session.create({
        data: {
          label: 'Séance Inaugurale 14:00',
          date: dateToday14h,
          gauge: 50,
          productId: product.id,
          roomId: room.id,
          tenantId: tenantCode
        }
      });

      await tx.paymentMode.createMany({
        data: [
          { code: 'CB', label: 'Carte Bancaire', tenantId: tenantCode },
          { code: 'ESP', label: 'Espèces', tenantId: tenantCode }
        ]
      });

      return { tenant, admin };
    });

    return res.status(201).json({
      message: 'Organisation créée avec succès',
      tenant: result.tenant,
      admin: {
        id: result.admin.id,
        email: result.admin.email,
        name: result.admin.name
      }
    });
  } catch (err) {
    next(err);
  }
});

export default router;
