import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('password123', 10);

  const company = await prisma.company.upsert({
    where: { id: 'comp-aranya' },
    update: {
      name: 'Hotel Serenity Villa',
      legalName: 'Hotel Serenity Villa Pvt. Ltd.',
    },
    create: {
      id: 'comp-aranya',
      name: 'Hotel Serenity Villa',
      legalName: 'Hotel Serenity Villa Pvt. Ltd.',
      gstin: '29AABCA1234D1Z5',
      pan: 'AABCA1234D',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
    },
  });

  const blr = await prisma.branch.upsert({
    where: { companyId_code: { companyId: company.id, code: 'BLR' } },
    update: { name: 'Hotel Serenity Villa (Indiranagar)' },
    create: {
      id: 'branch-blr',
      companyId: company.id,
      code: 'BLR',
      name: 'Hotel Serenity Villa (Indiranagar)',
      address: '14 MG Road, Indiranagar, Bengaluru 560038',
      stateCode: '29',
      phone: '+91 80 4123 8900',
      isDefault: true,
    },
  });

  const crg = await prisma.branch.upsert({
    where: { companyId_code: { companyId: company.id, code: 'CRG' } },
    update: { name: 'Hotel Serenity Villa (Coorg)' },
    create: {
      id: 'branch-crg',
      companyId: company.id,
      code: 'CRG',
      name: 'Hotel Serenity Villa (Coorg)',
      address: 'Madikeri Estate Road, Kodagu 571201',
      stateCode: '29',
      phone: '+91 8272 220 400',
      isDefault: false,
    },
  });

  await prisma.financialYear.upsert({
    where: { id: 'fy-2627' },
    update: {},
    create: {
      id: 'fy-2627',
      companyId: company.id,
      name: 'FY 2026-27',
      startDate: new Date('2026-04-01T00:00:00+05:30'),
      endDate: new Date('2027-03-31T23:59:59+05:30'),
      isActive: true,
    },
  });

  for (const branch of [blr, crg]) {
    for (const [docType, prefix] of [
      ['INVOICE', `INV-${branch.code}-2627-`],
      ['RESERVATION', `RES-${branch.code}-`],
      ['PO', `PO-${branch.code}-`],
      ['JV', `JV-${branch.code}-`],
    ]) {
      await prisma.documentSeries.upsert({
        where: { branchId_docType: { branchId: branch.id, docType } },
        update: {},
        create: { branchId: branch.id, docType, prefix, nextSeq: 1001 },
      });
    }
  }

  const modules = ['hospitality', 'accounting', 'inventory', 'purchasing', 'hr', 'crm', 'reports'];
  for (const moduleKey of modules) {
    await prisma.moduleToggle.upsert({
      where: { companyId_moduleKey: { companyId: company.id, moduleKey } },
      update: {},
      create: { companyId: company.id, moduleKey, enabled: true },
    });
  }

  const users: { name: string; email: string; role: Role }[] = [
    { name: 'Vikramaditya Rao', email: 'owner@aranya.in', role: 'OWNER' },
    { name: 'Ananya Sharma', email: 'manager@aranya.in', role: 'MANAGER' },
    { name: 'Rohan Nair', email: 'frontdesk@aranya.in', role: 'FRONT_DESK' },
    { name: 'Karan Verma', email: 'waiter@aranya.in', role: 'WAITER' },
    { name: 'Chef Devendra', email: 'kitchen@aranya.in', role: 'KITCHEN' },
    { name: 'Lakshmi Devi', email: 'housekeeping@aranya.in', role: 'HOUSEKEEPING' },
    { name: 'Meera Iyer', email: 'accountant@aranya.in', role: 'ACCOUNTANT' },
  ];

  for (const u of users) {
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, passwordHash, active: true },
      create: { companyId: company.id, name: u.name, email: u.email, passwordHash, active: true },
    });
    for (const branch of [blr, crg]) {
      await prisma.userRole.upsert({
        where: { userId_branchId: { userId: user.id, branchId: branch.id } },
        update: { role: u.role },
        create: { userId: user.id, branchId: branch.id, role: u.role },
      });
    }
  }

  const taxCount = await prisma.taxRule.count({ where: { companyId: company.id } });
  if (taxCount === 0) {
    await prisma.taxRule.createMany({
      data: [
        { companyId: company.id, name: 'GST 5% Restaurant', rateBps: 500, hsnSac: '996331' },
        { companyId: company.id, name: 'GST 12% Room (<= ₹7,500)', rateBps: 1200, hsnSac: '996311' },
        { companyId: company.id, name: 'GST 18% Room (> ₹7,500)', rateBps: 1800, hsnSac: '996311' },
      ],
    });
  }

  for (const [code, name] of [
    ['kg', 'Kilogram'],
    ['L', 'Litre'],
    ['pcs', 'Pieces'],
    ['night', 'Room Night'],
  ]) {
    await prisma.unit.upsert({
      where: { companyId_code: { companyId: company.id, code } },
      update: {},
      create: { companyId: company.id, code, name },
    });
  }

  console.log('ERP Core seed completed: 1 company, 2 branches, 7 users, 7 modules, GST rules.');

  // Hospitality: 4 Room Types & 20 Rooms for BLR branch
  const rtDefs = [
    { name: 'Standard', baseRate: 350000, weekendRate: 420000, capacity: 2 },
    { name: 'Deluxe', baseRate: 520000, weekendRate: 620000, capacity: 3 },
    { name: 'Heritage Suite', baseRate: 850000, weekendRate: 980000, capacity: 4 },
    { name: 'Royal Villa', baseRate: 1450000, weekendRate: 1650000, capacity: 4 },
  ];
  const rtIds: string[] = [];
  for (const rt of rtDefs) {
    const created = await prisma.roomType.upsert({
      where: { companyId_name: { companyId: company.id, name: rt.name } },
      update: rt,
      create: { companyId: company.id, ...rt },
    });
    rtIds.push(created.id);
  }

  for (let floor = 1; floor <= 4; floor++) {
    for (let idx = 1; idx <= 5; idx++) {
      const number = `${floor}0${idx}`;
      await prisma.room.upsert({
        where: { branchId_number: { branchId: blr.id, number } },
        update: {},
        create: {
          branchId: blr.id,
          number,
          floor,
          roomTypeId: rtIds[floor - 1],
          status: idx === 1 ? 'OCCUPIED' : idx === 4 ? 'DIRTY' : 'AVAILABLE',
        },
      });
    }
  }

  // Sample Guest & Reservation
  const guestCount = await prisma.party.count({ where: { companyId: company.id, type: 'CUSTOMER' } });
  if (guestCount === 0) {
    const guest = await prisma.party.create({
      data: {
        companyId: company.id,
        type: 'CUSTOMER',
        name: 'Aarav Kulkarni',
        phone: '+91 98450 11223',
        email: 'aarav.k@example.in',
      },
    });
    const room102 = await prisma.room.findUnique({ where: { branchId_number: { branchId: blr.id, number: '102' } } });
    if (room102) {
      await prisma.reservation.upsert({
        where: { bookingCode: 'RES-BLR-1000' },
        update: {},
        create: {
          branchId: blr.id,
          bookingCode: 'RES-BLR-1000',
          partyId: guest.id,
          roomId: room102.id,
          checkIn: new Date(),
          checkOut: new Date(Date.now() + 2 * 86400000),
          status: 'CONFIRMED',
          folio: { create: {} },
        },
      });
    }
  }
  console.log('Hospitality seed completed: 20 rooms, sample guest & reservation.');

  // Kitchen Store Warehouse
  await prisma.warehouse.upsert({
    where: { branchId_code: { branchId: blr.id, code: 'KITCHEN' } },
    update: {},
    create: { branchId: blr.id, code: 'KITCHEN', name: 'Main Kitchen Store', isKitchen: true },
  });

  // 8 Dining Tables
  for (let i = 1; i <= 8; i++) {
    const name = `T-${i}`;
    await prisma.diningTable.upsert({
      where: { branchId_name: { branchId: blr.id, name } },
      update: {},
      create: { branchId: blr.id, name, capacity: i <= 4 ? 2 : i <= 6 ? 4 : 6, area: i <= 5 ? 'Main Hall' : 'Courtyard' },
    });
  }

  // 4 Categories & 40 Menu Items
  const menuCats: Record<string, { name: string; price: number; isVeg: boolean }[]> = {
    Starters: [
      { name: 'Paneer Tikka', price: 32000, isVeg: true },
      { name: 'Hara Bhara Kebab', price: 28000, isVeg: true },
      { name: 'Crispy Corn Pepper', price: 26000, isVeg: true },
      { name: 'Tandoori Chicken (Half)', price: 42000, isVeg: false },
      { name: 'Chicken 65', price: 36000, isVeg: false },
      { name: 'Mutton Seekh Kebab', price: 48000, isVeg: false },
      { name: 'Amritsari Fish Fry', price: 44000, isVeg: false },
      { name: 'Dahi Ke Sholey', price: 29000, isVeg: true },
      { name: 'Gobi Manchurian', price: 25000, isVeg: true },
      { name: 'Prawn Koliwada', price: 52000, isVeg: false },
    ],
    Mains: [
      { name: 'Dal Makhani', price: 34000, isVeg: true },
      { name: 'Paneer Butter Masala', price: 38000, isVeg: true },
      { name: 'Kadai Vegetable', price: 32000, isVeg: true },
      { name: 'Palak Paneer', price: 36000, isVeg: true },
      { name: 'Butter Chicken', price: 46000, isVeg: false },
      { name: 'Mutton Rogan Josh', price: 54000, isVeg: false },
      { name: 'Malabar Fish Curry', price: 49000, isVeg: false },
      { name: 'Chana Masala', price: 29000, isVeg: true },
      { name: 'Veg Dum Biryani', price: 36000, isVeg: true },
      { name: 'Hyderabadi Chicken Biryani', price: 44000, isVeg: false },
    ],
    BreadsAndRice: [
      { name: 'Butter Naan', price: 7500, isVeg: true },
      { name: 'Garlic Naan', price: 9500, isVeg: true },
      { name: 'Tandoori Roti', price: 4500, isVeg: true },
      { name: 'Laccha Paratha', price: 8500, isVeg: true },
      { name: 'Missi Roti', price: 7500, isVeg: true },
      { name: 'Steamed Basmati Rice', price: 18000, isVeg: true },
      { name: 'Jeera Rice', price: 22000, isVeg: true },
      { name: 'Curd Rice', price: 21000, isVeg: true },
      { name: 'Appam (2 pcs)', price: 14000, isVeg: true },
      { name: 'Neer Dosa (3 pcs)', price: 15000, isVeg: true },
    ],
    BeveragesAndDesserts: [
      { name: 'Masala Chai', price: 8000, isVeg: true },
      { name: 'Filter Coffee', price: 11000, isVeg: true },
      { name: 'Fresh Lime Soda', price: 12000, isVeg: true },
      { name: 'Mango Lassi', price: 16000, isVeg: true },
      { name: 'Tender Coconut Water', price: 13000, isVeg: true },
      { name: 'Cold Coffee', price: 19000, isVeg: true },
      { name: 'Gulab Jamun (2 pcs)', price: 16000, isVeg: true },
      { name: 'Rasmalai', price: 19000, isVeg: true },
      { name: 'Gajar Ka Halwa', price: 21000, isVeg: true },
      { name: 'Kulfi Falooda', price: 22000, isVeg: true },
    ],
  };

  for (const [catName, items] of Object.entries(menuCats)) {
    const cat = await prisma.menuCategory.upsert({
      where: { companyId_name: { companyId: company.id, name: catName } },
      update: {},
      create: { companyId: company.id, name: catName },
    });
    const count = await prisma.menuItem.count({ where: { categoryId: cat.id } });
    if (count === 0) {
      await prisma.menuItem.createMany({ data: items.map((i) => ({ ...i, categoryId: cat.id })) });
    }
  }
  console.log('POS seed completed: 8 tables, 40 menu items, Kitchen Store.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
