// WatermelonDB model classes use legacy decorators (@text, @field, @date, …)
// on definitely-assigned fields (`patientId!: string`).
//
// babel-preset-expo 57 already has first-class support for exactly this: when a
// file contains decorated class fields it runs @babel/plugin-proposal-decorators
// in { legacy: true } mode followed by the class-properties / private-methods /
// private-property-in-object transforms in { loose: true } mode, in that order.
// That is precisely the setup WatermelonDB documents.
//
// Do NOT re-add ['@babel/plugin-proposal-decorators', ...] as a top-level plugin
// here: top-level plugins run BEFORE the preset, so it would transform the
// decorated `foo!: string` fields without the loose class-properties companion
// the preset pairs with it, throwing at bundle time:
//   "Definitely assigned fields cannot be initialized here, but only in the
//    constructor" (src/db/models/*.ts)
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
  };
};
