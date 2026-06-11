import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Clean existing data
  await prisma.saleLine.deleteMany({});
  await prisma.sale.deleteMany({});
  await prisma.product.deleteMany({});
  await prisma.productFamily.deleteMany({});
  await prisma.paymentMode.deleteMany({});
  await prisma.session.deleteMany({});
  await prisma.room.deleteMany({});
  await prisma.user.deleteMany({});

  // 2. Create Admin User
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.create({
    data: {
      email: 'admin@gtsvision.com',
      passwordHash: adminPasswordHash,
      name: 'Administrateur GTS',
      role: 'ADMIN',
      tenantId: 'default-tenant'
    }
  });
  console.log(`👤 Created user: ${admin.email} (Password: admin123)`);

  // 3. Create Product Families
  const alimFamily = await prisma.productFamily.create({
    data: {
      code: 'ALIM',
      label: 'Alimentation & Boissons',
      tenantId: 'default-tenant'
    }
  });

  const billetFamily = await prisma.productFamily.create({
    data: {
      code: 'BILLET',
      label: "Billets d'entrée",
      tenantId: 'default-tenant'
    }
  });

  const boutiqFamily = await prisma.productFamily.create({
    data: {
      code: 'BOUTIQ',
      label: 'Articles Boutique',
      tenantId: 'default-tenant'
    }
  });
  console.log('📦 Created 3 product families');

  // 4. Create Rooms
  const roomA = await prisma.room.create({
    data: {
      code: 'SALLE-A',
      label: 'Salle Molière',
      tenantId: 'default-tenant'
    }
  });

  const roomB = await prisma.room.create({
    data: {
      code: 'SALLE-B',
      label: 'Salle Jean Vilar',
      tenantId: 'default-tenant'
    }
  });
  console.log('🏛️ Created 2 rooms');

  // 5. Create Products
  // Alimentation
  await prisma.product.createMany({
    data: [
      {
        code: 'CAFE',
        label: 'Café Expresso',
        priceTtc: 1.80,
        familyId: alimFamily.id,
        tenantId: 'default-tenant'
      },
      {
        code: 'EAU',
        label: 'Eau minérale 50cl',
        priceTtc: 2.50,
        familyId: alimFamily.id,
        tenantId: 'default-tenant'
      },
      {
        code: 'SANDWICH',
        label: 'Sandwich Club Jambon',
        priceTtc: 5.50,
        familyId: alimFamily.id,
        tenantId: 'default-tenant'
      }
    ]
  });

  // Billetterie (individually so we can get IDs for sessions)
  const billetAdulte = await prisma.product.create({
    data: {
      code: 'ADULTE',
      label: 'Billet Adulte 1 Jour',
      priceTtc: 25.00,
      familyId: billetFamily.id,
      tenantId: 'default-tenant'
    }
  });

  const billetEnfant = await prisma.product.create({
    data: {
      code: 'ENFANT',
      label: 'Billet Enfant 1 Jour',
      priceTtc: 15.00,
      familyId: billetFamily.id,
      tenantId: 'default-tenant'
    }
  });

  await prisma.product.create({
    data: {
      code: 'SENIOR',
      label: 'Billet Senior 1 Jour',
      priceTtc: 20.00,
      familyId: billetFamily.id,
      tenantId: 'default-tenant'
    }
  });

  // Boutique
  await prisma.product.createMany({
    data: [
      {
        code: 'MUG',
        label: 'Mug Souvenir GTS.VISION',
        priceTtc: 12.00,
        familyId: boutiqFamily.id,
        tenantId: 'default-tenant'
      },
      {
        code: 'POSTAL',
        label: 'Carte postale collector',
        priceTtc: 1.50,
        familyId: boutiqFamily.id,
        tenantId: 'default-tenant'
      },
      {
        code: 'CASQUETTE',
        label: 'Casquette Vivaticket',
        priceTtc: 18.00,
        familyId: boutiqFamily.id,
        tenantId: 'default-tenant'
      }
    ]
  });
  console.log('🏷️ Created products for each family');

  // 6. Create Sessions
  const dateToday14h = new Date();
  dateToday14h.setHours(14, 0, 0, 0);

  const dateToday16h = new Date();
  dateToday16h.setHours(16, 30, 0, 0);

  await prisma.session.create({
    data: {
      label: 'Séance Théâtre 14:00',
      date: dateToday14h,
      gauge: 10,
      productId: billetAdulte.id,
      roomId: roomA.id,
      tenantId: 'default-tenant'
    }
  });

  await prisma.session.create({
    data: {
      label: 'Séance Théâtre 16:30 (Jauge Limitée)',
      date: dateToday16h,
      gauge: 2, // 2 seats only to test limit!
      productId: billetAdulte.id,
      roomId: roomB.id,
      tenantId: 'default-tenant'
    }
  });

  await prisma.session.create({
    data: {
      label: 'Séance Marionnettes 14:00',
      date: dateToday14h,
      gauge: 20,
      productId: billetEnfant.id,
      roomId: roomA.id,
      tenantId: 'default-tenant'
    }
  });
  console.log('🎭 Created 3 sessions for ticketing products');

  // 7. Create Payment Modes
  await prisma.paymentMode.createMany({
    data: [
      { code: 'CB', label: 'Carte Bancaire', tenantId: 'default-tenant' },
      { code: 'ESP', label: 'Espèces', tenantId: 'default-tenant' },
      { code: 'CHQ', label: 'Chèque', tenantId: 'default-tenant' }
    ]
  });
  console.log('💳 Created 3 default payment modes');

  console.log('✅ Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Error seeding database:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
