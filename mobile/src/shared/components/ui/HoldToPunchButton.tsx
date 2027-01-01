import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Pressable, Vibration, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle, G, Path } from 'react-native-svg';
import { Check } from 'lucide-react-native';
import { palette } from '../../theme/tokens';
import { T } from './Text';
import type { PunchPhase } from '../../../features/attendance/punch/runPunch';

export const HOLD_MS = 1700;
const RING = 2 * Math.PI * 90;
const RIDGES = [
  'M30 61C28 55 29 49 29 41C29 39 30 38 32 38C34 38 36 39 36 42C36 49 34 56 31 61',
  'M24 58C21 52 22 46 22 40C22 35 27 32 32 32C38 32 42 36 42 42C42 49 40 55 37 60',
  'M17 52C15 47 15 44 15 40C16 31 23 26 32 26C42 26 48 33 48 41C48 47 47 52 45 56',
  'M9 40C9 27 20 19 32 19C45 19 55 28 55 41C55 44 54 47 53 49',
  'M14 26C20 14 32 10 44 14C52 17 57 22 59 28',
];
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

const Ridge = ({ d, i, progress, color }: { d: string; i: number; progress: { value: number }; color: string }) => {
  const props = useAnimatedProps(() => {
    const q = Math.min(1, Math.max(0, (progress.value * 100 - i * 9) / 50));
    return { strokeDashoffset: 120 * (1 - q), opacity: q > 0 ? 1 : 0 };
  });
  // Dash is longer than the longest ridge, so one value covers all of them.
  return <AnimatedPath d={d} stroke={color} strokeDasharray="120" animatedProps={props} />;
};

export interface HoldToPunchProps {
  phase: PunchPhase;
  kind: 'in' | 'out' | 'done';
  /** Called once when a hold completes (or the screen-reader dialog is confirmed). */
  onComplete: () => void;
  onHoldChange: (holding: boolean) => void;
  /** Error or offline text, shown instead of the default hint. */
  message?: string;
}

export const HoldToPunchButton: React.FC<HoldToPunchProps> = ({ phase, kind, onComplete, onHoldChange, message }) => {
  const progress = useSharedValue(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [tapped, setTapped] = useState(false);
  const [screenReader, setScreenReader] = useState(false);
  const locked = phase === 'verifying' || phase === 'sending' || phase === 'success' || kind === 'done';
  const action = kind === 'out' ? 'Punch out' : 'Punch in';
  const color = phase === 'success' ? palette.green : kind === 'out' ? palette.ringOut : palette.ringIn;

  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setScreenReader);
    const sub = AccessibilityInfo.addEventListener('screenReaderChanged', setScreenReader);
    return () => { sub.remove(); if (timer.current) clearTimeout(timer.current); };
  }, []);

  useEffect(() => {
    if (phase === 'idle' || phase === 'failed' || phase === 'offline') progress.value = withTiming(0, { duration: 200 });
  }, [phase, progress]);

  const start = () => {
    if (locked || screenReader || timer.current) return;
    setTapped(false);
    onHoldChange(true);
    progress.value = withTiming(1, { duration: HOLD_MS, easing: Easing.inOut(Easing.cubic) });
    timer.current = setTimeout(() => {
      timer.current = null;
      Vibration.vibrate(20);
      onComplete();
    }, HOLD_MS);
  };

  const cancel = () => {
    if (!timer.current) return;
    clearTimeout(timer.current);
    timer.current = null;
    progress.value = withTiming(0, { duration: 200 });
    onHoldChange(false);
    setTapped(true);
  };

  // With a screen reader, holding is not practical: double tap asks to confirm instead.
  const confirm = () => {
    if (locked || !screenReader) return;
    Alert.alert(action, `${action} now?`, [{ text: 'Cancel', style: 'cancel' }, { text: action, onPress: onComplete }]);
  };

  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: RING * (1 - progress.value), opacity: progress.value > 0 ? 1 : 0 }));

  const hint =
    phase === 'verifying' ? 'Confirm it is you' :
    phase === 'sending' ? (kind === 'out' ? 'Punching out…' : 'Punching in…') :
    phase === 'success' ? 'Recorded' :
    message ? message :
    kind === 'done' ? 'Shift completed for today' :
    phase === 'holding' ? 'Keep holding' :
    tapped ? 'Hold until the circle completes' :
    screenReader ? `Double tap to ${action.toLowerCase()}` : `Press and hold to ${action.toLowerCase()}`;

  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <View style={{ width: 160, height: 160 }}>
        <Svg width={160} height={160} viewBox="0 0 200 200">
          <Circle cx={100} cy={100} r={90} fill="none" stroke={palette.white} strokeOpacity={0.1} strokeWidth={7} />
          <AnimatedCircle cx={100} cy={100} r={90} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round" strokeDasharray={`${RING}`} transform="rotate(-90 100 100)" animatedProps={ringProps} />
        </Svg>
        <Pressable
          testID="punch-button"
          accessibilityRole="button"
          accessibilityLabel={kind === 'done' ? 'Shift completed' : action}
          accessibilityState={{ disabled: locked, busy: phase === 'sending' }}
          disabled={locked}
          onPressIn={start}
          onPressOut={cancel}
          onPress={confirm}
          pressRetentionOffset={0}
          style={{ position: 'absolute', left: 32, top: 32, width: 96, height: 96, borderRadius: 48, backgroundColor: '#1B1D29', alignItems: 'center', justifyContent: 'center', boxShadow: `0px 0px 30px ${kind === 'out' ? 'rgba(201,42,42,0.6)' : 'rgba(29,66,245,0.6)'}` }}
        >
          {phase === 'success' || kind === 'done' ? (
            <Check size={44} color={palette.green} strokeWidth={2.6} />
          ) : (
            <Svg width={56} height={61} viewBox="0 0 64 70" fill="none" strokeWidth={2.6} strokeLinecap="round">
              <G stroke={palette.white} strokeOpacity={0.35}>{RIDGES.map((d) => <Path key={d} d={d} />)}</G>
              {RIDGES.map((d, i) => <Ridge key={d} d={d} i={i} progress={progress} color={color} />)}
            </Svg>
          )}
        </Pressable>
      </View>
      <T v="row" weight="bold" color={palette.white} center accessibilityLiveRegion="polite">{hint}</T>
    </View>
  );
};
