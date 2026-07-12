const express = require('express');
const Vehicle = require('../models/Vehicle');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/rbac');

const router = express.Router();

router.use(auth);

// List vehicles, optionally filtered by status/type. ?availableOnly=true hides Retired/InShop.
router.get('/', async (req, res) => {
  try {
    const { status, type, availableOnly } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (type) filter.type = type;
    if (availableOnly === 'true') {
      filter.status = { $nin: ['Retired', 'InShop', 'OnTrip'] };
    }
    const vehicles = await Vehicle.find(filter).sort({ createdAt: -1 });
    res.json(vehicles);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch vehicles.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found.' });
    res.json(vehicle);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch vehicle.' });
  }
});

router.post('/', requireRole('FleetManager'), async (req, res) => {
  try {
    const { regNumber, name, type, maxLoadKg, odometer, acquisitionCost, revenue, status } = req.body;
    if (!regNumber || !name || !type || maxLoadKg == null) {
      return res.status(400).json({ error: 'regNumber, name, type and maxLoadKg are required.' });
    }
    const existing = await Vehicle.findOne({ regNumber: regNumber.toUpperCase() });
    if (existing) {
      return res.status(400).json({ field: 'regNumber', error: 'A vehicle with this registration number already exists.' });
    }
    const vehicle = await Vehicle.create({
      regNumber, name, type, maxLoadKg, odometer, acquisitionCost, revenue, status,
    });
    res.status(201).json(vehicle);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ field: 'regNumber', error: 'A vehicle with this registration number already exists.' });
    }
    res.status(500).json({ error: 'Failed to create vehicle.' });
  }
});

router.put('/:id', requireRole('FleetManager'), async (req, res) => {
  try {
    const vehicle = await Vehicle.findById(req.params.id);
    if (!vehicle) return res.status(404).json({ error: 'Vehicle not found.' });

    const { regNumber, name, type, maxLoadKg, odometer, acquisitionCost, revenue, status } = req.body;

    if (regNumber && regNumber.toUpperCase() !== vehicle.regNumber) {
      const dup = await Vehicle.findOne({ regNumber: regNumber.toUpperCase() });
      if (dup) return res.status(400).json({ field: 'regNumber', error: 'A vehicle with this registration number already exists.' });
      vehicle.regNumber = regNumber;
    }
    if (name !== undefined) vehicle.name = name;
    if (type !== undefined) vehicle.type = type;
    if (maxLoadKg !== undefined) vehicle.maxLoadKg = maxLoadKg;
    if (odometer !== undefined) vehicle.odometer = odometer;
    if (acquisitionCost !== undefined) vehicle.acquisitionCost = acquisitionCost;
    if (revenue !== undefined) vehicle.revenue = revenue;
    if (status !== undefined) vehicle.status = status;

    await vehicle.save();
    res.json(vehicle);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update vehicle.' });
  }
});

module.exports = router;
