import type { Feature } from '../../core/feature.ts';
import {
  boldColors,
  composerDisclaimer,
  proseFont,
  selectionContrast,
  sentMessageColor,
} from './appearance.ts';
import formulaFont from './formula-font.ts';
import lock from './lock.ts';
import timer from './timer.ts';

const reading: readonly Feature[] = [
  lock,
  timer,
  sentMessageColor,
  boldColors,
  selectionContrast,
  proseFont,
  formulaFont,
  composerDisclaimer,
];
export default reading;
