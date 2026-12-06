module.exports = ({ config }) => {
  if (process.env.LIFELEDGER_BUILD_VARIANT !== 'defense') return config;

  const android = { ...config.android, package: 'com.lifeledger.app.defense' };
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
    scheme: 'lifeledger-defense',
    android,
    extra: {
      ...config.extra,
      androidMapsConfigured: Boolean(android.config?.googleMaps?.apiKey),
    },
  };
};
