import { Router } from 'express';
import { authMiddleware } from '../middlewares/auth';
import { z } from 'zod';
import {
  RESERVATION_FOLDER_STATUSES,
  ReservationFolderStatus,
  addContactToFolder,
  addFolderItem,
  addFolderPayment,
  cancelFolder,
  createFolder,
  deleteFolderItem,
  enrichFolder,
  getFolderOrThrow,
  listFolders,
  removeContactFromFolder,
  updateFolderItem,
  updateFolderNotes
} from '../services/reservationFolders';

const router = Router();

const createFolderSchema = z.object({
  notes: z.string().max(2000).nullable().optional(),
  contactIds: z.array(z.string().uuid()).default([])
});

const updateFolderSchema = z.object({
  notes: z.string().max(2000).nullable().optional()
});

const contactLinkSchema = z.object({
  contactId: z.string().uuid(),
  isPrimary: z.boolean().default(false)
});

const itemCreateSchema = z.object({
  productId: z.string().uuid(),
  sessionId: z.string().uuid().nullable().optional(),
  quantity: z.number().int().positive()
});

const itemUpdateSchema = z.object({
  productId: z.string().uuid().optional(),
  sessionId: z.string().uuid().nullable().optional(),
  quantity: z.number().int().positive().optional()
});

const paymentCreateSchema = z.object({
  paymentModeId: z.string().uuid(),
  amount: z.number().positive(),
  paidAt: z.string().datetime().optional(),
  reference: z.string().max(120).nullable().optional(),
  note: z.string().max(1000).nullable().optional()
});

router.use(authMiddleware);

router.get('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const statusParam = typeof req.query.status === 'string' ? req.query.status : undefined;
    const status = parseStatus(statusParam);

    const folders = await listFolders(tenantId, search, status);
    return res.json(folders);
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const folder = await getFolderOrThrow(req.params.id, req.user!.tenantId);
    return res.json(enrichFolder(folder));
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const bodyResult = createFolderSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const folder = await createFolder(
      req.user!.tenantId,
      req.user!.userId,
      bodyResult.data.notes,
      bodyResult.data.contactIds
    );

    return res.status(201).json(folder);
  } catch (err) {
    next(err);
  }
});

router.put('/:id', async (req, res, next) => {
  try {
    const bodyResult = updateFolderSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const folder = await updateFolderNotes(req.params.id, req.user!.tenantId, bodyResult.data.notes);
    return res.json(folder);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/cancel', async (req, res, next) => {
  try {
    const folder = await cancelFolder(req.params.id, req.user!.tenantId);
    return res.json(folder);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/contacts', async (req, res, next) => {
  try {
    const bodyResult = contactLinkSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const folder = await addContactToFolder(
      req.params.id,
      req.user!.tenantId,
      bodyResult.data.contactId,
      bodyResult.data.isPrimary
    );

    return res.status(201).json(folder);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/contacts/:contactId', async (req, res, next) => {
  try {
    const folder = await removeContactFromFolder(req.params.id, req.user!.tenantId, req.params.contactId);
    return res.json(folder);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/items', async (req, res, next) => {
  try {
    const bodyResult = itemCreateSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const folder = await addFolderItem(req.params.id, req.user!.tenantId, bodyResult.data);
    return res.status(201).json(folder);
  } catch (err) {
    next(err);
  }
});

router.put('/:id/items/:itemId', async (req, res, next) => {
  try {
    const bodyResult = itemUpdateSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const folder = await updateFolderItem(req.params.id, req.params.itemId, req.user!.tenantId, bodyResult.data);
    return res.json(folder);
  } catch (err) {
    next(err);
  }
});

router.delete('/:id/items/:itemId', async (req, res, next) => {
  try {
    const folder = await deleteFolderItem(req.params.id, req.params.itemId, req.user!.tenantId);
    return res.json(folder);
  } catch (err) {
    next(err);
  }
});

router.post('/:id/payments', async (req, res, next) => {
  try {
    const bodyResult = paymentCreateSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const folder = await addFolderPayment(req.params.id, req.user!.tenantId, bodyResult.data);
    return res.status(201).json(folder);
  } catch (err) {
    next(err);
  }
});

function parseStatus(status?: string) {
  if (!status || status === 'TOUS') {
    return undefined;
  }
  if (!RESERVATION_FOLDER_STATUSES.includes(status as ReservationFolderStatus)) {
    throw Object.assign(new Error('Statut de dossier invalide'), { statusCode: 400 });
  }
  return status as ReservationFolderStatus;
}

export default router;
