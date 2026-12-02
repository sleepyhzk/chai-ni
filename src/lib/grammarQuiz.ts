import { GRAMMAR } from '@/data/grammarData';
import type { GrammarLesson } from '@/data/grammarData';
import { makeChoices } from './quiz';
import type { QuizQ } from './quiz';
import { shuffle } from './shuffle';

export const sentenceOf = (seg: string) => seg.split('|').join('');

/** Câu hỏi luyện nhớ ngữ pháp: mẫu → tên bài, câu ví dụ → mẫu, nghĩa → câu tiếng Trung. */
export function grammarQuiz(lessons: GrammarLesson[], max = 12): QuizQ[] {
  const qs: QuizQ[] = [];
  const pool = GRAMMAR;
  const picks = shuffle(lessons).slice(0, max);
  picks.forEach((g, i) => {
    const k = i % 3;
    const memoKey = `g:${g.n}`;
    const [seg, , vi] = g.ex[Math.floor(Math.random() * g.ex.length)];
    if (k === 0) {
      const c = makeChoices(g.title, pool.map((x) => x.title));
      qs.push({ id: `g${i}`, kind: 'Mẫu câu → tên cấu trúc', prompt: g.pattern, ...c, explain: g.explain[0], memoKey });
    } else if (k === 1) {
      const c = makeChoices(g.pattern, pool.map((x) => x.pattern));
      qs.push({ id: `g${i}`, kind: 'Câu ví dụ → mẫu câu', prompt: sentenceOf(seg), sub: vi, speak: sentenceOf(seg), ...c, explain: `${g.title}: ${g.explain[0]}`, memoKey });
    } else {
      // chọn câu Hán đúng cho nghĩa tiếng Việt; gây nhiễu bằng câu ví dụ của bài khác
      const others = pool.filter((x) => x.n !== g.n).flatMap((x) => x.ex.map((e) => sentenceOf(e[0])));
      const c = makeChoices(sentenceOf(seg), others);
      qs.push({ id: `g${i}`, kind: 'Nghĩa → câu tiếng Trung', prompt: vi, ...c, explain: `${g.title} (${g.pattern})`, memoKey });
    }
  });
  return qs;
}
