require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const Trip = require('../models/Trip');
const MaintenanceLog = require('../models/MaintenanceLog');
const FuelLog = require('../models/FuelLog');
const Expense = require('../models/Expense');

async function seed(customUri = null, disconnectAtEnd = true) {
  const uri = customUri || process.env.MONGO_URI;
  const shouldConnect = customUri || mongoose.connection.readyState === 0;

  if (shouldConnect) {
    await mongoose.connect(uri);
    console.log('Connected. Clearing existing data...');
  } else {
    console.log('Using existing mongoose connection. Clearing existing data...');
  }

  await Promise.all([
    User.deleteMany({}),
    Vehicle.deleteMany({}),
    Driver.deleteMany({}),
    Trip.deleteMany({}),
    MaintenanceLog.deleteMany({}),
    FuelLog.deleteMany({}),
    Expense.deleteMany({}),
  ]);

  const passwordHash = await bcrypt.hash('password123', 10);

  const users = await User.insertMany([
    { name: 'Fleet Manager One', email: 'fm1@transitops.in', passwordHash, role: 'FleetManager' },
    { name: 'Fleet Manager Two', email: 'fm2@transitops.in', passwordHash, role: 'FleetManager' },
    { name: 'Alex (Driver)', email: 'driver1@transitops.in', passwordHash, role: 'Driver' },
    { name: 'Priya (Driver)', email: 'driver2@transitops.in', passwordHash, role: 'Driver' },
    { name: 'Safety Officer One', email: 'so1@transitops.in', passwordHash, role: 'SafetyOfficer' },
    { name: 'Safety Officer Two', email: 'so2@transitops.in', passwordHash, role: 'SafetyOfficer' },
    { name: 'Financial Analyst One', email: 'fa1@transitops.in', passwordHash, role: 'FinancialAnalyst' },
    { name: 'Financial Analyst Two', email: 'fa2@transitops.in', passwordHash, role: 'FinancialAnalyst' },
  ]);
  console.log(`Seeded ${users.length} users (all passwords: password123)`);

  const vehicles = await Vehicle.insertMany([
    { regNumber: 'GJ01AB452', name: 'VAN-05', type: 'Van', maxLoadKg: 500, odometer: 74000, acquisitionCost: 620000, revenue: 180000, status: 'Available' },
    { regNumber: 'GJ01AB998', name: 'TRUCK-11', type: 'Truck', maxLoadKg: 5000, odometer: 182000, acquisitionCost: 2450000, revenue: 950000, status: 'Available' },
    { regNumber: 'GJ01AB120', name: 'MINI-03', type: 'Mini', maxLoadKg: 1000, odometer: 66000, acquisitionCost: 410000, revenue: 210000, status: 'InShop' },
    { regNumber: 'GJ01AB008', name: 'VAN-09', type: 'Van', maxLoadKg: 750, odometer: 241900, acquisitionCost: 590000, revenue: 0, status: 'Retired' },
    { regNumber: 'GJ01AB204', name: 'TRUCK-04', type: 'Truck', maxLoadKg: 4000, odometer: 98000, acquisitionCost: 2100000, revenue: 640000, status: 'Available' },
  ]);
  console.log(`Seeded ${vehicles.length} vehicles`);

  const today = new Date();
  const pastDate = new Date(today.getFullYear() - 1, 2, 1); // last year March - already expired
  const futureDate1 = new Date(today.getFullYear() + 2, 11, 1);
  const futureDate2 = new Date(today.getFullYear() + 1, 0, 1);

  const drivers = await Driver.insertMany([
    { name: 'Alex', licenseNumber: 'DL-88213', licenseCategory: 'LMV', licenseExpiry: futureDate1, contactNumber: '9876500001', safetyScore: 96, status: 'Available' },
    { name: 'John', licenseNumber: 'DL-44120', licenseCategory: 'HMV', licenseExpiry: pastDate, contactNumber: '9822000002', safetyScore: 81, status: 'Available' }, // expired license, on purpose
    { name: 'Priya', licenseNumber: 'DL-77031', licenseCategory: 'LMV', licenseExpiry: futureDate2, contactNumber: '9911000003', safetyScore: 99, status: 'Available' },
    { name: 'Suresh', licenseNumber: 'DL-90045', licenseCategory: 'HMV', licenseExpiry: futureDate1, contactNumber: '9744000004', safetyScore: 88, status: 'OffDuty' },
    { name: 'Meera', licenseNumber: 'DL-65210', licenseCategory: 'LMV', licenseExpiry: futureDate2, contactNumber: '9900000005', safetyScore: 72, status: 'Suspended' },
  ]);
  console.log(`Seeded ${drivers.length} drivers (John's license is expired, Meera is suspended - for demoing rule enforcement)`);

  if (shouldConnect && disconnectAtEnd) {
    await mongoose.disconnect();
    console.log('Seeding complete (disconnected).');
  } else {
    console.log('Seeding complete.');
  }
}

if (require.main === module) {
  seed().catch((err) => {
    console.error('Seeding failed:', err);
    process.exit(1);
  });
}

module.exports = seed;

