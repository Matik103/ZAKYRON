/** The Atlas schema is applied. Set either variable to "false" to close that workflow. */
export function atlasGeographyEnabled() {
  return process.env.ATLAS_GEOGRAPHY_ENABLED !== "false";
}

export function atlasDeathReportingEnabled() {
  return process.env.ATLAS_DEATH_REPORTING_ENABLED !== "false";
}
