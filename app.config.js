const { AndroidConfig, withGradleProperties } = require('expo/config-plugins');

module.exports = ({ config }) => {
  const variant = process.env.LIFELEDGER_BUILD_VARIANT;
  if (variant !== 'defense' && variant !== 'production') return config;
  const defense = variant === 'defense';

  const android = { ...config.android, ...(defense && { package: 'com.lifeledger.app.defense', versionCode: 5 }) };
  const mapsKey = process.env.LIFELEDGER_ANDROID_MAPS_API_KEY?.trim();
  if (mapsKey) {
    android.config = {
      ...android.config,
      googleMaps: { ...android.config?.googleMaps, apiKey: mapsKey },
    };
  }

  const release = {
    ...config,
    name: 'LifeLedger HOA',
    version: defense ? '1.0.4' : config.version,
    scheme: defense ? 'lifeledger-defense' : config.scheme,
    android,
    extra: {
      ...config.extra,
      androidMapsConfigured: Boolean(android.config?.googleMaps?.apiKey),
    },
  };

  if (!defense) return release;

  // Match the native packaging of the working Staging release.
  return withGradleProperties(release, settings => {
    const { updateAndroidBuildProperty } = AndroidConfig.BuildProperties;
    updateAndroidBuildProperty(settings.modResults, 'android.enableMinifyInReleaseBuilds', 'false');
    updateAndroidBuildProperty(settings.modResults, 'android.enableShrinkResourcesInReleaseBuilds', 'false');
    return settings;
  });
};
