import { INITIAL_VOCAB } from '@/data/vocabData';
import type { VocabItem } from './types';
import { vocabKey } from './vocabKey';
import { wordHanViet } from './hanzi';
import { makeChoices } from './quiz';
import type { QuizQ } from './quiz';
import { shuffle } from './shuffle';

const near = (w: VocabItem, pool: VocabItem[]) =>
  shuffle(pool.filter((x) => x.id !== w.id && x.hanzi.length === w.hanzi.length)).slice(0, 12);

/** Câu hỏi từ vựng: nhiều dạng trộn nhau (nghĩa, chữ, pinyin, nghe, Hán Việt). */
export function vocabQuiz(words: VocabItem[], n = 20, pool: VocabItem[] = INITIAL_VOCAB): QuizQ[] {
  return shuffle(words).slice(0, n).map((w, i) => {
    const hv = wordHanViet(w.hanzi);
    const kinds = [0, 1, 2, 3];
    if (hv && w.hanzi.length > 1) kinds.push(4);
    const k = kinds[i % kinds.length === 0 ? Math.floor(Math.random() * kinds.length) : i % kinds.length];
    const memoKey = vocabKey(w);
    const explain = `${w.hanzi} (${w.pinyin}): ${w.meaning}${hv ? ` · Hán Việt: ${hv}` : ''}`;
    const sp = w.speak ?? w.hanzi;
    if (k === 0) {
      const c = makeChoices(w.meaning, near(w, pool).map((x) => x.meaning));
      return { id: `v${i}`, kind: 'Chữ Hán → nghĩa', prompt: w.hanzi, big: w.hanzi.length <= 2, speak: sp, speakAfter: true, ...c, explain, memoKey };
    }
    if (k === 1) {
      const c = makeChoices(w.hanzi, near(w, pool).map((x) => x.hanzi));
      return { id: `v${i}`, kind: 'Nghĩa → chữ Hán', prompt: w.meaning, ...c, explain, memoKey };
    }
    if (k === 2) {
      const c = makeChoices(w.pinyin, near(w, pool).map((x) => x.pinyin));
      return { id: `v${i}`, kind: 'Chữ Hán → pinyin', prompt: w.hanzi, big: w.hanzi.length <= 2, speak: sp, speakAfter: true, ...c, explain, memoKey };
    }
    if (k === 3) {
      const c = makeChoices(w.hanzi, near(w, pool).map((x) => x.hanzi));
      return { id: `v${i}`, kind: 'Nghe → chữ Hán', prompt: '🔊 Bạn vừa nghe từ nào?', speak: sp, ...c, explain, memoKey };
    }
    const c = makeChoices(w.hanzi, near(w, pool).map((x) => x.hanzi));
    return { id: `v${i}`, kind: 'Âm Hán Việt → từ', prompt: hv, sub: w.meaning, ...c, explain, memoKey };
  });
}
