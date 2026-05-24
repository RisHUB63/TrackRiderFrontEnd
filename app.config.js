/**
 * Dynamic Expo config. Reads secrets from the environment so they aren't
 * committed to source control.
 *
 * Local development:
 *   - Put values in .env (git-ignored). expo automatically loads .env files.
 *   - Or export them in your shell before running `npx expo start`.
 *
 * EAS builds:
 *   - Set them as EAS secrets:  eas secret:create --name GOOGLE_MAPS_API_KEY_ANDROID --value <key>
 *   - They'll be injected into the build environment automatically.
 */
module.exports = ({ config }) => {
  const pkg = require("./package.json");
  const androidMapsKey = process.env.GOOGLE_MAPS_API_KEY_ANDROID || "";
  const iosMapsKey = process.env.GOOGLE_MAPS_API_KEY_IOS || "";

  if (!androidMapsKey) {
    console.warn(
      "[app.config] GOOGLE_MAPS_API_KEY_ANDROID is not set. Maps will not work on Android."
    );
  }
  if (!iosMapsKey) {
    console.warn(
      "[app.config] GOOGLE_MAPS_API_KEY_IOS is not set. Maps will not work on iOS."
    );
  }

  return {
    ...config,
    name: "TrackRider",
    slug: "track-rider",
    version: pkg.version,
    orientation: "portrait",
    scheme: "trackrider",
    userInterfaceStyle: "automatic",
    newArchEnabled: false,
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.trackrider.app",
      config: {
        googleMapsApiKey: iosMapsKey,
      },
      infoPlist: {
        NSLocationWhenInUseUsageDescription:
          "TrackRider uses your location to share your position with members of your room in real time.",
      },
    },
    android: {
      adaptiveIcon: {
        backgroundColor: "#0F1117",
      },
      package: "com.trackrider.app",
      config: {
        googleMaps: {
          apiKey: androidMapsKey,
        },
      },
      permissions: [
        "ACCESS_COARSE_LOCATION",
        "ACCESS_FINE_LOCATION",
        "android.permission.ACCESS_COARSE_LOCATION",
        "android.permission.ACCESS_FINE_LOCATION",
      ],
    },
    plugins: [
      "expo-router",
      "expo-secure-store",
      [
        "expo-location",
        {
          locationAlwaysAndWhenInUsePermission:
            "Allow TrackRider to use your location to share with room members.",
        },
      ],
    ],
    extra: {
      router: { origin: false },
      eas: { projectId: "d49b3296-5b6f-4fa2-b763-7d9466d43508" },
    },
  };
};
