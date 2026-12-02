import { useMemo, useState } from 'react';
import { PageHeader, BackBar, Tabs, card, muted, btnPrimary, btnGhost, SpeakBtn, StarBtn, TonePinyin } from '@/components/Ui';
import { GenericFlashcards } from '@/components/GenericFlashcards';
import { TypeRunner } from '@/components/TypeRunner';
import { QuizRunner } from '@/components/QuizRunner';
import { useStarred } from '@/hooks/useStarred';
import { useSrsProgress } from '@/hooks/useSrsProgress';
import { cardFromKey, KIND_LABEL, ALL_CONV_CARDS } from '@/lib/cards';
import type { CardItem, CardKind } from '@/lib/cards';
import { INITIAL_VOCAB } from '@/data/vocabData';
import { GRAMMAR } from '@/data/grammarData';
import { HANZI, RADICAL_LIST } from '@/lib/hanzi';
import { makeChoices } from '@/lib/quiz';
import type { QuizQ } from '@/lib/quiz';
import { shuffle } from '@/lib/shuffle';
import { normalize } from '@/lib/vocabSearch';

type Tab = 'star' | 'hard' | 'good';
type Mode = 'list' | 'cards' | 'type' | 'quiz';

const POOL: Partial<Record<CardKind, () => string[]>> = {
  vocab: () => INITIAL_VOCAB.map((w) => w.meaning),
  conv: () => ALL_CONV_CARDS.map((c) => c.back),
  shadow: () => ALL_CONV_CARDS.map((c) => c.back),
  hanzi: () => HANZI.map((h) => h.vi),
  radical: () => RADICAL_LIST.map((r) => r.vi),
  gram: () => GRAMMAR.map((g) => g.title),
};

function cardQuiz(cards: CardItem[], max = 15): QuizQ[] {
  return shuffle(cards).slice(0, max).map((c, i) => {
    const pool = shuffle((POOL[c.kind] ?? POOL.vocab!)()).slice(0, 30);
    const ch = makeChoices(c.back, pool);
    return {
      id: `m${i}`,
      kind: `${KIND_LABEL[c.kind]} → nghĩa`,
      prompt: c.front,
      sub: c.kind === 'gram' ? undefined : c.pinyin,
      big: !c.long,
      speak: c.kind === 'gram' ? undefined : c.speak,
      speakAfter: true,
      ...ch,
      explain: c.extra,
      memoKey: c.key,
    };
  });
}

export function MemoView() {
  const { starred, toggle } = useStarred();
  const { progressMap } = useSrsProgress();
  const [tab, setTab] = useState<Tab>('star');
  const [mode, setMode] = useState<Mode>('list');
  const [kind, setKind] = useState<'all' | CardKind>('all');
  const [q, setQ] = useState('');

  const all = useMemo(() => {
    const keys =
      tab === 'star' ? [...starred]
      : Object.keys(progressMap).filter((k) => (tab === 'hard' ? progressMap[k].lastQuality === 'hard' : progressMap[k].lastQuality !== 'hard'));
    return keys.map(cardFromKey).filter((c): c is CardItem => !!c);
  }, [tab, starred, progressMap]);

  const counts = useMemo(() => {
    const m: Partial<Record<CardKind, number>> = {};
    for (const c of all) m[c.kind] = (m[c.kind] ?? 0) + 1;
    return m;
  }, [all]);

  const cards = useMemo(() => {
    const n = normalize(q);
    return all.filter((c) => (kind === 'all' || c.kind === kind) && (!n || c.front.includes(q.trim()) || normalize(c.pinyin).includes(n) || normalize(c.back).includes(n)));
  }, [all, kind, q]);

  const counter = (t: Tab) => (t === 'star' ? starred.size : Object.values(progressMap).filter((s) => (t === 'hard' ? s.lastQuality === 'hard' : s.lastQuality !== 'hard')).length);
  const exit = () => setMode('list');

  if (mode === 'cards') return (<div className="space-y-5"><BackBar onBack={exit} label="Ghi nhớ" /><GenericFlashcards cards={cards} title="Ghi nhớ" onExit={exit} exitLabel="Về Ghi nhớ" /></div>);
  if (mode === 'type') {
    const items = shuffle(cards.filter((c) => c.typeable)).map((c) => ({ id: c.key, prompt: c.back, sub: c.long ? undefined : KIND_LABEL[c.kind], answer: c.pinyin, speak: c.speak }));
    return (<div className="space-y-5"><BackBar onBack={exit} label="Ghi nhớ" /><PageHeader kicker="入力" title="Luyện gõ" sub="Hiện nghĩa tiếng Việt, bạn gõ pinyin của từ hoặc câu đó." /><TypeRunner title="Luyện gõ" items={items} onExit={exit} exitLabel="Về Ghi nhớ" /></div>);
  }
  if (mode === 'quiz') return (<div className="space-y-5"><BackBar onBack={exit} label="Ghi nhớ" /><QuizRunner title="Trắc nghiệm Ghi nhớ" questions={cardQuiz(cards)} regenerate={() => cardQuiz(cards)} onExit={exit} exitLabel="Về Ghi nhớ" passPct={0.7} /></div>);

  return (
    <div className="space-y-6">
      <PageHeader index="05" kicker="記憶" title="Ghi nhớ" sub="Gom mọi mục bạn đã bấm ★ (từ vựng, câu, Hán tự, bộ thủ, ngữ pháp, Shadowing, Pinyin) và các thẻ Flashcard chưa thuộc để ôn lại." />
      <Tabs value={tab} onChange={(t) => { setTab(t); setKind('all'); }} items={[{ key: 'star', label: '★ Đã đánh dấu', count: counter('star') }, { key: 'hard', label: 'Chưa thuộc', count: counter('hard') }, { key: 'good', label: 'Thuộc rồi', count: counter('good') }]} />

      {all.length === 0 ? (
        <div className={`${card} py-12 text-center`}>
          <p className={`text-sm ${muted}`}>{tab === 'star' ? 'Chưa có mục nào được ★. Bấm ★ ở bất kỳ thẻ, câu hay chữ Hán nào để đưa vào đây.' : tab === 'hard' ? 'Chưa có thẻ nào ở trạng thái chưa thuộc. Hãy học Flashcard rồi chấm “Chưa thuộc”.' : 'Chưa có thẻ nào được chấm “Thuộc rồi”.'}</p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <button className={btnPrimary} onClick={() => setMode('cards')} disabled={!cards.length}>🃏 {tab === 'star' ? 'Học nhanh' : 'Học lại'} ({cards.length})</button>
            <button className={btnGhost} onClick={() => setMode('type')} disabled={!cards.some((c) => c.typeable)}>✍ Luyện gõ</button>
            <button className={btnGhost} onClick={() => setMode('quiz')} disabled={cards.length < 2}>🧠 Trắc nghiệm</button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button onClick={() => setKind('all')} className={`rounded-full border px-3 py-1 text-xs font-semibold ${kind === 'all' ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300' : 'border-gray-300 text-gray-600 dark:border-gray-700 dark:text-gray-400'}`}>Tất cả {all.length}</button>
            {(Object.keys(counts) as CardKind[]).map((k) => (
              <button key={k} onClick={() => setKind(k)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${kind === k ? 'border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-950/40 dark:text-primary-300' : 'border-gray-300 text-gray-600 dark:border-gray-700 dark:text-gray-400'}`}>{KIND_LABEL[k]} {counts[k]}</button>
            ))}
          </div>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm trong Ghi nhớ…" className="w-full max-w-md rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm outline-none focus:border-primary-500 dark:border-gray-700 dark:bg-gray-900" />
          <div className="grid gap-2 sm:grid-cols-2">
            {cards.map((c) => (
              <div key={c.key} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900/60">
                <div className="min-w-0 flex-1">
                  <div className={`font-hanzi font-bold text-gray-900 dark:text-gray-100 ${c.long ? 'text-base' : 'text-2xl'}`}>{c.front}</div>
                  <TonePinyin text={c.pinyin} className="text-xs" />
                  <div className={`text-sm ${muted}`}>{c.back}</div>
                  <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-600 dark:text-primary-400">{KIND_LABEL[c.kind]}</div>
                </div>
                <SpeakBtn text={c.speak} />
                <StarBtn on={starred.has(c.key)} onClick={() => toggle(c.key)} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
