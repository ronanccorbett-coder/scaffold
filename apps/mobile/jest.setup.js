/* global jest */
// Reanimated (animations) runs on a native thread on the phone, which tests
// don't have, and its own test stand-in doesn't load under jest-expo. This
// stand-in covers what the app uses: animations finish instantly, and
// everything else (taps, text, accessibility) behaves normally.
jest.mock('react-native-reanimated', () => {
  const { View } = require('react-native');
  /** FadeIn, SlideInRight… : chainable builders whose settings are ignored. */
  const builder = () => {
    const b = new Proxy({}, { get: () => () => b });
    return b;
  };
  const instant = (to) => to;
  return {
    __esModule: true,
    default: { View, createAnimatedComponent: (C) => C },
    FadeIn: builder(),
    FadeInDown: builder(),
    FadeInRight: builder(),
    Easing: { out: (f) => f, cubic: (t) => t },
    useSharedValue: (v) => ({ value: v }),
    useAnimatedStyle: () => ({}),
    useReducedMotion: () => false,
    withSpring: instant,
    withTiming: instant,
    withSequence: (...steps) => steps[steps.length - 1],
  };
});
