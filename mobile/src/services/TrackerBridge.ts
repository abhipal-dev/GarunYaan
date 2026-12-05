import { NativeModules, Platform } from 'react-native';

/**
 * Native bridge contract between React Native JS and Kotlin/Swift background GPS services.
 * Because Android 14/15 kills JS intervals when locked, `startBeacon` starts a native
 * ForegroundService (type="location") on Android or CLLocationManager on iOS.
 */
interface GarunYaanBeaconNativeModule {
  startBeacon(config: {
    vehicleId: string;
    deviceId: string;
    apiUrl: string;
    distanceFilterMeters: number;
    intervalMs: number;
  }): Promise<void>;
  stopBeacon(): Promise<void>;
  isBackgroundLocationGranted(): Promise<boolean>;
}

const NativeBeacon: GarunYaanBeaconNativeModule | undefined =
  NativeModules.GarunYaanBeacon;

export async function startShiftTracking(vehicleId: string, deviceId: string, apiUrl: string) {
  if (!NativeBeacon) {
    throw new Error(
      `GarunYaanBeacon native module not linked yet on ${Platform.OS}. See mobile/android-native/LocationForegroundService.kt.`
    );
  }
  await NativeBeacon.startBeacon({
    vehicleId,
    deviceId,
    apiUrl,
    distanceFilterMeters: 20,
    intervalMs: 5000,
  });
}

export async function stopShiftTracking() {
  if (!NativeBeacon) return;
  await NativeBeacon.stopBeacon();
}
