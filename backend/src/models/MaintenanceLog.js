const mongoose = require('mongoose');

const MAINTENANCE_STATUSES = ['Active', 'Closed'];

const maintenanceLogSchema = new mongoose.Schema(
  {
    vehicle: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle', required: true },
    description: { type: String, required: true, trim: true },
    cost: { type: Number, required: true, min: 0 },
    status: { type: String, enum: MAINTENANCE_STATUSES, default: 'Active' },
    closedAt: { type: Date, default: null },
  },
  { timestamps: { createdAt: 'createdAt', updatedAt: false } }
);

module.exports = mongoose.model('MaintenanceLog', maintenanceLogSchema);
module.exports.MAINTENANCE_STATUSES = MAINTENANCE_STATUSES;
