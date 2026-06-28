// data/countriesPatched.js
import { Country } from "country-state-city";

// Pull all countries from the library
const rawCountries = Country.getAllCountries();

// List of special patches: proper characters or names
const PATCHES = {
  AX: { name: "Åland Islands" },
  CD: { name: "Congo (Democratic Republic)" },
  CF: { name: "Central African Republic" },
  BJ: { name: "Bénin" },          // example with accent
  CI: { name: "Côte d’Ivoire" },  // example with accent
  // add more special characters as needed
};

// Apply patches
export const COUNTRIES = rawCountries.map(c => {
  if (PATCHES[c.isoCode]) {
    return { ...c, ...PATCHES[c.isoCode] };
  }
  return c;
});
