const express = require('express');
const Vehicle = require('../models/Vehicle');
const Trip = require('../models/Trip');
const FuelLog = require('../models/FuelLog');
const MaintenanceLog = require('../models/MaintenanceLog');
const auth = require('../middleware/auth');

const router = express.Router();

router.use(auth);

async function buildReportRows() {
  const vehicles = await Vehicle.find();

  const rows = await Promise.all(
    vehicles.map(async (v) => {
      // Fuel efficiency = sum(actualDistanceKm) / sum(fuelConsumedL) across completed trips
      const tripAgg = await Trip.aggregate([
        { $match: { vehicle: v._id, status: 'Completed' } },
        {
          $group: {
            _id: null,
            totalDistance: { $sum: '$actualDistanceKm' },
            totalFuel: { $sum: '$fuelConsumedL' },
            completedTrips: { $sum: 1 },
          },
        },
      ]);
      const totalDistance = tripAgg[0]?.totalDistance || 0;
      const totalFuel = tripAgg[0]?.totalFuel || 0;
      const completedTrips = tripAgg[0]?.completedTrips || 0;
      const fuelEfficiencyKmPerL = totalFuel > 0 ? Number((totalDistance / totalFuel).toFixed(2)) : 0;

      const [fuelCostAgg] = await FuelLog.aggregate([
        { $match: { vehicle: v._id } },
        { $group: { _id: null, total: { $sum: '$cost' } } },
      ]);
      const [maintCostAgg] = await MaintenanceLog.aggregate([
        { $match: { vehicle: v._id } },
        { $group: { _id: null, total: { $sum: '$cost' } } },
      ]);
      const fuelCost = fuelCostAgg?.total || 0;
      const maintenanceCost = maintCostAgg?.total || 0;
      const operationalCost = fuelCost + maintenanceCost;

      // Vehicle ROI = (Revenue - (Maintenance + Fuel)) / AcquisitionCost
      // Revenue is a manually entered field on the Vehicle record (see README assumption)
      const roi = v.acquisitionCost > 0
        ? Number((((v.revenue || 0) - operationalCost) / v.acquisitionCost * 100).toFixed(2))
        : 0;

      return {
        vehicleId: v._id.toString(),
        name: v.name,
        regNumber: v.regNumber,
        status: v.status,
        completedTrips,
        totalDistanceKm: totalDistance,
        totalFuelL: totalFuel,
        fuelEfficiencyKmPerL,
        fuelCost,
        maintenanceCost,
        operationalCost,
        revenue: v.revenue || 0,
        acquisitionCost: v.acquisitionCost,
        roiPercent: roi,
      };
    })
  );

  return rows;
}

router.get('/fuel-efficiency', async (req, res) => {
  try {
    const rows = await buildReportRows();
    res.json(rows.map(({ vehicleId, name, regNumber, totalDistanceKm, totalFuelL, fuelEfficiencyKmPerL }) => ({
      vehicleId, name, regNumber, totalDistanceKm, totalFuelL, fuelEfficiencyKmPerL,
    })));
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute fuel efficiency report.' });
  }
});

router.get('/fleet-utilization', async (req, res) => {
  try {
    const totalVehicles = await Vehicle.countDocuments({ status: { $ne: 'Retired' } });
    const onTrip = await Vehicle.countDocuments({ status: 'OnTrip' });
    const utilizationPercent = totalVehicles > 0 ? Number(((onTrip / totalVehicles) * 100).toFixed(1)) : 0;
    res.json({ totalActiveVehicles: totalVehicles, vehiclesOnTrip: onTrip, utilizationPercent });
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute fleet utilization report.' });
  }
});

router.get('/operational-cost', async (req, res) => {
  try {
    const rows = await buildReportRows();
    res.json(rows.map(({ vehicleId, name, regNumber, fuelCost, maintenanceCost, operationalCost }) => ({
      vehicleId, name, regNumber, fuelCost, maintenanceCost, operationalCost,
    })));
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute operational cost report.' });
  }
});

router.get('/vehicle-roi', async (req, res) => {
  try {
    const rows = await buildReportRows();
    res.json(rows.map(({ vehicleId, name, regNumber, revenue, acquisitionCost, operationalCost, roiPercent }) => ({
      vehicleId, name, regNumber, revenue, acquisitionCost, operationalCost, roiPercent,
    })));
  } catch (err) {
    res.status(500).json({ error: 'Failed to compute vehicle ROI report.' });
  }
});

// CSV export: ?type=fuel-efficiency|fleet-utilization|operational-cost|vehicle-roi
router.get('/export.csv', async (req, res) => {
  try {
    const { type } = req.query;
    const rows = await buildReportRows();
    let headers, dataRows;

    switch (type) {
      case 'fuel-efficiency':
        headers = ['Vehicle', 'Reg Number', 'Total Distance (km)', 'Total Fuel (L)', 'Efficiency (km/L)'];
        dataRows = rows.map((r) => [r.name, r.regNumber, r.totalDistanceKm, r.totalFuelL, r.fuelEfficiencyKmPerL]);
        break;
      case 'operational-cost':
        headers = ['Vehicle', 'Reg Number', 'Fuel Cost', 'Maintenance Cost', 'Total Operational Cost'];
        dataRows = rows.map((r) => [r.name, r.regNumber, r.fuelCost, r.maintenanceCost, r.operationalCost]);
        break;
      case 'vehicle-roi':
        headers = ['Vehicle', 'Reg Number', 'Revenue', 'Acquisition Cost', 'Operational Cost', 'ROI (%)'];
        dataRows = rows.map((r) => [r.name, r.regNumber, r.revenue, r.acquisitionCost, r.operationalCost, r.roiPercent]);
        break;
      case 'fleet-utilization':
      default: {
        const totalVehicles = await Vehicle.countDocuments({ status: { $ne: 'Retired' } });
        const onTrip = await Vehicle.countDocuments({ status: 'OnTrip' });
        headers = ['Total Active Vehicles', 'Vehicles On Trip', 'Utilization (%)'];
        dataRows = [[totalVehicles, onTrip, totalVehicles > 0 ? ((onTrip / totalVehicles) * 100).toFixed(1) : 0]];
        break;
      }
    }

    const csv = [headers.join(','), ...dataRows.map((r) => r.join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${type || 'report'}.csv"`);
    res.send(csv);
  } catch (err) {
    res.status(500).json({ error: 'Failed to export report as CSV.' });
  }
});

module.exports = router;
