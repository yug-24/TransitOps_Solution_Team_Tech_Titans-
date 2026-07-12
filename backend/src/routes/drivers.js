const express = require('express');
const Driver = require('../models/Driver');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/rbac');

const router = express.Router();

router.use(auth);

// ?eligibleOnly=true returns only drivers that are Available and not license-expired.
router.get('/', async (req, res) => {
  try {
    const { status, eligibleOnly } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (eligibleOnly === 'true') {
      filter.status = 'Available';
      filter.licenseExpiry = { $gte: new Date() };
    }
    const drivers = await Driver.find(filter).sort({ createdAt: -1 });
    res.json(drivers);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch drivers.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const driver = await Driver.findById(req.params.id);
    if (!driver) return res.status(404).json({ error: 'Driver not found.' });
    res.json(driver);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch driver.' });
  }
});

router.post('/', requireRole('FleetManager', 'SafetyOfficer'), async (req, res) => {
  try {
    const { name, licenseNumber, licenseCategory, licenseExpiry, contactNumber, safetyScore, status } = req.body;
    if (!name || !licenseNumber || !licenseCategory || !licenseExpiry || !contactNumber) {
      return res.status(400).json({ error: 'name, licenseNumber, licenseCategory, licenseExpiry and contactNumber are required.' });
    }
    const existing = await Driver.findOne({ licenseNumber: licenseNumber.toUpperCase() });
    if (existing) {
      return res.status(400).json({ field: 'licenseNumber', error: 'A driver with this license number already exists.' });
    }
    const driver = await Driver.create({
      name, licenseNumber, licenseCategory, licenseExpiry, contactNumber, safetyScore, status,
    });
    res.status(201).json(driver);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(400).json({ field: 'licenseNumber', error: 'A driver with this license number already exists.' });
    }
    res.status(500).json({ error: 'Failed to create driver.' });
  }
});

router.put('/:id', requireRole('FleetManager', 'SafetyOfficer'), async (req, res) => {
  try {
    const driver = await Driver.findById(req.params.id);
    if (!driver) return res.status(404).json({ error: 'Driver not found.' });

    const { name, licenseNumber, licenseCategory, licenseExpiry, contactNumber, safetyScore, status } = req.body;

    if (licenseNumber && licenseNumber.toUpperCase() !== driver.licenseNumber) {
      const dup = await Driver.findOne({ licenseNumber: licenseNumber.toUpperCase() });
      if (dup) return res.status(400).json({ field: 'licenseNumber', error: 'A driver with this license number already exists.' });
      driver.licenseNumber = licenseNumber;
    }
    if (name !== undefined) driver.name = name;
    if (licenseCategory !== undefined) driver.licenseCategory = licenseCategory;
    if (licenseExpiry !== undefined) driver.licenseExpiry = licenseExpiry;
    if (contactNumber !== undefined) driver.contactNumber = contactNumber;
    if (safetyScore !== undefined) driver.safetyScore = safetyScore;
    if (status !== undefined) driver.status = status;

    await driver.save();
    res.json(driver);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update driver.' });
  }
});

module.exports = router;
