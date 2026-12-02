import { useState } from 'react';
import { PageHeader, BackBar, Tabs, card, muted, btnPrimary } from '@/components/Ui';
import { QuizRunner } from '@/components/QuizRunner';
import { INITIAL_VOCAB, VOCAB_BY_LEVEL } from '@/data/vocabData';
import { TOPICS, topicOf } from '@/data/vocabTopics';
import { GRAMMAR } from '@/data/grammarData';
import { HANZI } from '@/lib/hanzi';
import { vocabQuiz } from '@/lib/vocabQuiz';
import { hanziQuiz } from '@/lib/hanziQuiz';
import { grammarQuiz } from '@/lib/grammarQuiz';
import { shuffle } from '@/lib/shuffle';
import { recordTestScore, loadTestScores } from '@/lib/store';
import type { QuizQ } from '@/lib/quiz';

type Tab = 'vocab' | 'topic' | 'hanzi' | 'grammar' | 'mix';
interface Def { id: string; title: string; sub: string; make: () => QuizQ[] }

const HSKS = [{ k: 1 as const, l: 'HSK 1' }, { k: 2 as const, l: 'HSK 2' }, { k: 3 as const, l: 'HSK 3' }, { k: 'extra' as const, l: 'Bổ sung' }];

const DEFS: Record<Tab, Def[]> = {
  vocab: HSKS.map(({ k, l }) => ({ id: `v-${k}`, title: `Từ vựng ${l}`, sub: '20 câu: nghĩa, chữ, pinyin, nghe, Hán Việt', make: () => vocabQuiz(VOCAB_BY_LEVEL[k], 20) })),
  topic: TOPICS.map((t) => ({ id: `t-${t.key}`, title: t.label, sub: '15 câu từ vựng theo chủ đề', make: () => vocabQuiz(INITIAL_VOCAB.filter((w) => topicOf(w) === t.key), 15) })),
  hanzi: HSKS.map(({ k, l }) => ({ id: `h-${k}`, title: `Hán tự ${l}`, sub: '20 câu: Hán Việt, nghĩa, pinyin', make: () => hanziQuiz(HANZI.filter((h) => h.hsk === String(k)), 20) })),
  grammar: [1, 2, 3].map((n) => ({ id: `g-${n}`, title: `Ngữ pháp HSK ${n}`, sub: '12 câu: mẫu câu, ví dụ, dịch', make: () => grammarQuiz(GRAMMAR.filter((g) => g.hsk === n), 12) })),
  mix: [
    { id: 'mix-1', title: 'Tổng hợp HSK 1', sub: '40 câu: từ vựng, Hán tự, ngữ pháp', make: () => shuffle([...vocabQuiz(VOCAB_BY_LEVEL[1], 24), ...hanziQuiz(HANZI.filter((h) => h.hsk === '1'), 8), ...grammarQuiz(GRAMMAR.filter((g) => g.hsk === 1), 8)]) },
    { id: 'mix-2', title: 'Tổng hợp HSK 1–2', sub: '40 câu', make: () => shuffle([...vocabQuiz([...VOCAB_BY_LEVEL[1], ...VOCAB_BY_LEVEL[2]], 24), ...hanziQuiz(HANZI.filter((h) => h.hsk === '1' || h.hsk === '2'), 8), ...grammarQuiz(GRAMMAR.filter((g) => g.hsk <= 2), 8)]) },
    { id: 'mix-3', title: 'Tổng hợp HSK 1–3', sub: '40 câu', make: () => shuffle([...vocabQuiz(INITIAL_VOCAB, 24), ...hanziQuiz(HANZI, 8), ...grammarQuiz(GRAMMAR, 8)]) },
  ],
};

export function TestsView() {
  const [tab, setTab] = useState<Tab>('vocab');
  const [run, setRun] = useState<Def | null>(null);
  const [scores, setScores] = useState(loadTestScores);

  if (run)
    return (
      <div className="space-y-5">
        <BackBar onBack={() => setRun(null)} label="Danh sách bài kiểm tra" />
        <PageHeader kicker="試験" title={run.title} sub="Đạt từ 80%. Câu hỏi được trộn ngẫu nhiên mỗi lần làm." />
        <QuizRunner title={run.title} questions={run.make()} regenerate={run.make} onExit={() => setRun(null)} exitLabel="Về danh sách" onFinish={(s, t) => setScores(recordTestScore(run.id, s, t))} />
      </div>
    );

  const defs = DEFS[tab];
  return (
    <div className="space-y-6">
      <PageHeader index="10" kicker="試験" title="Kiểm tra" sub="Làm bài theo cấp HSK, chủ đề, Hán tự hoặc ngữ pháp. Sau mỗi bài có giải thích câu sai và có thể đưa vào Ghi nhớ. Điểm cao nhất được lưu lại." />
      <Tabs value={tab} onChange={setTab} items={[{ key: 'vocab', label: 'Từ vựng theo cấp' }, { key: 'topic', label: 'Từ vựng theo chủ đề' }, { key: 'hanzi', label: 'Hán tự' }, { key: 'grammar', label: 'Ngữ pháp' }, { key: 'mix', label: 'Tổng hợp' }]} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {defs.map((d) => {
          const s = scores[d.id];
          const pct = s ? Math.round((s.best / Math.max(1, s.total)) * 100) : null;
          return (
            <button key={d.id} onClick={() => setRun(d)} className={`${card} text-left transition-all hover:-translate-y-0.5 hover:border-primary-400 hover:shadow-md`}>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-bold text-gray-900 dark:text-gray-100">{d.title}</h3>
                {pct !== null && <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${pct >= 80 ? 'bg-success-100 text-success-700 dark:bg-success-950/40 dark:text-success-400' : 'bg-accent-100 text-accent-700 dark:bg-accent-950/40 dark:text-accent-400'}`}>{pct}%</span>}
              </div>
              <p className={`mt-1 text-sm ${muted}`}>{d.sub}</p>
              <div className={`mt-2 text-xs ${muted}`}>{s ? `Điểm cao nhất: ${s.best}/${s.total}` : 'Chưa làm'}</div>
            </button>
          );
        })}
      </div>
      <button className={btnPrimary} onClick={() => setRun(DEFS.mix[2])}>Làm bài tổng hợp HSK 1–3</button>
    </div>
  );
}
