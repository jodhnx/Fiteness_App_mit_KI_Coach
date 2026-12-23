/**
 * Canonical unit conversions. Stored metric values stay unchanged.
 * Run: npx tsx scripts/test-units.ts
 */
import {
  cmToFeetInches,
  kcalToKj,
  kgToLb,
  kmToMiles,
  lbToKg,
} from "../src/lib/units";

function assert(condition: unknown, message: string) {
  if (!condition) throw new Error(message);
}

assert(Math.abs(kgToLb(78) - 171.9605645) < 0.001, "78 kg to lb");
assert(Math.abs(lbToKg(kgToLb(78)) - 78) < 1e-10, "round trip kg");
const height = cmToFeetInches(182);
assert(height.feet === 5 && Math.abs(height.inches - 11.6535) < 0.01, "182 cm to ft/in");
assert(Math.abs(kmToMiles(10) - 6.21371) < 0.001, "10 km to mi");
assert(kcalToKj(2000) === 8368, "2000 kcal to kJ");
console.log("unit conversion tests passed");
