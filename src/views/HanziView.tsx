import { useState, useMemo } from 'react';
import { PageHeader, BackBar, Tabs, card, muted, btnPrimary, btnGhost, SpeakBtn, StarBtn, TonePinyin } from '@/components/Ui';
import { QuizRunner } from '@/components/QuizRunner';
import { GenericFlashcards } from '@/components/GenericFlashcards';
import { TypeRunner } from '@/components/TypeRunner';
import { useStarred } from '@/hooks/useStarred';
import { HANZI, HANZI_LESSONS, wordsWith, RADICAL_LIST, HANZI_MAP } from '@/lib/hanzi';
import type { HanziInfo } from '@/lib/hanzi';
import { hanziCard, radicalCard } from '@/lib/cards';
import type { CardItem } from '@/lib/cards';
import { hanziQuiz, radicalQuiz } from '@/lib/hanziQuiz';
import { normalize } from '@/lib/vocabSearch';
import { shuffle } from '@/lib/shuffle';

type Tab = 'lessons' | 'radicals' | 'search';
type Mode = null | { kind: 'lesson'; n: number } | { kind: 'quiz'; chars: HanziInfo[]; back: () => void } | { kind: 'cards'; cards: CardItem[]; title: string } | { kind: 'type'; chars: HanziInfo[]; title: string } | { kind: 'rquiz' };

export function HanziView() {
  const [tab, setTab] = useState<Tab>('lessons');
  const [mode, setMode] = useState<Mode>(null);
  const [q, setQ] = useState('');
  const [hideVi, setHideVi] = useState(false);
  const { starred, toggle } = useStarred();
  const exit = () => setMode(null);

  const found = useMemo(() => {
    const raw = q.trim();
    if (!raw) return [];
    const n = normalize(raw);
    return HANZI.filter((h) => raw.includes(h.c) || normalize(h.py).replace(/ /g, '') === n.replace(/ /g, '') || normalize(h.hv) === n || normalize(h.hv).startsWith(n) || normalize(h.vi).includes(n)).slice(0, 60);
  }, [q]);

  if (mode?.kind === 'quiz')
    return (<div className="space-y-5"><BackBar onBack={() => { mode.back(); }} label="Về danh sách" /><PageHeader kicker="暗記" title="Luyện nhớ Hán tự" /><QuizRunner title="Luyện nhớ Hán tự" questions={hanziQuiz(mode.chars)} regenerate={() => hanziQuiz(mode.chars)} onExit={() => mode.back()} /></div>);
  if (mode?.kind === 'rquiz')
    return (<div className="space-y-5"><BackBar onBack={exit} label="Về danh sách" /><PageHeader kicker="部首" title="Luyện nhớ bộ thủ" /><QuizRunner title="Luyện nhớ bộ thủ" questions={radicalQuiz(RADICAL_LIST)} regenerate={() => radicalQuiz(RADICAL_LIST)} onExit={exit} /></div>);
  if (mode?.kind === 'cards')
    return (<div className="space-y-5"><BackBar onBack={exit} label="Về danh sách" /><GenericFlashcards cards={mode.cards} title={mode.title} onExit={exit} exitLabel="Về danh sách" /></div>);
  if (mode?.kind === 'type')
    return (
      <div className="space-y-5"><BackBar onBack={exit} label="Về danh sách" />
        <TypeRunner title={mode.title} items={shuffle(mode.chars).map((h) => ({ id: h.c, prompt: h.c, sub: `${h.vi}${h.hv ? ` · ${h.hv}` : ''}`, answer: h.py, speak: h.c, big: true }))} onExit={exit} exitLabel="Về danh sách" />
      </div>
    );

  if (mode?.kind === 'lesson') {
    const L = HANZI_LESSONS[mode.n - 1];
    const cardsOf = L.chars.map((h) => hanziCard(h.c)).filter((x): x is CardItem => !!x);
    return (
      <div className="space-y-5">
        <BackBar onBack={exit} label="Danh sách bài" />
        <PageHeader kicker="漢字" title={`Bài ${L.n} · ${L.label}`} sub={`${L.chars.length} chữ Hán. Chạm vào nghĩa để ẩn / hiện khi tự kiểm tra.`} />
        <div className="flex flex-wrap gap-2">
          <button className={btnPrimary} onClick={() => setMode({ kind: 'quiz', chars: L.chars, back: () => setMode({ kind: 'lesson', n: L.n }) })}>🧠 Luyện nhớ</button>
          <button className={btnGhost} onClick={() => setMode({ kind: 'cards', cards: cardsOf, title: `Hán tự · Bài ${L.n}` })}>🃏 Flashcard</button>
          <button className={btnGhost} onClick={() => setMode({ kind: 'type', chars: L.chars, title: `Gõ pinyin · Bài ${L.n}` })}>✍ Luyện gõ</button>
          <button className={btnGhost} onClick={() => setHideVi(!hideVi)}>{hideVi ? 'Hiện nghĩa' : 'Ẩn nghĩa'}</button>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {L.chars.map((h) => <CharCard key={h.c} h={h} hideVi={hideVi} starred={starred.has(`h:${h.c}`)} onStar={() => toggle(`h:${h.c}`)} />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader index="04" kicker="漢字" title="Hán tự" sub="Học chữ Hán qua âm Hán Việt, nghĩa và từ vựng liên quan. Người Việt biết âm Hán Việt sẽ nhớ chữ nhanh hơn." />
      <Tabs value={tab} onChange={setTab} items={[{ key: 'lessons', label: 'Theo bài', count: HANZI_LESSONS.length }, { key: 'radicals', label: 'Bộ thủ', count: RADICAL_LIST.length }, { key: 'search', label: 'Tra chữ' }]} />

      {tab === 'lessons' && (
        <div className="space-y-4">
          <button className={btnPrimary} onClick={() => setMode({ kind: 'quiz', chars: HANZI, back: exit })}>🧠 Luyện nhớ cả {HANZI.length} chữ</button>
          {(['1', '2', '3', 'extra'] as const).map((k) => {
            const ls = HANZI_LESSONS.filter((l) => l.hsk === k);
            return (
              <div key={k} className="space-y-2">
                <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">{ls[0].label} <span className={`font-normal ${muted}`}>· {ls.reduce((a, l) => a + l.chars.length, 0)} chữ</span></h3>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {ls.map((l) => (
                    <button key={l.n} onClick={() => setMode({ kind: 'lesson', n: l.n })} className="rounded-2xl border border-gray-200 bg-white p-4 text-left transition-all hover:border-primary-400 hover:shadow dark:border-gray-800 dark:bg-gray-900/60">
                      <div className="text-xs font-semibold text-primary-600 dark:text-primary-400">Bài {l.n}</div>
                      <div className="font-hanzi mt-1 truncate text-xl font-bold tracking-widest text-gray-900 dark:text-gray-100">{l.chars.slice(0, 8).map((c) => c.c).join('')}</div>
                      <div className={`text-xs ${muted}`}>{l.chars.length} chữ</div>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'radicals' && (
        <div className="space-y-4">
          <p className={`max-w-3xl text-sm ${muted}`}>Bộ thủ là thành phần cho biết nghĩa gợi ý hoặc nhóm của chữ. Biết các bộ thủ thường gặp giúp đoán nghĩa và tra chữ nhanh hơn.</p>
          <div className="flex flex-wrap gap-2">
            <button className={btnPrimary} onClick={() => setMode({ kind: 'rquiz' })}>🧠 Luyện nhớ bộ thủ</button>
            <button className={btnGhost} onClick={() => setMode({ kind: 'cards', title: 'Bộ thủ', cards: RADICAL_LIST.map((r) => radicalCard(r.c)).filter((x): x is CardItem => !!x) })}>🃏 Flashcard bộ thủ</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {RADICAL_LIST.map((r) => (
              <div key={r.c} className={card}>
                <div className="flex items-start justify-between">
                  <div className="flex items-baseline gap-2">
                    <span className="font-hanzi text-5xl font-black text-gray-900 dark:text-gray-100">{r.c}</span>
                    {r.variant && <span className="font-hanzi text-2xl text-gray-400">{r.variant}</span>}
                  </div>
                  <div className="flex"><SpeakBtn text={r.c} /><StarBtn on={starred.has(`r:${r.c}`)} onClick={() => toggle(`r:${r.c}`)} /></div>
                </div>
                <div className="mt-1 text-sm"><TonePinyin text={r.py} /> · <b className="text-primary-600 dark:text-primary-400">{r.hv}</b> · {r.vi} <span className={muted}>({r.strokes} nét)</span></div>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {r.examples.map((c) => (
                    <span key={c} className="rounded-lg bg-gray-100 px-2 py-1 text-center dark:bg-gray-800" title={HANZI_MAP.get(c)?.vi}>
                      <span className="font-hanzi text-lg font-bold">{c}</span>
                      <span className={`block text-[10px] ${muted}`}>{HANZI_MAP.get(c)?.hv || HANZI_MAP.get(c)?.py}</span>
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'search' && (
        <div className="space-y-4">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Gõ chữ Hán, pinyin, âm Hán Việt (vd: học) hoặc nghĩa tiếng Việt…" className="w-full rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-primary-500 dark:border-gray-700 dark:bg-gray-900" />
          {q.trim() && !found.length && <p className={`text-sm ${muted}`}>Không tìm thấy chữ nào.</p>}
          <div className="grid gap-3 sm:grid-cols-2">
            {found.map((h) => <CharCard key={h.c} h={h} hideVi={false} starred={starred.has(`h:${h.c}`)} onStar={() => toggle(`h:${h.c}`)} />)}
          </div>
        </div>
      )}
    </div>
  );
}

function CharCard({ h, hideVi, starred, onStar }: { h: HanziInfo; hideVi: boolean; starred: boolean; onStar: () => void }) {
  const [hide, setHide] = useState(false);
  const words = wordsWith(h.c, 3);
  const hidden = hideVi !== hide;
  return (
    <div className={`${card} flex gap-4`}>
      <div className="flex w-20 flex-col items-center">
        <div className="font-hanzi text-6xl font-black leading-none text-gray-900 dark:text-gray-100">{h.c}</div>
        <TonePinyin text={h.py} className="mt-2 text-sm" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between">
          <div>
            {h.hv ? <span className="text-lg font-bold uppercase tracking-wide text-primary-600 dark:text-primary-400">{h.hv}</span> : <span className={`text-sm italic ${muted}`}>không có âm Hán Việt thông dụng</span>}
          </div>
          <div className="flex"><SpeakBtn text={h.c} /><StarBtn on={starred} onClick={onStar} /></div>
        </div>
        <button onClick={() => setHide(!hide)} className={`mt-0.5 text-left text-sm text-gray-800 dark:text-gray-200 ${hidden ? 'rounded bg-gray-200 text-transparent dark:bg-gray-700' : ''}`}>{h.vi}</button>
        {words.length > 0 && (
          <div className="mt-2 space-y-0.5 text-xs">
            {words.map((w) => (
              <div key={w.id} className={muted}><span className="font-hanzi text-sm text-gray-700 dark:text-gray-300">{w.hanzi}</span> {w.pinyin} · {w.meaning}</div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
