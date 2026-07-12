/**
 * Shared validation module for all Trip business rules.
 * Each function returns null when the rule passes, or a { field, error } object when it fails,
 * so route handlers can return clear, field-specific 400 errors instead of generic 500s.
 */

function vehicleEligibleForTrip(vehicle) {
  if (!vehicle) {
    return { field: 'vehicle', error: 'Selected vehicle does not exist.' };
  }
  if (vehicle.status === 'Retired') {
    return { field: 'vehicle', error: 'This vehicle is Retired and cannot be used for trips.' };
  }
  if (vehicle.status === 'InShop') {
    return { field: 'vehicle', error: 'This vehicle is In Shop for maintenance and cannot be used for trips.' };
  }
  if (vehicle.status === 'OnTrip') {
    return { field: 'vehicle', error: 'This vehicle is already assigned to another active trip.' };
  }
  return null;
}

function driverEligibleForTrip(driver) {
  if (!driver) {
    return { field: 'driver', error: 'Selected driver does not exist.' };
  }
  if (driver.status === 'Suspended') {
    return { field: 'driver', error: 'This driver is Suspended and cannot be assigned to a trip.' };
  }
  if (driver.status === 'OnTrip') {
    return { field: 'driver', error: 'This driver is already assigned to another active trip.' };
  }
  if (driver.licenseExpiry && new Date(driver.licenseExpiry) < new Date()) {
    return { field: 'driver', error: 'This driver\'s license has expired and cannot be assigned to a trip.' };
  }
  return null;
}

function cargoWithinCapacity(cargoWeightKg, vehicle) {
  if (!vehicle) return { field: 'vehicle', error: 'Selected vehicle does not exist.' };
  if (cargoWeightKg == null || cargoWeightKg <= 0) {
    return { field: 'cargoWeightKg', error: 'Cargo weight must be a positive number.' };
  }
  if (cargoWeightKg > vehicle.maxLoadKg) {
    return {
      field: 'cargoWeightKg',
      error: `Cargo weight (${cargoWeightKg}kg) exceeds vehicle capacity (${vehicle.maxLoadKg}kg) by ${cargoWeightKg - vehicle.maxLoadKg}kg — dispatch blocked.`,
    };
  }
  return null;
}

/**
 * Validates that a vehicle+driver+cargo combination can be dispatched together.
 * Runs all relevant rules and returns the first failure, or null if all pass.
 */
function validateForDispatch({ vehicle, driver, cargoWeightKg }) {
  return (
    vehicleEligibleForTrip(vehicle) ||
    driverEligibleForTrip(driver) ||
    cargoWithinCapacity(cargoWeightKg, vehicle) ||
    null
  );
}

/**
 * Validates a trip can be created in Draft status (vehicle/driver just need to exist;
 * capacity is still checked so the UI can warn early, but availability is re-checked at dispatch time too).
 */
function validateForCreate({ vehicle, driver, cargoWeightKg }) {
  return validateForDispatch({ vehicle, driver, cargoWeightKg });
}

module.exports = {
  vehicleEligibleForTrip,
  driverEligibleForTrip,
  cargoWithinCapacity,
  validateForDispatch,
  validateForCreate,
};
