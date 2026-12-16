import type { Feature } from '../../core/feature.ts';
import { viewerFeature } from './viewer-entry.ts';
import { promptFeature } from './prompts.ts';
import { sketchFeature } from './sketch.ts';

const features: readonly Feature[] = [viewerFeature, promptFeature, sketchFeature];
export default features;
