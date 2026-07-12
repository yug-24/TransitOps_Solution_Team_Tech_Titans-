const express = require('express');
const Trip = require('../models/Trip');
const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const auth = require('../middleware/auth');
const requireRole = require('../middleware/rbac');
const { validateForCreate, validateForDispatch } = require('../services/tripRules');

const router = express.Router();

router.use(auth);

router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status) filter.status = status;
    const trips = await Trip.find(filter)
      .populate('vehicle', 'name regNumber status maxLoadKg')
      .populate('driver', 'name licenseNumber status')
      .sort({ createdAt: -1 });
    res.json(trips);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch trips.' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate('vehicle')
      .populate('driver');
    if (!trip) return res.status(404).json({ error: 'Trip not found.' });
    res.json(trip);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch trip.' });
  }
});

// Create trip in Draft status
router.post('/', requireRole('FleetManager', 'Driver'), async (req, res) => {
  try {
    const { source, destination, vehicle: vehicleId, driver: driverId, cargoWeightKg, plannedDistanceKm } = req.body;

    if (!source || !destination || !vehicleId || !driverId || cargoWeightKg == null || plannedDistanceKm == null) {
      return res.status(400).json({ error: 'source, destination, vehicle, driver, cargoWeightKg and plannedDistanceKm are all required.' });
    }

    const [vehicle, driver] = await Promise.all([
      Vehicle.findById(vehicleId),
      Driver.findById(driverId),
    ]);

    const violation = validateForCreate({ vehicle, driver, cargoWeightKg });
    if (violation) return res.status(400).json(violation);

    const trip = await Trip.create({
      source, destination, vehicle: vehicleId, driver: driverId, cargoWeightKg, plannedDistanceKm, status: 'Draft',
    });

    const populated = await trip.populate([{ path: 'vehicle' }, { path: 'driver' }]);
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create trip.' });
  }
});

// Dispatch: Draft -> Dispatched, flips vehicle & driver to OnTrip
router.post('/:id/dispatch', requireRole('FleetManager', 'Driver'), async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id).populate('vehicle').populate('driver');
    if (!trip) return res.status(404).json({ error: 'Trip not found.' });
    if (trip.status !== 'Draft') {
      return res.status(400).json({ error: `Only Draft trips can be dispatched. This trip is ${trip.status}.` });
    }

    const violation = validateForDispatch({ vehicle: trip.vehicle, driver: trip.driver, cargoWeightKg: trip.cargoWeightKg });
    if (violation) return res.status(400).json(violation);

    trip.status = 'Dispatched';
    trip.dispatchedAt = new Date();
    await trip.save();

    await Vehicle.findByIdAndUpdate(trip.vehicle._id, { status: 'OnTrip' });
    await Driver.findByIdAndUpdate(trip.driver._id, { status: 'OnTrip' });

    const updated = await Trip.findById(trip._id).populate('vehicle').populate('driver');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to dispatch trip.' });
  }
});

// Complete: Dispatched -> Completed, restores vehicle & driver to Available, records actuals
router.post('/:id/complete', requireRole('FleetManager', 'Driver'), async (req, res) => {
  try {
    const { actualDistanceKm, fuelConsumedL } = req.body;
    if (actualDistanceKm == null || fuelConsumedL == null) {
      return res.status(400).json({ error: 'actualDistanceKm and fuelConsumedL are required to complete a trip.' });
    }

    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found.' });
    if (trip.status !== 'Dispatched') {
      return res.status(400).json({ error: `Only Dispatched trips can be completed. This trip is ${trip.status}.` });
    }

    trip.status = 'Completed';
    trip.completedAt = new Date();
    trip.actualDistanceKm = actualDistanceKm;
    trip.fuelConsumedL = fuelConsumedL;
    await trip.save();

    await Vehicle.findByIdAndUpdate(trip.vehicle, { status: 'Available' });
    await Driver.findByIdAndUpdate(trip.driver, { status: 'Available' });

    const updated = await Trip.findById(trip._id).populate('vehicle').populate('driver');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to complete trip.' });
  }
});

// Cancel: Draft or Dispatched -> Cancelled, restores vehicle & driver to Available if they were OnTrip
router.post('/:id/cancel', requireRole('FleetManager', 'Driver'), async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    if (!trip) return res.status(404).json({ error: 'Trip not found.' });
    if (!['Draft', 'Dispatched'].includes(trip.status)) {
      return res.status(400).json({ error: `Only Draft or Dispatched trips can be cancelled. This trip is ${trip.status}.` });
    }

    const wasDispatched = trip.status === 'Dispatched';
    trip.status = 'Cancelled';
    await trip.save();

    if (wasDispatched) {
      await Vehicle.findByIdAndUpdate(trip.vehicle, { status: 'Available' });
      await Driver.findByIdAndUpdate(trip.driver, { status: 'Available' });
    }

    const updated = await Trip.findById(trip._id).populate('vehicle').populate('driver');
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: 'Failed to cancel trip.' });
  }
});

module.exports = router;
