const mongoose = require('mongoose');

let isConnected = false;
let mongoServer = null;

async function connectDB() {
  let uri = process.env.MONGO_URI;

  if (!uri) {
    console.log('MONGO_URI is not set. Launching in-memory MongoDB server...');
    try {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      mongoServer = await MongoMemoryServer.create();
      uri = mongoServer.getUri();
      console.log(`In-memory MongoDB started at: ${uri}`);
    } catch (err) {
      console.error('Failed to start in-memory MongoDB:', err.message);
      return;
    }
  }

  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
    isConnected = true;
    console.log('MongoDB connected');
  } catch (err) {
    if (uri && (uri.includes('127.0.0.1') || uri.includes('localhost')) && !mongoServer) {
      console.warn(`Connection to local MongoDB failed: ${err.message}. Starting in-memory MongoDB fallback...`);
      try {
        const { MongoMemoryServer } = require('mongodb-memory-server');
        mongoServer = await MongoMemoryServer.create();
        uri = mongoServer.getUri();
        console.log(`In-memory MongoDB started at: ${uri}`);
        await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
        isConnected = true;
        console.log('MongoDB connected (in-memory fallback)');
      } catch (fallbackErr) {
        isConnected = false;
        console.error('Failed to connect to in-memory fallback MongoDB:', fallbackErr.message);
        return;
      }
    } else {
      isConnected = false;
      console.error('MongoDB connection error:', err.message);
      return;
    }
  }

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
  });
  mongoose.connection.on('connected', () => {
    isConnected = true;
  });

  // Automatically check if database needs seeding
  try {
    const User = require('../models/User');
    const count = await User.countDocuments();
    if (count === 0) {
      console.log('Database appears empty (0 users). Auto-seeding default data...');
      const seed = require('../database/seed');
      await seed(null, false);
    }
  } catch (seedErr) {
    console.error('Error checking or performing auto-seeding:', seedErr.message);
  }
}

function getConnectionState() {
  // 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
  const stateMap = { 0: 'disconnected', 1: 'connected', 2: 'connecting', 3: 'disconnecting' };
  return stateMap[mongoose.connection.readyState] || 'unknown';
}

module.exports = { connectDB, getConnectionState };
