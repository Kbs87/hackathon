const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  console.log('Seeding SQLite database...');
  
  // Seed Users
  await prisma.user.upsert({
    where: { phone: '+251 911 482 910' },
    update: {},
    create: {
      id: 'user-buyer-1',
      name: 'Abebe Kebede',
      phone: '+251 911 482 910',
      email: 'abebe.k@abyssiniacontractors.et',
      role: 'BUYER',
      companyName: 'Abyssinia Contractors PLC (Site 4)',
      subCity: 'Bole',
      isVerified: true,
      rating: 4.9
    }
  });

  await prisma.user.upsert({
    where: { phone: '+251 912 839 201' },
    update: {},
    create: {
      id: 'user-supplier-1',
      name: 'Mulugeta Tadesse',
      phone: '+251 912 839 201',
      email: 'mulugeta@dangotedepot-gotera.et',
      role: 'SUPPLIER',
      companyName: 'National & Dangote Cement Central Depot',
      subCity: 'Gotera',
      isVerified: true,
      rating: 4.95
    }
  });

  await prisma.user.upsert({
    where: { phone: '+251 913 902 814' },
    update: {},
    create: {
      id: 'user-driver-1',
      name: 'Getachew Bekele',
      phone: '+251 913 902 814',
      email: 'getachew.b@isuzulogistics.et',
      role: 'DRIVER',
      companyName: 'Gotera Isuzu Owner-Operator Fleet',
      subCity: 'Gotera',
      isVerified: true,
      rating: 4.88
    }
  });

  await prisma.user.upsert({
    where: { phone: '+251 911 000 777' },
    update: {},
    create: {
      id: 'user-admin-1',
      name: 'Bethelhem Hailu',
      phone: '+251 911 000 777',
      email: 'bethelhem@buildlink.et',
      role: 'ADMIN',
      companyName: 'BuildLink Ethiopia Operations HQ',
      subCity: 'Bole',
      isVerified: true,
      rating: 5.0
    }
  });

  console.log('Users successfully seeded.');
  
  // Seed Products
  const products = [
    {
      id: 'prod-cement-dangote',
      name: 'Dangote 42.5R Portland High-Grade Cement',
      amharicName: 'ዳንጎቴ 42.5R ሲሚንቶ',
      category: 'CEMENT',
      gradeOrSpec: 'Grade 42.5R High Rapid Hardening',
      unitOfMeasure: 'Quintal (50kg Bag)',
      pricePerUnit: 1180,
      delalaAvgPrice: 1350,
      minOrderQty: 50,
      inStockQty: 2400,
      originLocation: 'Dangote Factory Depot, Gotera',
      supplierId: 'user-supplier-1'
    },
    {
      id: 'prod-sand-mojo',
      name: 'Mojo Coarse River Sand (Screened 02)',
      amharicName: 'የሞጆ ወንዝ አሸዋ (የተጣራ)',
      category: 'SAND',
      gradeOrSpec: 'Coarse River Quartz (Silt < 3%)',
      unitOfMeasure: 'm³ (Cubic Meter)',
      pricePerUnit: 1850,
      delalaAvgPrice: 2300,
      minOrderQty: 7,
      inStockQty: 450,
      originLocation: 'Mojo Sand Depot, Kaliti Customs',
      supplierId: 'user-supplier-1'
    },
    {
      id: 'prod-steel-16mm',
      name: 'Steely RMI 16mm High-Tensile Deformed Rebar',
      amharicName: 'ስቲሊ 16ሚሜ ባለጥርስ ብረት (Grade 60)',
      category: 'STEEL_REBAR',
      gradeOrSpec: 'Grade 60 (ASTM A615) 12m length',
      unitOfMeasure: 'kg (Kilogram)',
      pricePerUnit: 148,
      delalaAvgPrice: 175,
      minOrderQty: 500,
      inStockQty: 45000,
      originLocation: 'Steely RMI Depot, Gotera',
      supplierId: 'user-supplier-1'
    }
  ];

  for (const p of products) {
    await prisma.product.upsert({
      where: { id: p.id },
      update: {},
      create: p
    });
  }
  console.log('Products seeded.');

  // Seed Trucks
  await prisma.truck.upsert({
    where: { plateNumber: '3-AA-84920' },
    update: {},
    create: {
      id: 'truck-isuzu-fsr-1',
      plateNumber: '3-AA-84920',
      model: 'Isuzu FSR Tipper (7.0 Tons / 7m³)',
      capacityTons: 7.0,
      capacityVolumeM3: 7.0,
      baseTaraLocation: 'Gotera Tara',
      currentLat: 8.9892,
      currentLng: 38.7521,
      status: 'IDLE',
      ratePerKm: 140,
      baseLoadingFee: 1800,
      driverId: 'user-driver-1'
    }
  });
  console.log('Trucks seeded.');

  console.log('Database Seeding Completed Successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
