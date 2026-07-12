const mongoose = require('mongoose');

const DRIVER_STATUSES = ['Available', 'OnTrip', 'OffDuty', 'Suspended'];

const driverSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    licenseNumber: { type: String, required: true, unique: true, trim: true, uppercase: true },
    licenseCategory: { type: String, required: true, trim: true },
    licenseExpiry: { type: Date, required: true },
    contactNumber: { type: String, required: true, trim: true },
    safetyScore: { type: Number, default: 100, min: 0, max: 100 },
    status: { type: String, enum: DRIVER_STATUSES, default: 'Available' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Driver', driverSchema);
module.exports.DRIVER_STATUSES = DRIVER_STATUSES;
