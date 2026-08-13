import * as Device from 'expo-device';
import { Platform } from 'react-native';

export type DeviceTier = 'high' | 'medium' | 'low';

export async function getDeviceTier(): Promise<DeviceTier> {
  try {
    const totalMemory = Device.totalMemory;
    const yearClass = Device.deviceYearClass;

    if (totalMemory && totalMemory >= 6 * 1024 * 1024 * 1024) {
      return 'high';
    }

    if (totalMemory && totalMemory >= 4 * 1024 * 1024 * 1024) {
      if (yearClass && yearClass >= 2019) return 'high';
      return 'medium';
    }

    if (totalMemory && totalMemory >= 3 * 1024 * 1024 * 1024) {
      return 'medium';
    }

    return 'low';
  } catch {
    return 'medium';
  }
}

export function shouldLoadRealModels(tier: DeviceTier): boolean {
  return tier === 'high';
}
