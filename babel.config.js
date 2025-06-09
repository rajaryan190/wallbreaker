// wallbreaker/babel.config.js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ["babel-preset-expo"],
    plugins: [
      [
        "module-resolver",
        {
          // baseUrl is usually not needed in babel-plugin-module-resolver when root is used,
          // but keeping it if it helps relative path understanding for some users.
          // root: ["./app"], // Removed this root as we want some aliases relative to project root
          alias: {
            // Aliases relative to the project root where babel.config.js lives
            "@screens": "./app/screens",
            "@components": "./app/components",
            "@hooks": "./app/hooks",
            "@constants": "./app/constants",
            "@utils": "./app/utils",
            "@navigation": "./app/navigation",
            "@assets": "./assets", // Alias for the assets folder
            "@expo-monorepo/firebase": "./src/firebase", // Alias for local firebase source
            "@expo-monorepo/ui": "./src/ui" // Alias for local ui source
          },
          extensions: [
            ".ios.js",
            ".android.js",
            ".js",
            ".jsx",
            ".ts",
            ".tsx",
            ".json",
          ],
        },
      ],
      // NOTE: react-native-reanimated/plugin MUST be the last plugin listed
      "react-native-reanimated/plugin",
    ],
  };
};