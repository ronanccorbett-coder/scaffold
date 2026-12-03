// Sentry's Expo metro config adds debug IDs so crash reports map back to source (prompt §12).
const { getSentryExpoConfig } = require('@sentry/react-native/metro');

module.exports = getSentryExpoConfig(__dirname);
