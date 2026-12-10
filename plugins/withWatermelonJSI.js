const { withMainApplication } = require('@expo/config-plugins');

const JSI_IMPORT = 'import com.nozbe.watermelondb.jsi.WatermelonDBJSIPackage';
const JSI_REGISTER = 'add(WatermelonDBJSIPackage())';
// Expo's SDK 57 MainApplication.kt template ships this exact line inside the
// `PackageList(this).packages.apply { ... }` block.
const ANCHOR = '// add(MyReactNativePackage())';

/**
 * Registers WatermelonDB's JSI package in the Kotlin MainApplication.
 *
 * Why this exists: @morrowdigital/watermelondb-expo-plugin (v2.3.3) wires up
 * settings.gradle / app build.gradle correctly and adds the JSI import, but its
 * registration step targets the pre-SDK-50 `getJSIModulePackage()` override,
 * which no longer exists in SDK 57's new-architecture template
 * (`ExpoReactHostFactory.getDefaultReactHost` + `PackageList(this).packages`).
 * Without registration the JSI adapter never installs at runtime.
 *
 * This plugin inserts the missing `add(WatermelonDBJSIPackage())` into the
 * `packages.apply {}` block and removes the now-unused `JSIModulePackage`
 * import the Morrow plugin leaves behind. It must run AFTER the Morrow plugin
 * (keep it last in the app.json `plugins` array).
 */
const withWatermelonJSI = (config) =>
  withMainApplication(config, (cfg) => {
    if (cfg.modResults.language !== 'kt') {
      throw new Error(
        `[withWatermelonJSI] expected a Kotlin MainApplication, got "${cfg.modResults.language}". ` +
          'This project targets Expo SDK 57 (Kotlin). Update this plugin if that changed.',
      );
    }

    let contents = cfg.modResults.contents;

    // 1. Ensure the JSI package import is present (Morrow adds it; be defensive
    //    in case its output format changes or this plugin runs on its own).
    if (!contents.includes(JSI_IMPORT)) {
      contents = contents.replace(/^(package .+\n)/m, `$1\n${JSI_IMPORT}\n`);
    }

    // 2. Drop the unused `JSIModulePackage` import Morrow adds — SDK 57 has no
    //    getJSIModulePackage hook, so it is never referenced. Unused imports are
    //    only a warning, but keep the file clean. No-op if absent.
    contents = contents.replace(
      /^import com\.facebook\.react\.bridge\.JSIModulePackage;?[ \t]*\r?\n/m,
      '',
    );

    // 3. Register the package inside PackageList(this).packages.apply { }.
    if (!contents.includes(JSI_REGISTER)) {
      if (!contents.includes(ANCHOR)) {
        throw new Error(
          "[withWatermelonJSI] couldn't find the `// add(MyReactNativePackage())` anchor in " +
            'MainApplication.kt. The Expo template changed — update the ANCHOR in this plugin.',
        );
      }
      contents = contents.replace(ANCHOR, `${ANCHOR}\n          ${JSI_REGISTER}`);
    }

    cfg.modResults.contents = contents;
    return cfg;
  });

module.exports = withWatermelonJSI;
