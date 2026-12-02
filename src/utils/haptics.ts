import { Vibration } from 'react-native';

export function hapticTick(): void {
  Vibration.vibrate(10);
}

export function hapticImpact(): void {
  Vibration.vibrate(30);
}
