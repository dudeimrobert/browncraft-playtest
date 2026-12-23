import {fieldFlags} from './field-art-flags.js';
// A’jol north grove art study. Coordinates are in the existing level grid.
// Uneven groups of tall back trees, middle canopies, and staggered saplings.
// [column, row, variant, height, heading in degrees, horizontal scale]
export const GROVE_DENSITY_TREES = [
  // Wet west bank: leave a window between the canopy and the Pootal lantern.
  [6.95,4.55,1,8.9,18,.91], [8.55,5.55,2,6.5,138,.81],
  [10.2,4.35,4,9.45,332,.88], [11.3,6.45,5,7.2,214,.86],
  [13.05,6.84,0,6.15,24,.78], [9.65,7.35,4,5.0,72,.83],
  [7.45,8.37,2,5.8,247,.86], [5.5,6.6,3,4.6,38,.80],
  [10.3,10.75,5,6.1,310,.88], [12.32,11.63,2,4.2,143,.76],
  // Behind the portal flanks, never across the central sightline.
  [11.75,.9,4,8.45,50,.88], [8.1,2.5,0,7.35,102,.86],
  [19.78,1.57,4,9.8,298,.86], [22.55,1.72,1,9.05,218,.88],
  // Warm east bank: canopies step down toward the clearing.
  [20.83,3.35,0,7.55,166,.85], [22.55,4.54,5,6.85,15,.83],
  [23.75,6.23,4,9.15,194,.87], [25.65,6.4,2,6.2,42,.84],
  [28.3,6.28,0,8.1,314,.86], [21.65,7.8,4,5.6,245,.82],
  [24.3,9.12,3,5.05,122,.77], [26.45,8.86,5,7.4,224,.86],
  [28.55,10.1,4,7.1,87,.82], [31,9.3,2,5.3,137,.8],
];
// Dry margins and root pockets, deliberately offset from the main footpath.
export const GROVE_DENSITY_CLUMPS = [
  [14.58,6.7,-1], [14.45,7.9,-1], [14.12,9.25,-1], [14.45,11.15,-1],
  [14.45,12.95,-1], [14.92,14.12,-1],
  [19.62,6.78,1], [19.8,8.0,1], [20.25,9.55,1], [19.7,11.1,1],
  [19.75,12.85,1], [19.0,14.2,1],
];
export function wantsPaperDensity() {
  return fieldFlags().get('paperDensity') === 'grove';
}
