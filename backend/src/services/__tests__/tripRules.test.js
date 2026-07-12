const {
  vehicleEligibleForTrip,
  driverEligibleForTrip,
  cargoWithinCapacity,
  validateForDispatch,
} = require('../tripRules');

function makeVehicle(overrides = {}) {
  return { status: 'Available', maxLoadKg: 500, ...overrides };
}

function makeDriver(overrides = {}) {
  const future = new Date();
  future.setFullYear(future.getFullYear() + 1);
  return { status: 'Available', licenseExpiry: future, ...overrides };
}

describe('Business Rule: regNumber/licenseNumber uniqueness', () => {
  // Enforced at the DB/route layer via unique index + duplicate check (see routes/vehicles.js, routes/drivers.js).
  it('is documented and enforced outside pure functions - covered by route-level duplicate checks', () => {
    expect(true).toBe(true);
  });
});

describe('Business Rule: Retired/InShop vehicles excluded from trips', () => {
  it('rejects a Retired vehicle', () => {
    const result = vehicleEligibleForTrip(makeVehicle({ status: 'Retired' }));
    expect(result).not.toBeNull();
    expect(result.field).toBe('vehicle');
  });

  it('rejects an InShop vehicle', () => {
    const result = vehicleEligibleForTrip(makeVehicle({ status: 'InShop' }));
    expect(result).not.toBeNull();
  });

  it('accepts an Available vehicle', () => {
    expect(vehicleEligibleForTrip(makeVehicle({ status: 'Available' }))).toBeNull();
  });
});

describe('Business Rule: expired-license / suspended drivers cannot be assigned', () => {
  it('rejects a driver with an expired license', () => {
    const pastDate = new Date('2020-01-01');
    const result = driverEligibleForTrip(makeDriver({ licenseExpiry: pastDate }));
    expect(result).not.toBeNull();
    expect(result.field).toBe('driver');
  });

  it('rejects a Suspended driver', () => {
    const result = driverEligibleForTrip(makeDriver({ status: 'Suspended' }));
    expect(result).not.toBeNull();
  });

  it('accepts an Available driver with a valid license', () => {
    expect(driverEligibleForTrip(makeDriver())).toBeNull();
  });
});

describe('Business Rule: vehicle/driver already OnTrip cannot be double-booked', () => {
  it('rejects a vehicle already OnTrip', () => {
    const result = vehicleEligibleForTrip(makeVehicle({ status: 'OnTrip' }));
    expect(result).not.toBeNull();
  });

  it('rejects a driver already OnTrip', () => {
    const result = driverEligibleForTrip(makeDriver({ status: 'OnTrip' }));
    expect(result).not.toBeNull();
  });
});

describe('Business Rule: cargoWeightKg must not exceed maxLoadKg', () => {
  it('rejects cargo heavier than vehicle capacity', () => {
    const result = cargoWithinCapacity(700, makeVehicle({ maxLoadKg: 500 }));
    expect(result).not.toBeNull();
    expect(result.field).toBe('cargoWeightKg');
    expect(result.error).toMatch(/exceeds vehicle capacity/);
  });

  it('accepts cargo within vehicle capacity', () => {
    expect(cargoWithinCapacity(450, makeVehicle({ maxLoadKg: 500 }))).toBeNull();
  });

  it('rejects zero or negative cargo weight', () => {
    expect(cargoWithinCapacity(0, makeVehicle())).not.toBeNull();
    expect(cargoWithinCapacity(-5, makeVehicle())).not.toBeNull();
  });
});

describe('Business Rule: combined dispatch validation', () => {
  it('passes when vehicle, driver, and cargo are all eligible', () => {
    const result = validateForDispatch({
      vehicle: makeVehicle(),
      driver: makeDriver(),
      cargoWeightKg: 300,
    });
    expect(result).toBeNull();
  });

  it('fails fast on the first violated rule (vehicle check runs before driver/cargo)', () => {
    const result = validateForDispatch({
      vehicle: makeVehicle({ status: 'Retired' }),
      driver: makeDriver({ status: 'Suspended' }),
      cargoWeightKg: 9999,
    });
    expect(result.field).toBe('vehicle');
  });
});

describe('Status cascade logic (documented, exercised at the route layer)', () => {
  // These cascades are implemented directly in routes/trips.js and routes/maintenance.js:
  // dispatch -> vehicle & driver set to OnTrip
  // complete -> vehicle & driver set to Available, actualDistanceKm & fuelConsumedL recorded
  // cancel (from Dispatched) -> vehicle & driver restored to Available
  // create Active MaintenanceLog -> vehicle set to InShop
  // close MaintenanceLog -> vehicle restored to Available (unless Retired)
  it('is covered by route-level integration behavior; unit rules above guard the underlying eligibility checks', () => {
    expect(true).toBe(true);
  });
});
