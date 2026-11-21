import { PrismaClient } from '@prisma/client';
import { MATERIALS, SEED_LISTINGS, SEED_USERS, DEMO_PASSWORD } from '../lib/mock-data';
import { hashPassword } from '../lib/auth';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Seeding BuildLink Ethiopia ---');

  for (const m of MATERIALS) {
    await prisma.material.upsert({
      where: { key: m.key },
      update: {},
      create: { key: m.key, name: m.name, amharicName: m.amharicName, category: m.category, unit: m.unit, delalaAvgPrice: m.delalaAvgPrice },
    });
  }

  for (const u of SEED_USERS) {
    await prisma.user.upsert({
      where: { phone: u.phone },
      update: {},
      create: {
        id: u.id,
        name: u.name,
        phone: u.phone,
        passwordHash: await hashPassword(u.phone, DEMO_PASSWORD),
        role: u.role,
        companyName: u.companyName,
        verificationStatus: u.verificationStatus,
        rating: u.rating,
      },
    });

    const s = u.supplier;
    if (s) {
      await prisma.supplierProfile.upsert({
        where: { userId: u.id },
        update: {},
        create: {
          id: `sp-${u.id}`,
          userId: u.id,
          businessName: s.businessName,
          businessType: s.businessType,
          tin: s.tin,
          tradeLicenseNumber: s.tradeLicenseNumber,
          tradeLicenseExpiry: new Date(s.tradeLicenseExpiry),
          categories: s.categories.join(','),
          faydaFin: s.faydaFin,
          faydaName: s.faydaName,
          faydaVerified: s.faydaVerified,
          yardLocationId: s.yardLocationId,
          baseDeliveryFee: s.baseDeliveryFee,
          ratePerKm: s.ratePerKm,
          truckPlate: s.truck.plateNumber,
          truckModel: s.truck.model,
          truckCapacityTons: s.truck.capacityTons,
          bankName: s.bankName,
          bankAccountNumber: s.bankAccountNumber,
          bankAccountHolder: s.bankAccountHolder,
          consentAccepted: s.consentAccepted,
        },
      });
      await prisma.supplierVerification.create({
        data: {
          userId: u.id,
          riskFlags: s.riskFlags.join('\n'),
          decision: u.verificationStatus === 'VERIFIED' ? 'APPROVED' : 'PENDING',
        },
      });
    }

    const a = u.agent;
    if (a) {
      await prisma.agentProfile.upsert({
        where: { userId: u.id },
        update: {},
        create: {
          id: `ap-${u.id}`,
          userId: u.id,
          faydaFin: a.faydaFin,
          faydaName: a.faydaName,
          faydaVerified: a.faydaVerified,
          areaLocationId: a.areaLocationId,
          dailyRatePerWorker: a.dailyRatePerWorker,
          workers: { create: a.workers.map((w) => ({ id: w.id, name: w.name, phone: w.phone, skill: w.skill })) },
        },
      });
    }
  }

  for (const l of SEED_LISTINGS) {
    await prisma.listing.upsert({
      where: { id: l.id },
      update: {},
      create: { id: l.id, supplierId: `sp-${l.supplierId}`, materialKey: l.materialKey, pricePerUnit: l.pricePerUnit, inStockQty: l.inStockQty },
    });
  }

  console.log(`Seeded ${SEED_USERS.length} users, ${MATERIALS.length} materials, ${SEED_LISTINGS.length} listings.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
