import { INITIAL_VOCAB } from '@/data/vocabData';
import { wordHanViet } from './hanzi';
import type { VocabItem } from './types';

const byHanzi = new Map<string, VocabItem>();
for (const w of INITIAL_VOCAB) if (!byHanzi.has(w.hanzi)) byHanzi.set(w.hanzi, w);

export const stripPunct = (s: string) => s.replace(/[，。！？、；：“”‘’（）《》…—～·,.!?;:()\s]/g, '');

export function lookupWord(token: string): VocabItem | undefined {
  return byHanzi.get(stripPunct(token));
}

export function hvOf(token: string): string {
  return wordHanViet(stripPunct(token));
}
