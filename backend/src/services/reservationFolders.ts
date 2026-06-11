import { Prisma } from '@prisma/client';
import db from './db';

type TransactionClient = Prisma.TransactionClient;

export const RESERVATION_FOLDER_STATUSES = [
  'BROUILLON',
  'EN_ATTENTE',
  'PARTIELLEMENT_PAYE',
  'CLOTURE',
  'ANNULE'
] as const;

export type ReservationFolderStatus = (typeof RESERVATION_FOLDER_STATUSES)[number];

export class BusinessError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

const folderInclude = {
  createdBy: { select: { id: true, name: true, email: true } },
  contacts: {
    include: { contact: true },
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }]
  },
  items: {
    include: {
      product: { select: { id: true, code: true, label: true, priceTtc: true } },
      session: {
        select: {
          id: true,
          label: true,
          date: true,
          gauge: true,
          soldTickets: true,
          room: { select: { code: true, label: true } }
        }
      }
    },
    orderBy: { createdAt: 'asc' }
  },
  payments: {
    include: { paymentMode: { select: { id: true, code: true, label: true } } },
    orderBy: { paidAt: 'asc' }
  }
} satisfies Prisma.ReservationFolderInclude;

export type ReservationFolderWithDetails = Prisma.ReservationFolderGetPayload<{
  include: typeof folderInclude;
}>;

export function calculateFolderAmounts(folder: Pick<ReservationFolderWithDetails, 'items' | 'payments'>) {
  const totalAmount = roundMoney(folder.items.reduce((sum, item) => sum + item.totalTtc, 0));
  const paidAmount = roundMoney(folder.payments.reduce((sum, payment) => sum + payment.amount, 0));
  const remainingAmount = roundMoney(Math.max(totalAmount - paidAmount, 0));

  return { totalAmount, paidAmount, remainingAmount };
}

export function enrichFolder(folder: ReservationFolderWithDetails) {
  return {
    ...folder,
    ...calculateFolderAmounts(folder)
  };
}

export async function getFolderOrThrow(id: string, tenantId: string, tx: TransactionClient = db) {
  const folder = await tx.reservationFolder.findFirst({
    where: { id, tenantId },
    include: folderInclude
  });

  if (!folder) {
    throw new BusinessError('Dossier de reservation introuvable', 404);
  }

  return folder;
}

export async function listFolders(tenantId: string, search?: string, status?: ReservationFolderStatus) {
  const trimmedSearch = search?.trim();

  const folders = await db.reservationFolder.findMany({
    where: {
      tenantId,
      status,
      ...(trimmedSearch
        ? {
            OR: [
              { number: { contains: trimmedSearch } },
              {
                contacts: {
                  some: {
                    contact: {
                      OR: [
                        { firstName: { contains: trimmedSearch } },
                        { lastName: { contains: trimmedSearch } },
                        { email: { contains: trimmedSearch } },
                        { phone: { contains: trimmedSearch } }
                      ]
                    }
                  }
                }
              }
            ]
          }
        : {})
    },
    include: folderInclude,
    orderBy: { createdAt: 'desc' },
    take: 100
  });

  return folders.map(enrichFolder);
}

export async function createFolder(tenantId: string, userId: string, notes?: string | null, contactIds: string[] = []) {
  return db.$transaction(async (tx) => {
    const number = await generateFolderNumber(tenantId, tx);
    const uniqueContactIds = [...new Set(contactIds)];

    if (uniqueContactIds.length > 0) {
      const contactsCount = await tx.contact.count({
        where: { id: { in: uniqueContactIds }, tenantId }
      });
      if (contactsCount !== uniqueContactIds.length) {
        throw new BusinessError('Un ou plusieurs contacts sont invalides');
      }
    }

    const folder = await tx.reservationFolder.create({
      data: {
        number,
        notes: notes || null,
        status: 'BROUILLON',
        tenantId,
        createdById: userId,
        contacts: {
          create: uniqueContactIds.map((contactId, index) => ({
            contactId,
            isPrimary: index === 0
          }))
        }
      },
      include: folderInclude
    });

    return enrichFolder(folder);
  });
}

export async function updateFolderNotes(id: string, tenantId: string, notes?: string | null) {
  return db.$transaction(async (tx) => {
    const folder = await getFolderOrThrow(id, tenantId, tx);
    ensureFolderEditable(folder.status);

    const updated = await tx.reservationFolder.update({
      where: { id },
      data: { notes: notes || null },
      include: folderInclude
    });

    return enrichFolder(updated);
  });
}

export async function cancelFolder(id: string, tenantId: string) {
  return db.$transaction(async (tx) => {
    const folder = await getFolderOrThrow(id, tenantId, tx);
    if (folder.status === 'CLOTURE') {
      throw new BusinessError('Un dossier cloture ne peut plus etre modifie');
    }

    const updated = await tx.reservationFolder.update({
      where: { id: folder.id },
      data: { status: 'ANNULE' },
      include: folderInclude
    });

    return enrichFolder(updated);
  });
}

export async function addContactToFolder(id: string, tenantId: string, contactId: string, isPrimary = false) {
  return db.$transaction(async (tx) => {
    const folder = await getFolderOrThrow(id, tenantId, tx);
    ensureFolderEditable(folder.status);

    const contact = await tx.contact.findFirst({ where: { id: contactId, tenantId } });
    if (!contact) {
      throw new BusinessError('Contact introuvable', 404);
    }

    if (isPrimary) {
      await tx.reservationFolderContact.updateMany({
        where: { folderId: id },
        data: { isPrimary: false }
      });
    }

    await tx.reservationFolderContact.upsert({
      where: { folderId_contactId: { folderId: id, contactId } },
      create: { folderId: id, contactId, isPrimary },
      update: { isPrimary }
    });

    return enrichFolder(await getFolderOrThrow(id, tenantId, tx));
  });
}

export async function removeContactFromFolder(id: string, tenantId: string, contactId: string) {
  return db.$transaction(async (tx) => {
    const folder = await getFolderOrThrow(id, tenantId, tx);
    ensureFolderEditable(folder.status);

    await tx.reservationFolderContact.deleteMany({
      where: { folderId: id, contactId }
    });

    return enrichFolder(await getFolderOrThrow(id, tenantId, tx));
  });
}

export async function addFolderItem(
  id: string,
  tenantId: string,
  input: { productId: string; sessionId?: string | null; quantity: number }
) {
  return db.$transaction(async (tx) => {
    const folder = await getFolderOrThrow(id, tenantId, tx);
    ensureFolderEditable(folder.status);

    const itemData = await buildItemData(tx, tenantId, input);

    await tx.reservationFolderItem.create({
      data: {
        folderId: id,
        ...itemData
      }
    });

    return refreshFolderStatus(id, tenantId, tx);
  });
}

export async function updateFolderItem(
  id: string,
  itemId: string,
  tenantId: string,
  input: { productId?: string; sessionId?: string | null; quantity?: number }
) {
  return db.$transaction(async (tx) => {
    const folder = await getFolderOrThrow(id, tenantId, tx);
    ensureFolderEditable(folder.status);

    const existingItem = await tx.reservationFolderItem.findFirst({
      where: { id: itemId, folderId: id }
    });
    if (!existingItem) {
      throw new BusinessError('Ligne de reservation introuvable', 404);
    }

    const productId = input.productId || existingItem.productId;
    const sessionId = input.sessionId !== undefined ? input.sessionId : existingItem.sessionId;
    const quantity = input.quantity || existingItem.quantity;
    const itemData = await buildItemData(tx, tenantId, { productId, sessionId, quantity });

    await tx.reservationFolderItem.update({
      where: { id: itemId },
      data: itemData
    });

    return refreshFolderStatus(id, tenantId, tx);
  });
}

export async function deleteFolderItem(id: string, itemId: string, tenantId: string) {
  return db.$transaction(async (tx) => {
    const folder = await getFolderOrThrow(id, tenantId, tx);
    ensureFolderEditable(folder.status);

    await tx.reservationFolderItem.deleteMany({
      where: { id: itemId, folderId: id }
    });

    return refreshFolderStatus(id, tenantId, tx);
  });
}

export async function addFolderPayment(
  id: string,
  tenantId: string,
  input: { amount: number; paymentModeId: string; paidAt?: string; reference?: string | null; note?: string | null }
) {
  return db.$transaction(async (tx) => {
    const folder = await getFolderOrThrow(id, tenantId, tx);
    if (folder.status === 'ANNULE') {
      throw new BusinessError('Un dossier annule ne peut pas recevoir de paiement');
    }
    if (folder.status === 'CLOTURE') {
      throw new BusinessError('Un dossier cloture ne peut pas recevoir de paiement');
    }

    const paymentMode = await tx.paymentMode.findFirst({
      where: { id: input.paymentModeId, tenantId, isActive: true }
    });
    if (!paymentMode) {
      throw new BusinessError('Mode de paiement invalide ou inactif');
    }

    const { remainingAmount } = calculateFolderAmounts(folder);
    if (input.amount > remainingAmount) {
      throw new BusinessError(`Le paiement depasse le reste du (${remainingAmount.toFixed(2)})`);
    }

    await tx.reservationPayment.create({
      data: {
        folderId: id,
        paymentModeId: input.paymentModeId,
        amount: roundMoney(input.amount),
        paidAt: input.paidAt ? new Date(input.paidAt) : new Date(),
        reference: input.reference || null,
        note: input.note || null
      }
    });

    return refreshFolderStatus(id, tenantId, tx);
  });
}

async function buildItemData(
  tx: TransactionClient,
  tenantId: string,
  input: { productId: string; sessionId?: string | null; quantity: number }
) {
  const product = await tx.product.findFirst({
    where: { id: input.productId, tenantId, isActive: true },
    include: { sessions: { where: { isActive: true } } }
  });
  if (!product) {
    throw new BusinessError('Produit invalide ou inactif');
  }

  if (product.sessions.length > 0) {
    if (!input.sessionId) {
      throw new BusinessError(`Une seance doit etre selectionnee pour le produit '${product.label}'`);
    }

    const session = await tx.session.findFirst({
      where: { id: input.sessionId, tenantId, productId: product.id, isActive: true }
    });
    if (!session) {
      throw new BusinessError('Seance invalide ou inactive');
    }
  }

  const unitPrice = roundMoney(product.priceTtc);
  return {
    productId: product.id,
    sessionId: product.sessions.length > 0 ? input.sessionId || null : null,
    quantity: input.quantity,
    unitPrice,
    totalTtc: roundMoney(unitPrice * input.quantity)
  };
}

async function refreshFolderStatus(id: string, tenantId: string, tx: TransactionClient) {
  const folder = await getFolderOrThrow(id, tenantId, tx);
  const nextStatus = computeStatus(folder);

  const updated = await tx.reservationFolder.update({
    where: { id },
    data: { status: nextStatus },
    include: folderInclude
  });

  return enrichFolder(updated);
}

function computeStatus(folder: ReservationFolderWithDetails): ReservationFolderStatus {
  if (folder.status === 'ANNULE') {
    return 'ANNULE';
  }

  const { totalAmount, paidAmount } = calculateFolderAmounts(folder);
  if (totalAmount <= 0) {
    return 'BROUILLON';
  }
  if (paidAmount === 0) {
    return 'EN_ATTENTE';
  }
  if (paidAmount >= totalAmount) {
    return 'CLOTURE';
  }
  return 'PARTIELLEMENT_PAYE';
}

function ensureFolderEditable(status: string) {
  if (status === 'CLOTURE') {
    throw new BusinessError('Un dossier cloture ne peut plus etre modifie');
  }
  if (status === 'ANNULE') {
    throw new BusinessError('Un dossier annule ne peut plus etre modifie');
  }
}

async function generateFolderNumber(tenantId: string, tx: TransactionClient) {
  const year = new Date().getFullYear();
  const prefix = `RES-${year}-`;
  const count = await tx.reservationFolder.count({
    where: { tenantId, number: { startsWith: prefix } }
  });
  return `${prefix}${String(count + 1).padStart(6, '0')}`;
}

function roundMoney(value: number) {
  return Number(value.toFixed(2));
}
