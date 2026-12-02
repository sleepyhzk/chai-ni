import { useState } from 'react';
import { PageHeader, BackBar, Tabs, card, muted, btnPrimary, btnGhost, StarBtn } from '@/components/Ui';
import { Sentence } from '@/components/Sentence';
import { QuizRunner } from '@/components/QuizRunner';
import { ArrangeRunner } from '@/components/ArrangeRunner';
import type { ArrangeItem } from '@/components/ArrangeRunner';
import { useStarred } from '@/hooks/useStarred';
import { GRAMMAR } from '@/data/grammarData';
import type { GrammarLesson } from '@/data/grammarData';
import { grammarQuiz } from '@/lib/grammarQuiz';

type Level = 'all' | '1' | '2' | '3';
type Mode = { kind: 'list' } | { kind: 'lesson'; n: number; sub?: 'quiz' | 'arrange' } | { kind: 'review'; lessons: GrammarLesson[]; title: string };

export function GrammarView() {
  const [level, setLevel] = useState<Level>('all');
  const [mode, setMode] = useState<Mode>({ kind: 'list' });
  const [hideVi, setHideVi] = useState(false);
  const { starred, toggle } = useStarred();
  const list = level === 'all' ? GRAMMAR : GRAMMAR.filter((g) => String(g.hsk) === level);
  const toList = () => setMode({ kind: 'list' });

  if (mode.kind === 'review')
    return (<div className="space-y-5"><BackBar onBack={toList} label="Danh sách" /><PageHeader kicker="復習" title={mode.title} /><QuizRunner title={mode.title} questions={grammarQuiz(mode.lessons)} regenerate={() => grammarQuiz(mode.lessons)} onExit={toList} exitLabel="Về danh sách" /></div>);

  if (mode.kind === 'lesson') {
    const g = GRAMMAR.find((x) => x.n === mode.n)!;
    const back = () => setMode({ kind: 'lesson', n: g.n });
    if (mode.sub === 'quiz')
      return (<div className="space-y-5"><BackBar onBack={back} label={`Bài ${g.n}`} /><QuizRunner title={`Luyện nhớ · ${g.title}`} questions={grammarQuiz([g, g, g])} regenerate={() => grammarQuiz([g, g, g])} onExit={back} exitLabel="Về bài học" passPct={0.7} /></div>);
    if (mode.sub === 'arrange') {
      const items: ArrangeItem[] = g.ex.map((e, i) => ({ id: `${g.n}-${i}`, vi: e[2], tokens: e[0].split('|'), py: e[1].split('|').join(' ') }));
      return (<div className="space-y-5"><BackBar onBack={back} label={`Bài ${g.n}`} /><PageHeader kicker="並べ替え" title={`Ghép câu · ${g.title}`} /><ArrangeRunner items={items} onExit={back} exitLabel="Về bài học" /></div>);
    }
    return (
      <div className="space-y-5">
        <BackBar onBack={toList} label="Danh sách ngữ pháp" right={<StarBtn on={starred.has(`g:${g.n}`)} onClick={() => toggle(`g:${g.n}`)} />} />
        <PageHeader kicker={`HSK ${g.hsk} · Bài ${g.n}`} title={g.title} />
        <div className={`${card} space-y-3`}>
          <div className="rounded-xl bg-primary-50 px-4 py-3 font-hanzi text-xl font-bold text-primary-800 dark:bg-primary-950/30 dark:text-primary-300">{g.pattern}</div>
          {g.explain.map((t, i) => <p key={i} className="text-sm text-gray-700 dark:text-gray-300">{t}</p>)}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={btnPrimary} onClick={() => setMode({ kind: 'lesson', n: g.n, sub: 'quiz' })}>🧠 Luyện nhớ</button>
          <button className={btnGhost} onClick={() => setMode({ kind: 'lesson', n: g.n, sub: 'arrange' })}>🧩 Ghép câu</button>
          <button className={btnGhost} onClick={() => setHideVi(!hideVi)}>{hideVi ? 'Hiện nghĩa' : 'Ẩn nghĩa'}</button>
        </div>
        <div className="space-y-2">
          {g.ex.map((e, i) => (
            <Sentence key={i} zh={e[0].split('|').join('')} py={e[1].split('|').join(' ')} vi={e[2]} tokens={e[0].split('|')} tokenPy={e[1].split('|')} hideVi={hideVi} large />
          ))}
        </div>
        <div className="flex justify-between">
          {g.n > 1 ? <button className={btnGhost} onClick={() => setMode({ kind: 'lesson', n: g.n - 1 })}>‹ Bài trước</button> : <span />}
          {g.n < GRAMMAR.length && <button className={btnGhost} onClick={() => setMode({ kind: 'lesson', n: g.n + 1 })}>Bài sau ›</button>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader index="06" kicker="文法" title="Ngữ pháp" sub={`${GRAMMAR.length} cấu trúc từ HSK 1 đến HSK 3, mỗi bài có giải thích, ví dụ có pinyin, phân tích từng từ, bài ghép câu và luyện nhớ.`} />
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={level} onChange={setLevel} items={[{ key: 'all', label: 'Tất cả', count: GRAMMAR.length }, { key: '1', label: 'HSK 1', count: GRAMMAR.filter((g) => g.hsk === 1).length }, { key: '2', label: 'HSK 2', count: GRAMMAR.filter((g) => g.hsk === 2).length }, { key: '3', label: 'HSK 3', count: GRAMMAR.filter((g) => g.hsk === 3).length }]} />
        <button className={btnPrimary} onClick={() => setMode({ kind: 'review', lessons: list, title: level === 'all' ? 'Ôn ngữ pháp · tất cả' : `Ôn ngữ pháp · HSK ${level}` })}>🧠 Ôn {level === 'all' ? 'tất cả' : `HSK ${level}`}</button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {list.map((g) => (
          <button key={g.n} onClick={() => setMode({ kind: 'lesson', n: g.n })} className={`${card} text-left transition-all hover:-translate-y-0.5 hover:border-primary-400 hover:shadow-md`}>
            <div className="flex items-center justify-between text-xs font-semibold text-primary-600 dark:text-primary-400"><span>Bài {g.n} · HSK {g.hsk}</span>{starred.has(`g:${g.n}`) && <span className="text-accent-500">★</span>}</div>
            <h3 className="mt-1 font-bold text-gray-900 dark:text-gray-100">{g.title}</h3>
            <div className={`mt-1 font-hanzi text-sm ${muted}`}>{g.pattern}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
