/**
 * Physical constants used throughout the course.
 *
 * Units follow semiconductor-textbook habit (Sze, Pierret): lengths in cm,
 * energies in eV, concentrations per cm³. Each constant says its unit.
 */

/** Elementary charge, C. */
export const Q = 1.602e-19;

/** Boltzmann constant, eV/K. */
export const K_B = 8.617e-5;

/** Boltzmann constant, J/K. */
export const K_B_JOULE = 1.381e-23;

/** Vacuum permittivity, F/cm. */
export const EPS_0 = 8.854e-14;

/** Product h·c expressed as eV·nm, so that E (eV) = HC_EV_NM / λ (nm). */
export const HC_EV_NM = 1240;

/** Room temperature used by every calculator, K. */
export const ROOM_TEMPERATURE = 300;

/** Thermal energy kT, eV. */
export const thermalEnergy = (kelvin: number) => K_B * kelvin;

/** Thermal voltage kT/q at 300 K, V (≈ 25,9 mV). */
export const V_T = thermalEnergy(ROOM_TEMPERATURE);

/** Converts degrees Celsius to kelvin. */
export const celsiusToKelvin = (celsius: number) => celsius + 273.15;
