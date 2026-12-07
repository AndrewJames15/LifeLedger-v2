module.exports = ({ config }) => {
  const variant = process.env.LIFELEDGER_BUILD_VARIANT;
  if (variant !== 'defense' && variant !== 'production') return config;
  const defense = variant === 'defense';

  const android = { ...config.android, ...(defense && { package: 'com.lifeledger.app.defense', versionCode: 3 }) };
  const mapsKey = process.env.LIFELEDGER_ANDROID_MAPS_API_KEY?.trim();
  if (mapsKey) {
    android.config = {
      ...android.config,
      googleMaps: { ...android.config?.googleMaps, apiKey: mapsKey },
    };
  }

  return {
    ...config,
    name: 'LifeLedger HOA',
    version: defense ? '1.0.2' : config.version,
    scheme: defense ? 'lifeledger-defense' : config.scheme,
    android,
    extra: {
      ...config.extra,
      androidMapsConfigured: Boolean(android.config?.googleMaps?.apiKey),
    },
  };
};
