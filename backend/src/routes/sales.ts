import { Router } from 'express';
import db from '../services/db';
import { authMiddleware, permissionMiddleware } from '../middlewares/auth';
import { z } from 'zod';

const router = Router();

const saleLineInputSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().positive('Quantity must be at least 1'),
  sessionId: z.string().uuid().nullable().optional()
});

const saleInputSchema = z.object({
  paymentModeId: z.string().uuid(),
  lines: z.array(saleLineInputSchema).min(1, 'Sale must contain at least one product')
});

router.use(authMiddleware);

// GET sales history (scoped by tenant, latest first)
router.get('/', async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const sales = await db.sale.findMany({
      where: { tenantId },
      include: {
        user: { select: { name: true } },
        paymentMode: { select: { code: true, label: true } },
        saleLines: {
          include: {
            product: { select: { code: true, label: true } },
            session: { select: { label: true, date: true, room: { select: { label: true } } } }
          }
        }
      },
      orderBy: { date: 'desc' },
      take: 50 // Limit to latest 50 sales for POC
    });
    return res.json(sales);
  } catch (err) {
    next(err);
  }
});

// POST process sale
router.post('/', permissionMiddleware('accessCaisse'), async (req, res, next) => {
  try {
    const tenantId = req.user!.tenantId;
    const userId = req.user!.userId;

    const bodyResult = saleInputSchema.safeParse(req.body);
    if (!bodyResult.success) {
      return res.status(400).json({ error: 'Validation failed', details: bodyResult.error.format() });
    }

    const { paymentModeId, lines } = bodyResult.data;

    // We process everything inside a database transaction to ensure atomicity
    const sale = await db.$transaction(async (tx) => {
      // 1. Verify payment mode exists and is active in tenant
      const paymentMode = await tx.paymentMode.findFirst({
        where: { id: paymentModeId, tenantId, isActive: true }
      });
      if (!paymentMode) {
        throw new Error('Invalid or inactive payment mode selected');
      }

      // 2. Fetch all products referenced
      const productIds = lines.map(l => l.productId);
      const products = await tx.product.findMany({
        where: {
          id: { in: productIds },
          tenantId,
          isActive: true
        },
        include: {
          sessions: {
            where: { isActive: true }
          }
        }
      });

      // Verify that all products exist and are active
      if (products.length !== productIds.length) {
        throw new Error('One or more products are invalid, inactive, or belong to another tenant');
      }

      // Map products by ID for fast lookup
      const productMap = new Map(products.map(p => [p.id, p]));

      // 3. Calculate totals & validate sessions gauge/capacities
      let totalTtc = 0;
      const linesData = [];

      for (const line of lines) {
        const product = productMap.get(line.productId)!;

        // If product has active sessions, client must select one
        if (product.sessions.length > 0) {
          if (!line.sessionId) {
            throw new Error(`Une séance doit être sélectionnée pour le produit '${product.label}'`);
          }

          // Fetch the session in transaction to ensure lock-free concurrency
          const session = await tx.session.findUnique({
            where: { id: line.sessionId },
            include: { room: true }
          });

          if (!session || session.productId !== product.id || !session.isActive) {
            throw new Error(`La séance sélectionnée pour '${product.label}' est invalide ou inactive`);
          }

          const remaining = session.gauge - session.soldTickets;
          if (remaining < line.quantity) {
            throw new Error(`La séance '${session.label}' n'a plus assez de places (restant : ${remaining}, demandé : ${line.quantity})`);
          }

          // Increment sold tickets
          await tx.session.update({
            where: { id: session.id },
            data: { soldTickets: { increment: line.quantity } }
          });
        }

        const lineTotalTtc = product.priceTtc * line.quantity;
        totalTtc += lineTotalTtc;

        linesData.push({
          productId: product.id,
          quantity: line.quantity,
          unitPrice: product.priceTtc,
          totalTtc: lineTotalTtc,
          sessionId: product.sessions.length > 0 ? line.sessionId : null
        });
      }

      // Assuming standard 20% VAT rate to compute HT
      const totalHt = Number((totalTtc / 1.2).toFixed(2));
      totalTtc = Number(totalTtc.toFixed(2));

      // 3. Generate unique sale number (SALE-YYYYMMDD-RANDOM)
      const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const saleNumber = `SALE-${dateStr}-${randomSuffix}`;

      // 4. Create Sale and SaleLines
      const createdSale = await tx.sale.create({
        data: {
          saleNumber,
          totalTtc,
          totalHt,
          userId,
          tenantId,
          paymentModeId,
          saleLines: {
            create: linesData.map(l => ({
              productId: l.productId,
              quantity: l.quantity,
              unitPrice: l.unitPrice,
              totalTtc: l.totalTtc,
              sessionId: l.sessionId
            }))
          }
        },
        include: {
          paymentMode: { select: { code: true, label: true } },
          saleLines: {
            include: {
              product: { select: { code: true, label: true } },
              session: { select: { label: true, date: true } }
            }
          }
        }
      });

      return createdSale;
    });

    return res.status(201).json(sale);
  } catch (err: any) {
    if (err.message && (
      err.message.includes('One or more products') || 
      err.message.includes('payment mode') || 
      err.message.includes('séance') ||
      err.message.includes('places')
    )) {
      return res.status(400).json({ error: err.message });
    }
    next(err);
  }
});

export default router;
