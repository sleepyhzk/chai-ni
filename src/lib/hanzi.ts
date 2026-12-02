import { HANZI_ROWS } from '@/data/hanziData';
import { INITIAL_VOCAB } from '@/data/vocabData';
import { RADICALS } from '@/data/radicals';
import type { VocabItem } from './types';

export interface HanziInfo {
  c: string;
  py: string;
  /** Âm Hán Việt; chuỗi rỗng nếu không có âm thông dụng (trợ từ, chữ phiên âm). */
  hv: string;
  vi: string;
  hsk: '1' | '2' | '3' | 'extra';
}

export const HANZI: HanziInfo[] = HANZI_ROWS.map(([c, py, hv, vi, hsk]) => ({ c, py, hv, vi, hsk: hsk as HanziInfo['hsk'] }));
export const HANZI_MAP = new Map<string, HanziInfo>(HANZI.map((h) => [h.c, h]));

export const isHan = (ch: string) => /[\u4e00-\u9fff]/.test(ch);

/** Mỗi bài Hán tự gồm tối đa 20 chữ, chia theo cấp HSK nơi chữ xuất hiện lần đầu. */
export const HANZI_LESSON_SIZE = 20;

export interface HanziLesson {
  n: number;
  hsk: HanziInfo['hsk'];
  label: string;
  chars: HanziInfo[];
}

const HSK_LABEL: Record<HanziInfo['hsk'], string> = { '1': 'HSK 1', '2': 'HSK 2', '3': 'HSK 3', extra: 'Bổ sung' };
export const hskLabel = (k: HanziInfo['hsk']) => HSK_LABEL[k];

export const HANZI_LESSONS: HanziLesson[] = (() => {
  const out: HanziLesson[] = [];
  for (const k of ['1', '2', '3', 'extra'] as const) {
    const list = HANZI.filter((h) => h.hsk === k);
    for (let i = 0; i < list.length; i += HANZI_LESSON_SIZE) {
      out.push({ n: out.length + 1, hsk: k, label: HSK_LABEL[k], chars: list.slice(i, i + HANZI_LESSON_SIZE) });
    }
  }
  return out;
})();

const wordsByChar = new Map<string, VocabItem[]>();
for (const w of INITIAL_VOCAB) {
  for (const ch of new Set(w.hanzi)) {
    if (!isHan(ch)) continue;
    const arr = wordsByChar.get(ch) ?? [];
    arr.push(w);
    wordsByChar.set(ch, arr);
  }
}

/** Từ vựng chứa chữ này, ưu tiên từ ngắn và cấp thấp. */
export function wordsWith(c: string, limit = 6): VocabItem[] {
  const list = [...(wordsByChar.get(c) ?? [])].sort((a, b) => {
    const ra = a.hsk === 'extra' ? 4 : a.hsk;
    const rb = b.hsk === 'extra' ? 4 : b.hsk;
    return ra - rb || a.hanzi.length - b.hanzi.length;
  });
  return list.slice(0, limit);
}

/** Âm Hán Việt của cả từ, vd 学习 -> "học tập". Bỏ qua chữ không có âm Hán Việt. */
export function wordHanViet(hanzi: string): string {
  return [...hanzi]
    .map((ch) => HANZI_MAP.get(ch)?.hv ?? '')
    .filter(Boolean)
    .join(' ');
}

/** Tách từ thành từng chữ kèm thông tin. */
export function breakdown(hanzi: string): HanziInfo[] {
  return [...hanzi].map((ch) => HANZI_MAP.get(ch)).filter((x): x is HanziInfo => !!x);
}

export interface RadicalInfo {
  c: string;
  variant: string;
  py: string;
  hv: string;
  vi: string;
  strokes: number;
  examples: string[];
}
export const RADICAL_LIST: RadicalInfo[] = RADICALS.map(([c, variant, py, hv, vi, strokes, ex]) => ({
  c,
  variant,
  py,
  hv,
  vi,
  strokes,
  examples: [...ex],
}));
export const RADICAL_MAP = new Map(RADICAL_LIST.map((r) => [r.c, r]));
