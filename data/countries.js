// data/countries.js
// Master file combining all country parts

import { COUNTRIES_PART1 } from "./countries1";
import { COUNTRIES_PART2 } from "./countries2";
import { COUNTRIES_PART3 } from "./countries3";
import { COUNTRIES_PART4 } from "./countries4";
import { COUNTRIES_PART5 } from "./countries5";

// Combine all country parts into a single array
export const COUNTRY_CODES = [
  ...COUNTRIES_PART1,
  ...COUNTRIES_PART2,
  ...COUNTRIES_PART3,
  ...COUNTRIES_PART4,
  ...COUNTRIES_PART5,
];

// Export just code + name for dropdowns
export const COUNTRIES = COUNTRY_CODES.map(({ code, name }) => ({ code, name }));
