const express = require('express');
const cors = require('cors');
const { getConnectionState } = require('./config/db');

const authRoutes = require('./routes/auth');
const vehicleRoutes = require('./routes/vehicles');
const driverRoutes = require('./routes/drivers');
const tripRoutes = require('./routes/trips');
const maintenanceRoutes = require('./routes/maintenance');
const fuelExpenseRoutes = require('./routes/fuelExpenses');
const dashboardRoutes = require('./routes/dashboard');
const reportRoutes = require('./routes/reports');

function createApp() {
  const app = express();

  const corsOrigin = process.env.CORS_ORIGIN || '*';
  const allowedOrigins = corsOrigin.split(',').map(o => o.trim());

  app.use(cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const isLocalhost = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
      if (isLocalhost) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true
  }));
  app.use(express.json());

  app.get('/health', (req, res) => {
    res.json({ status: 'ok', db: getConnectionState() });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/vehicles', vehicleRoutes);
  app.use('/api/drivers', driverRoutes);
  app.use('/api/trips', tripRoutes);
  app.use('/api/maintenance', maintenanceRoutes);
  app.use('/api', fuelExpenseRoutes); // /api/fuel, /api/expenses, /api/operational-cost
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/reports', reportRoutes);

  app.use((req, res) => {
    res.status(404).json({ error: 'Route not found.' });
  });

  // Central error handler - ensures no unhandled error ever surfaces as a raw 500 without a message
  app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).json({ error: 'An unexpected server error occurred.' });
  });

  return app;
}

module.exports = createApp;
