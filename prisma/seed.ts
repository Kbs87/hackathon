import { PrismaClient } from '@prisma/client';
import { MOCK_USERS, MOCK_PRODUCTS, MOCK_TRUCKS, MOCK_LABOR_CREWS, INITIAL_DEMO_ORDER } from '../lib/mock-data';

const prisma = new PrismaClient();

async function main() {
  console.log('--- Seeding BuildLink Ethiopia Construction Ecosystem Database ---');

  // 1. Seed Users
  for (const key of Object.keys(MOCK_USERS)) {
    const user = MOCK_USERS[key];
    await prisma.user.upsert({
      where: { phone: user.phone },
      update: {},
      create: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        role: user.role,
        companyName: user.companyName,
        subCity: user.subCity,
        isVerified: user.isVerified,
        avatarUrl: user.avatarUrl,
        rating: user.rating
      }
    });
  }
  console.log('Seeded Users: Buyer, Supplier, Driver, Admin.');

  // 2. Seed Products
  for (const p of MOCK_PRODUCTS) {
    await prisma.product.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        name: p.name,
        amharicName: p.amharicName,
        category: p.category,
        gradeOrSpec: p.gradeOrSpec,
        unitOfMeasure: p.unitOfMeasure,
        pricePerUnit: p.pricePerUnit,
        delalaAvgPrice: p.delalaAvgPrice,
        minOrderQty: p.minOrderQty,
        inStockQty: p.inStockQty,
        originLocation: p.originLocation,
        supplierId: MOCK_USERS.SUPPLIER.id
      }
    });
  }
  console.log('Seeded Products: Cement, Sand, Steel Rebar, Blockets, Aggregates.');

  // 3. Seed Trucks
  for (const t of MOCK_TRUCKS) {
    await prisma.truck.upsert({
      where: { plateNumber: t.plateNumber },
      update: {},
      create: {
        id: t.id,
        plateNumber: t.plateNumber,
        model: t.model,
        capacityTons: t.capacityTons,
        capacityVolumeM3: t.capacityVolumeM3,
        baseTaraLocation: t.baseTaraLocation,
        currentLat: t.currentLat,
        currentLng: t.currentLng,
        status: t.status,
        ratePerKm: t.ratePerKm,
        baseLoadingFee: t.baseLoadingFee,
        driverId: MOCK_USERS.DRIVER.id
      }
    });
  }
  console.log('Seeded Trucks: Isuzu NPR, Isuzu FSR, Isuzu FVR, Sino Tipper.');

  // 4. Seed Labor Crews
  for (const c of MOCK_LABOR_CREWS) {
    await prisma.laborCrew.upsert({
      where: { id: c.id },
      update: {},
      create: {
        id: c.id,
        crewName: c.crewName,
        leaderName: c.leaderName,
        leaderPhone: c.leaderPhone,
        baseLocation: c.baseLocation,
        teamSize: c.teamSize,
        dailyRatePerPerson: c.dailyRatePerPerson,
        status: c.status,
        rating: c.rating
      }
    });
  }
  console.log('Seeded Labor Crews: Gotera, Megenagna, Kaliti Teams.');

  console.log('--- Database Seeding Complete ---');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
