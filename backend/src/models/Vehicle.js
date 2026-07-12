const mongoose = require('mongoose');

const VEHICLE_STATUSES = ['Available', 'OnTrip', 'InShop', 'Retired'];

const vehicleSchema = new mongoose.Schema(
  {
    regNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, required: true, trim: true },
    maxLoadKg: { type: Number, required: true, min: 0 },
    odometer: { type: Number, default: 0, min: 0 },
    acquisitionCost: { type: Number, default: 0, min: 0 },
    revenue: { type: Number, default: 0, min: 0 }, // manually entered, used for ROI report
    status: { type: String, enum: VEHICLE_STATUSES, default: 'Available' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Vehicle', vehicleSchema);
module.exports.VEHICLE_STATUSES = VEHICLE_STATUSES;
