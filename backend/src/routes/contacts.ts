import { Router } from 'express';
import db from '../services/db';
import { authMiddleware } from '../middlewares/auth';
import { z } from 'zod';

const router = Router();

const contactSchema = z.object({
  lastName: z.string().min(1).max(100),
  firstName: z.string().min(1).max(100),
  email: z.string().email().nullable().optional().or(z.literal('')),
  phone: z.string().max(30).nullable().optional(),
  company: z.string().max(120).nullable().optional(),
  notes: z.string().max(2000).nullable().optional()
});

router.use(authMiddleware);

router.get('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const contacts = await db.contact.findMany({
      where: {
        tenantId,
        ...(search
          ? {
              OR: [
                { firstName: { contains: search } },
                { lastName: { contains: search } },
                { email: { contains: search } },
                { phone: { contains: search } },
                { company: { contains: search } }
              ]
            }
          : {})
      },
      orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      take: 100
    });

    return res.json(contacts);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const contact = await db.contact.findFirst({
      where: { id: req.params.id, tenantId },
      include: {
        folders: {
          include: {
            folder: {
              include: {
                items: true,
                payments: true,
                contacts: { include: { contact: true } }
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    if (!contact) {
      return res.status(404).json({ error: 'Contact introuvable' });
    }

    return res.json({
      ...contact,
      folders: contact.folders.map(({ folder, isPrimary }) => ({
        ...folder,
        isPrimary,
        totalAmount: roundMoney(folder.items.reduce((sum, item) => sum + item.totalTtc, 0)),
        paidAmount: roundMoney(folder.payments.reduce((sum, payment) => sum + payment.amount, 0))
      }))
    });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const bodyResult = contactSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const contact = await db.contact.create({
      data: {
        lastName: bodyResult.data.lastName,
        firstName: bodyResult.data.firstName,
        email: bodyResult.data.email || null,
        phone: bodyResult.data.phone || null,
        company: bodyResult.data.company || null,
        notes: bodyResult.data.notes || null,
        tenantId
      }
    });

    return res.status(201).json(contact);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const bodyResult = contactSchema.partial().safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const existing = await db.contact.findFirst({
      where: { id: req.params.id, tenantId }
    });
    if (!existing) {
      return res.status(404).json({ error: 'Contact introuvable' });
    }

    const contact = await db.contact.update({
      where: { id: req.params.id },
      data: normalizeContactUpdateData(bodyResult.data)
    });

    return res.json(contact);
  } catch (err) {
    next(err);
  }
});

function normalizeContactUpdateData(data: Partial<z.infer<typeof contactSchema>>) {
  return {
    ...data,
    email: data.email === undefined ? undefined : data.email || null,
    phone: data.phone === undefined ? undefined : data.phone || null,
    company: data.company === undefined ? undefined : data.company || null,
    notes: data.notes === undefined ? undefined : data.notes || null
  };
}

function roundMoney(value: number) {
  return Number(value.toFixed(2));
}

export default router;
