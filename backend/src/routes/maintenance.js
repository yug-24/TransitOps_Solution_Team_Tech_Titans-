const express = require('express');
const MaintenanceLog = require('../models/MaintenanceLog');
const Vehicle = require('../models/Vehicle');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/rbac');

const router = express.Router();

router.use(auth);

router.get('/', async (req, res) => {
  try {
    const { status, vehicle } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (vehicle) filter.vehicle = vehicle;
    const logs = await MaintenanceLog.find(filter).populate('vehicle', 'name regNumber status').sort({ createdAt: -1 });
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch maintenance logs.' });
  }
});

// Create an active maintenance record -> sets vehicle to InShop
router.post('/', requireRole('FleetManager'), async (req, res) => {
  try {
    const { vehicle: vehicleId, description, cost } = req.body;
    if (!vehicleId || !description || cost == null) {
      return res.status(400).json({ error: 'vehicle, description and cost are required.' });
    }
    const vehicle = await Vehicle.findById(vehicleId);
    if (!vehicle) return res.status(400).json({ field: 'vehicle', error: 'Selected vehicle does not exist.' });
    if (vehicle.status === 'OnTrip') {
      return res.status(400).json({ field: 'vehicle', error: 'This vehicle is currently OnTrip and cannot be sent to maintenance until its trip is completed or cancelled.' });
    }
    if (vehicle.status === 'Retired') {
      return res.status(400).json({ field: 'vehicle', error: 'This vehicle is Retired and cannot be sent to maintenance.' });
    }

    const log = await MaintenanceLog.create({ vehicle: vehicleId, description, cost, status: 'Active' });
    await Vehicle.findByIdAndUpdate(vehicleId, { status: 'InShop' });

    const populated = await log.populate('vehicle', 'name regNumber status');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create maintenance log.' });
  }
});

// Close a maintenance record -> restores vehicle to Available (unless Retired)
router.post('/:id/close', requireRole('FleetManager'), async (req, res) => {
  try {
    const log = await MaintenanceLog.findById(req.params.id).populate('vehicle');
    if (!log) return res.status(404).json({ error: 'Maintenance log not found.' });
    if (log.status !== 'Active') {
      return res.status(400).json({ error: 'Only Active maintenance logs can be closed.' });
    }

    log.status = 'Closed';
    log.closedAt = new Date();
    await log.save();

    if (log.vehicle.status !== 'Retired') {
      await Vehicle.findByIdAndUpdate(log.vehicle._id, { status: 'Available' });
    }

    const updated = await MaintenanceLog.findById(log._id).populate('vehicle', 'name regNumber status');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to close maintenance log.' });
  }
});

module.exports = router;
