const express = require('express');
const Vehicle = require('../models/Vehicle');
const Driver = require('../models/Driver');
const Trip = require('../models/Trip');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

router.get('/kpis', async (req, res) => {
  try {
    const [
      totalVehicles,
      activeVehicles, // not Retired
      availableVehicles,
      vehiclesInMaintenance,
      activeTrips, // Dispatched
      pendingTrips, // Draft
      driversOnDuty, // OnTrip (actively driving) - "on duty" interpreted as currently assigned/on trip
    ] = await Promise.all([
      Vehicle.countDocuments(),
      Vehicle.countDocuments({ status: { $ne: 'Retired' } }),
      Vehicle.countDocuments({ status: 'Available' }),
      Vehicle.countDocuments({ status: 'InShop' }),
      Trip.countDocuments({ status: 'Dispatched' }),
      Trip.countDocuments({ status: 'Draft' }),
      Driver.countDocuments({ status: 'OnTrip' }),
    ]);

    const onTripVehicles = await Vehicle.countDocuments({ status: 'OnTrip' });
    const fleetUtilization = activeVehicles > 0 ? Math.round((onTripVehicles / activeVehicles) * 100) : 0;

    res.json({
      activeVehicles,
      availableVehicles,
      vehiclesInMaintenance,
      activeTrips,
      pendingTrips,
      driversOnDuty,
      fleetUtilization,
      totalVehicles,
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute dashboard KPIs.' });
  }
});

module.exports = router;
