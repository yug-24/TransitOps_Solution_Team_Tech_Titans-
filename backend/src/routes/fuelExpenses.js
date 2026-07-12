const express = require('express');
const FuelLog = require('../models/FuelLog');
const Expense = require('../models/Expense');
const Vehicle = require('../models/Vehicle');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.get('/fuel', async (req, res) => {
  try {
    const { vehicle } = req.query;
    const filter = {};
    if (vehicle) filter.vehicle = vehicle;
    const logs = await FuelLog.find(filter).populate('vehicle', 'name regNumber').populate('trip', 'source destination').sort({ date: -1 });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch fuel logs.' });
  }
});

router.post('/fuel', async (req, res) => {
  try {
    const { vehicle: vehicleId, trip, liters, cost, date } = req.body;
    if (!vehicleId || liters == null || cost == null) {
      return res.status(400).json({ error: 'vehicle, liters and cost are required.' });
    }
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return res.status(400).json({ field: 'vehicle', error: 'Selected vehicle does not exist.' });

    const log = await FuelLog.create({ vehicle: vehicleId, trip: trip || null, liters, cost, date: date || Date.now() });
    const populated = await log.populate('vehicle', 'name regNumber');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to log fuel.' });
  }
});

router.get('/expenses', async (req, res) => {
  try {
    const { vehicle } = req.query;
    const filter = {};
    if (vehicle) filter.vehicle = vehicle;
    const expenses = await Expense.find(filter).populate('vehicle', 'name regNumber').sort({ date: -1 });
    res.json(expenses);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch expenses.' });
  }
});

router.post('/expenses', async (req, res) => {
  try {
    const { vehicle: vehicleId, type, amount, date, description } = req.body;
    if (!vehicleId || !type || amount == null) {
      return res.status(400).json({ error: 'vehicle, type and amount are required.' });
    }
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return res.status(400).json({ field: 'vehicle', error: 'Selected vehicle does not exist.' });

    const expense = await Expense.create({ vehicle: vehicleId, type, amount, date: date || Date.now(), description });
    const populated = await expense.populate('vehicle', 'name regNumber');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to log expense.' });
  }
});

// Total operational cost (fuel + maintenance) per vehicle
router.get('/operational-cost', async (req, res) => {
  try {
    const MaintenanceLog = require('../models/MaintenanceLog');
    const vehicles = await Vehicle.find();
    const results = await Promise.all(
      vehicles.map(async (v) => {
        const [fuelAgg] = await FuelLog.aggregate([
          { $match: { vehicle: v._id } },
          { $group: { _id: null, total: { $sum: '$cost' } } },
        ]);
        const [maintAgg] = await MaintenanceLog.aggregate([
          { $match: { vehicle: v._id } },
          { $group: { _id: null, total: { $sum: '$cost' } } },
        ]);
        const fuelCost = fuelAgg ? fuelAgg.total : 0;
        const maintenanceCost = maintAgg ? maintAgg.total : 0;
        return {
          vehicleId: v._id,
          name: v.name,
          regNumber: v.regNumber,
          fuelCost,
          maintenanceCost,
          totalOperationalCost: fuelCost + maintenanceCost,
        };
      })
    );
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute operational costs.' });
  }
});

module.exports = router;
