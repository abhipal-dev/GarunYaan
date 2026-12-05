/**
 * Simulates a vehicle driving from Agra to Mathura for local testing.
 */

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:4000';

const WAYPOINTS = [
  { lat: 27.1767, lng: 78.0081, speed: 32, heading: 345 },
  { lat: 27.205, lng: 77.985, speed: 58, heading: 330 },
  { lat: 27.248, lng: 77.942, speed: 74, heading: 325 },
  { lat: 27.295, lng: 77.895, speed: 82, heading: 320 },
  { lat: 27.345, lng: 77.845, speed: 79, heading: 322 },
  { lat: 27.392, lng: 77.798, speed: 66, heading: 318 },
  { lat: 27.445, lng: 77.742, speed: 48, heading: 315 },
  { lat: 27.4924, lng: 77.6737, speed: 24, heading: 310 },
];

async function runSimulation() {
  console.log(`Streaming simulated GarunYaan phone beacon to ${BACKEND_URL}...`);
  let step = 0;

  setInterval(async () => {
    const wp = WAYPOINTS[step % WAYPOINTS.length];
    const now = new Date();
    const payload = {
      deviceId: 'sim_android_up80',
      vehicleId: 'veh_up80_101',
      points: [
        {
          clientPointId: `sim_android_up80_${now.getTime()}`,
          vehicleId: 'veh_up80_101',
          deviceId: 'sim_android_up80',
          lat: wp.lat + (Math.random() - 0.5) * 0.001,
          lng: wp.lng + (Math.random() - 0.5) * 0.001,
          accuracyM: 8.5,
          speedKmh: wp.speed,
          heading: wp.heading,
          batteryPct: Math.max(15, 92 - (step % 40)),
          isCharging: false,
          isMock: false,
          motionState: 'in_vehicle',
          recordedAt: now.toISOString(),
        },
      ],
    };

    try {
      const res = await fetch(`${BACKEND_URL}/v1/telemetry/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      console.log(`Step ${step + 1}: accepted=${json.accepted}, lat=${wp.lat}, speed=${wp.speed} km/h`);
    } catch (err) {
      console.error('Failed to push simulated ping:', (err as Error).message);
    }

    step++;
  }, 2000);
}

runSimulation();
