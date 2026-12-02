import { HANZI, wordsWith } from './hanzi';
import type { HanziInfo, RadicalInfo } from './hanzi';
import { makeChoices } from './quiz';
import type { QuizQ } from './quiz';
import { shuffle } from './shuffle';

/** Câu hỏi luyện nhớ chữ Hán: 4 dạng trộn ngẫu nhiên, mỗi lượt tối đa `max` câu. */
export function hanziQuiz(chars: HanziInfo[], max = 15): QuizQ[] {
  const withHv = HANZI.filter((h) => h.hv);
  const qs: QuizQ[] = [];
  shuffle(chars).slice(0, max).forEach((h, i) => {
    const kinds: number[] = [1, 3];
    if (h.hv) kinds.push(0, 2);
    const k = kinds[Math.floor(Math.random() * kinds.length)];
    const memoKey = `h:${h.c}`;
    if (k === 0) {
      const c = makeChoices(h.hv, shuffle(withHv).slice(0, 12).map((x) => x.hv));
      qs.push({ id: `q${i}`, kind: 'Chữ → âm Hán Việt', prompt: h.c, big: true, speak: h.c, speakAfter: true, ...c, explain: `${h.c} (${h.py}): ${h.hv}, nghĩa là ${h.vi}.`, memoKey });
    } else if (k === 1) {
      const c = makeChoices(h.vi, shuffle(HANZI).slice(0, 12).map((x) => x.vi));
      qs.push({ id: `q${i}`, kind: 'Chữ → nghĩa', prompt: h.c, sub: h.py, big: true, speak: h.c, speakAfter: true, ...c, explain: h.hv ? `Âm Hán Việt: ${h.hv}.` : undefined, memoKey });
    } else if (k === 2) {
      const c = makeChoices(h.c, shuffle(withHv).slice(0, 12).map((x) => x.c));
      qs.push({ id: `q${i}`, kind: 'Âm Hán Việt → chữ', prompt: `${h.hv} · ${h.vi}`, speak: undefined, ...c, explain: `${h.c} (${h.py}).`, memoKey });
    } else {
      const c = makeChoices(h.py, shuffle(HANZI).slice(0, 14).map((x) => x.py));
      const w = wordsWith(h.c, 1)[0];
      qs.push({ id: `q${i}`, kind: 'Chữ → pinyin', prompt: h.c, big: true, speak: h.c, speakAfter: true, ...c, explain: w ? `Trong từ ${w.hanzi} (${w.pinyin}): ${w.meaning}.` : undefined, memoKey });
    }
  });
  return qs;
}

export function radicalQuiz(list: RadicalInfo[], max = 15): QuizQ[] {
  return shuffle(list).slice(0, max).map((r, i) => {
    if (i % 2 === 0) {
      const c = makeChoices(r.vi, list.map((x) => x.vi));
      return { id: `r${i}`, kind: 'Bộ thủ → nghĩa', prompt: r.c, sub: `${r.py} · ${r.hv}`, big: true, ...c, explain: `Ví dụ: ${r.examples.slice(0, 4).join(' ')}`, memoKey: `r:${r.c}` } as QuizQ;
    }
    const c = makeChoices(r.c, list.map((x) => x.c));
    return { id: `r${i}`, kind: 'Nghĩa → bộ thủ', prompt: `${r.vi} (${r.hv})`, ...c, explain: `${r.c} ${r.py}. Ví dụ: ${r.examples.slice(0, 4).join(' ')}`, memoKey: `r:${r.c}` } as QuizQ;
  });
}
