// AI provider abstraction.
//
// The MVP always uses the deterministic fallback generators. When OPENAI_API_KEY
// or ANTHROPIC_API_KEY is configured, a real provider can be plugged in here
// (same AiProvider interface) – e.g. via the official openai/anthropic SDKs.
// All generated content is stored as editable drafts and never reaches a
// customer without admin review, regardless of provider.

import { fallbackProvider } from './fallback';
import type { AiProvider } from './types';

export function getAiProvider(): AiProvider {
  // Placeholders for future providers:
  // if (process.env.ANTHROPIC_API_KEY) return anthropicProvider;
  // if (process.env.OPENAI_API_KEY) return openAiProvider;
  return fallbackProvider;
}

export type { AiProvider } from './types';
