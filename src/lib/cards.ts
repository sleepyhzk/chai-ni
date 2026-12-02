import { INITIAL_VOCAB } from '@/data/vocabData';
import { CONVERSATION_SENTENCES } from '@/data/conversationData';
import { GRAMMAR } from '@/data/grammarData';
import { DIALOGUE_UNITS, PASSAGE_UNITS } from '@/data/shadowData';
import { vocabKey, speechText } from './vocabKey';
import { HANZI_MAP, RADICAL_MAP, wordHanViet } from './hanzi';
import { INITIAL_GROUPS, FINAL_GROUPS } from '@/data/pinyinData';
import type { VocabItem } from './types';

/**
 * Mọi thứ có thể ★ / ôn bằng flashcard đều quy về một "thẻ" thống nhất.
 * Khóa (key) dùng chung cho ★ (useStarred) và tiến độ SRS (useSrsProgress):
 *  - từ vựng: khóa cũ của từ (giữ nguyên dữ liệu đã lưu)
 *  - c:<id> câu giao tiếp · h:<chữ> chữ Hán · r:<bộ> bộ thủ · g:<bài> ngữ pháp · s:<bài>:<câu> câu Shadowing
 */
export type CardKind = 'vocab' | 'conv' | 'hanzi' | 'radical' | 'gram' | 'shadow' | 'pinyin';

export interface CardItem {
  key: string;
  kind: CardKind;
  front: string;
  pinyin: string;
  back: string;
  extra?: string;
  speak: string;
  /** Có thể luyện gõ pinyin (có đáp án pinyin) */
  typeable: boolean;
  /** Thẻ hiển thị chữ dài (câu) thay vì một chữ lớn */
  long?: boolean;
}

export const KIND_LABEL: Record<CardKind, string> = {
  vocab: 'Từ vựng',
  conv: 'Giao tiếp',
  hanzi: 'Hán tự',
  radical: 'Bộ thủ',
  gram: 'Ngữ pháp',
  shadow: 'Shadowing',
  pinyin: 'Pinyin',
};

export const vocabCard = (w: VocabItem): CardItem => ({
  key: vocabKey(w),
  kind: 'vocab',
  front: w.hanzi,
  pinyin: w.pinyin,
  back: w.meaning,
  extra: wordHanViet(w.hanzi) ? `Hán Việt: ${wordHanViet(w.hanzi)}` : undefined,
  speak: speechText(w),
  typeable: true,
});

export const convCard = (e: (typeof CONVERSATION_SENTENCES)[number]): CardItem => ({
  key: `c:${e.id}`,
  kind: 'conv',
  front: e.chinese,
  pinyin: e.pinyin,
  back: e.vietnamese,
  speak: e.chinese,
  typeable: true,
  long: true,
});

export const hanziCard = (c: string): CardItem | undefined => {
  const h = HANZI_MAP.get(c);
  if (!h) return undefined;
  return {
    key: `h:${c}`,
    kind: 'hanzi',
    front: c,
    pinyin: h.py,
    back: h.vi,
    extra: h.hv ? `Hán Việt: ${h.hv}` : undefined,
    speak: c,
    typeable: true,
  };
};

export const radicalCard = (c: string): CardItem | undefined => {
  const r = RADICAL_MAP.get(c);
  if (!r) return undefined;
  return {
    key: `r:${c}`,
    kind: 'radical',
    front: c,
    pinyin: r.py,
    back: r.vi,
    extra: `Hán Việt: ${r.hv}${r.variant ? ` · dạng viết: ${r.variant}` : ''}`,
    speak: c,
    typeable: true,
  };
};

export const gramCard = (n: number): CardItem | undefined => {
  const g = GRAMMAR.find((x) => x.n === n);
  if (!g) return undefined;
  const [zh, py, vi] = g.ex[0];
  return {
    key: `g:${n}`,
    kind: 'gram',
    front: g.pattern,
    pinyin: py.split('|').join(' '),
    back: g.title,
    extra: `${zh.split('|').join('')} · ${vi}`,
    speak: zh.split('|').join(''),
    typeable: false,
    long: true,
  };
};

const soundIndex = new Map<string, CardItem>();
for (const g of [...INITIAL_GROUPS, ...FINAL_GROUPS]) {
  for (const [sym, hz, py, vi, tip] of g.rows) {
    soundIndex.set(`p:${sym}`, { key: `p:${sym}`, kind: 'pinyin', front: sym, pinyin: py, back: tip, extra: `Ví dụ: ${hz} ${py} (${vi})`, speak: hz, typeable: false });
  }
}
export const soundCard = (sym: string) => soundIndex.get(`p:${sym}`);
export const ALL_SOUND_CARDS = (groups: typeof INITIAL_GROUPS) => groups.flatMap((g) => g.rows.map((r) => soundIndex.get(`p:${r[0]}`)!));

const shadowIndex = new Map<string, CardItem>();
for (const u of [...DIALOGUE_UNITS, ...PASSAGE_UNITS]) {
  u.lines.forEach((l, i) => {
    shadowIndex.set(`s:${u.id}:${i}`, {
      key: `s:${u.id}:${i}`,
      kind: 'shadow',
      front: l.zh,
      pinyin: l.py,
      back: l.vi,
      speak: l.zh,
      typeable: true,
      long: true,
    });
  });
}
export const shadowCard = (unitId: string, i: number) => shadowIndex.get(`s:${unitId}:${i}`);

const vocabIndex = new Map<string, VocabItem>();
for (const w of INITIAL_VOCAB) vocabIndex.set(vocabKey(w), w);
const convIndex = new Map(CONVERSATION_SENTENCES.map((e) => [e.id, e]));

/** Khóa ★/SRS không phải từ vựng thường có dạng "x:...". */
export const isVocabStarKey = (k: string) => !/^[a-z]:/.test(k);

export function cardFromKey(key: string): CardItem | undefined {
  if (isVocabStarKey(key)) {
    const w = vocabIndex.get(key);
    return w ? vocabCard(w) : undefined;
  }
  const [t, ...rest] = key.split(':');
  const id = rest.join(':');
  switch (t) {
    case 'c': {
      const e = convIndex.get(Number(id));
      return e ? convCard(e) : undefined;
    }
    case 'h': return hanziCard(id);
    case 'r': return radicalCard(id);
    case 'g': return gramCard(Number(id));
    case 's': return shadowIndex.get(key);
    case 'p': return soundIndex.get(key);
    default: return undefined;
  }
}

export const ALL_CONV_CARDS: CardItem[] = CONVERSATION_SENTENCES.map(convCard);
