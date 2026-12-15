/**
 * Simulates a vehicle driving from Agra toward Mathura for local testing.
 */

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:4000';

// A short out-and-back leg near Agra. Wall time keeps restarts on the same path.
function position(time: number) {
  const phase = (time % 120000) / 60000;
  const progress = 1 - Math.abs(phase - 1);
  return {
    lat: 27.1767 + progress * 0.004,
    lng: 78.0081 - progress * 0.004,
    heading: phase < 1 ? 318 : 138,
    speed: 36,
  };
}

async function runSimulation() {
  console.log(`Streaming simulated GarunYaan phone beacon to ${BACKEND_URL}...`);
  let step = 0;

  setInterval(async () => {
    const now = new Date();
    const wp = position(now.getTime());
    const payload = {
      deviceId: 'sim_android_up80',
      vehicleId: 'veh_up80_101',
      points: [
        {
          clientPointId: `sim_android_up80_${now.getTime()}`,
          vehicleId: 'veh_up80_101',
          deviceId: 'sim_android_up80',
          lat: wp.lat,
          lng: wp.lng,
          accuracyM: 8.5,
          speedKmh: wp.speed,
          heading: wp.heading,
          batteryPct: Math.max(15, 92 - (step % 40)),
          isCharging: false,
          isMock: true,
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
      if (!res.ok) throw new Error(await res.text());
      const json = await res.json();
      console.log(`Step ${step + 1}: accepted=${json.accepted}, lat=${wp.lat}, speed=${wp.speed} km/h`);
    } catch (err) {
      console.error('Failed to push simulated ping:', (err as Error).message);
    }

    step++;
  }, 2000);
}

runSimulation();
