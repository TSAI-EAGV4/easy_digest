import type { Level } from './types';

export type PerformanceFeature = 'digest' | 'ask' | 'debate';
export type PerformanceProvider = 'openai' | 'anthropic';

export interface PerformanceCounts {
  views: number;
  reuses: number;
  model_requests: number;
  input_tokens: number;
  cached_input_tokens: number;
  cache_write_tokens: number;
  output_tokens: number;
}

export interface PerformanceRow extends PerformanceCounts {
  feature: PerformanceFeature;
  provider: PerformanceProvider;
  level: Level | null;
}

export type PerformanceRequest = { type: 'performanceStatus' } | { type: 'setPerformance'; enabled: boolean };
export interface PerformancePreference {
  enabled: boolean;
  available: boolean;
  consentRequired?: boolean;
}

export type PerformanceView = {
  type: 'performanceView';
  feature: PerformanceFeature;
  model: string;
  level: Level | null;
  reused: boolean;
};

export function validPerformanceLevel(feature: PerformanceFeature, level: unknown): boolean {
  return feature === 'digest' ? typeof level === 'number' && Number.isInteger(level) && level >= -2 && level <= 2
    : (feature === 'ask' || feature === 'debate') && level === null;
}
