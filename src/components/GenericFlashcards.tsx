import { useState, useEffect, useRef, useCallback } from 'react';
import { Eye, EyeOff, Check, RotateCcw, Inbox } from 'lucide-react';
import { useSrsProgress } from '@/hooks/useSrsProgress';
import { useStarred } from '@/hooks/useStarred';
import { isDue } from '@/lib/srs';
import { speakChinese } from '@/lib/speech';
import { SpeakBtn, StarBtn, ProgressBar, btnPrimary, btnGhost, muted, TonePinyin } from './Ui';
import type { CardItem } from '@/lib/cards';
import type { SrsState } from '@/lib/types';

/** Thẻ đến hạn lên đầu, rồi thẻ mới, cuối cùng là thẻ chưa đến hạn. */
function order(cards: CardItem[], map: Record<string, SrsState>): CardItem[] {
  const rank = (c: CardItem) => { const s = map[c.key]; return !s ? 1 : isDue(s.nextReview) ? 0 : 2; };
  return [...cards].sort((a, b) => {
    const d = rank(a) - rank(b);
    if (d) return d;
    return rank(a) === 2 ? map[a.key].nextReview.localeCompare(map[b.key].nextReview) : 0;
  });
}

export function GenericFlashcards({ cards: input, title, onExit, exitLabel = 'Thoát', keepOrder = false }: { cards: CardItem[]; title?: string; onExit?: () => void; exitLabel?: string; keepOrder?: boolean }) {
  const { progressMap, upsert } = useSrsProgress();
  const { starred, toggle } = useStarred();
  const mapRef = useRef(progressMap);
  mapRef.current = progressMap;

  const [cards, setCards] = useState<CardItem[]>(() => (keepOrder ? input : order(input, progressMap)));
  const [idx, setIdx] = useState(0);
  const [show, setShow] = useState(false);
  const [alwaysShow, setAlwaysShow] = useState(false);
  const [showPy, setShowPy] = useState(true);
  const [stats, setStats] = useState({ known: 0, unknown: 0 });
  const [finished, setFinished] = useState(false);

  const start = useCallback((list: CardItem[]) => {
    setCards(keepOrder ? list : order(list, mapRef.current));
    setIdx(0); setShow(false); setFinished(false); setStats({ known: 0, unknown: 0 });
  }, [keepOrder]);

  const cur = cards[idx];
  const visible = show || alwaysShow;

  const flip = () => {
    if (!cur || finished) return;
    const n = !show;
    setShow(n);
    if (n) speakChinese(cur.speak);
  };

  const review = (q: 'good' | 'hard') => {
    if (!cur || finished) return;
    upsert(cur.key, q);
    setStats((s) => ({ known: s.known + (q === 'good' ? 1 : 0), unknown: s.unknown + (q === 'hard' ? 1 : 0) }));
    const requeue = q === 'hard';
    if (requeue) setCards((c) => [...c, cur]);
    if (idx + 1 >= cards.length + (requeue ? 1 : 0)) setFinished(true);
    else { setIdx((i) => i + 1); setShow(false); }
  };

  const actions = useRef({ flip, good: () => {}, hard: () => {}, star: () => {} });
  actions.current = { flip, good: () => review('good'), hard: () => review('hard'), star: () => cur && toggle(cur.key) };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName)) return;
      if (document.querySelector('[role="dialog"]')) return;
      const a = actions.current;
      if (e.key === ' ') { e.preventDefault(); (document.activeElement as HTMLElement | null)?.blur(); if (!e.repeat) a.flip(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); if (!e.repeat) a.hard(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); if (!e.repeat) a.good(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); if (!e.repeat) a.star(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!input.length) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-gray-200 bg-white py-14 dark:border-gray-800 dark:bg-gray-900">
        <Inbox className="mb-3 h-10 w-10 text-gray-400" />
        <p className={`text-sm ${muted}`}>Chưa có thẻ nào ở mục này.</p>
        {onExit && <button onClick={onExit} className={`${btnGhost} mt-4`}>{exitLabel}</button>}
      </div>
    );
  }

  if (finished || !cur) {
    return (
      <div className="flex flex-col items-center rounded-3xl border border-gray-200 bg-white py-14 dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-success-100 dark:bg-success-950/40"><Check className="h-7 w-7 text-success-600" /></div>
        <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">Hoàn thành phiên học!</h3>
        <p className={`mt-1 text-sm ${muted}`}>Thuộc rồi: {stats.known} · Chưa thuộc: {stats.unknown}</p>
        <div className="mt-5 flex gap-2">
          <button onClick={() => start(input)} className={btnPrimary}><RotateCcw className="h-4 w-4" /> Học lại</button>
          {onExit && <button onClick={onExit} className={btnGhost}>{exitLabel}</button>}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <ProgressBar value={idx + 1} max={cards.length} />
        <span className={`text-sm font-medium ${muted}`}>{idx + 1} / {cards.length}</span>
      </div>
      <div className="flex justify-center">
        <div className="relative w-full max-w-lg">
          <div onClick={flip} className="cursor-pointer select-none rounded-3xl border border-gray-200 bg-white p-8 shadow-sm transition-all hover:shadow-md dark:border-gray-800 dark:bg-gray-900">
            <div className="absolute left-4 top-4"><StarBtn on={starred.has(cur.key)} onClick={() => toggle(cur.key)} /></div>
            <div className="absolute right-4 top-4 flex gap-1">
              <button onClick={(e) => { e.stopPropagation(); setShowPy(!showPy); }} className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800" title="Ẩn/hiện pinyin">
                {showPy ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              </button>
            </div>
            <div className="flex min-h-[14rem] flex-col items-center justify-center gap-3 py-6 text-center">
              {title && <div className="text-xs font-semibold text-primary-600 dark:text-primary-400">{title}</div>}
              <div className={`font-hanzi font-bold text-gray-900 dark:text-gray-100 ${cur.long ? 'text-2xl leading-snug sm:text-3xl' : 'text-7xl sm:text-8xl'}`}>{cur.front}</div>
              {showPy && <TonePinyin text={cur.pinyin} className="text-lg" />}
              {visible ? (
                <div className="mt-2 space-y-1">
                  <div className="rounded-xl bg-gray-50 px-5 py-2.5 text-lg font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">{cur.back}</div>
                  {cur.extra && <div className={`text-sm ${muted}`}>{cur.extra}</div>}
                </div>
              ) : (
                <div className="mt-2 text-sm text-gray-400">Chạm vào thẻ hoặc nhấn Space để xem nghĩa</div>
              )}
            </div>
            <div className="absolute bottom-4 right-4"><SpeakBtn text={cur.speak} label="Phát âm" /></div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-gray-400">
            <span>Space lật · ← chưa thuộc · → thuộc rồi · ↓ ★</span>
            <button onClick={() => setAlwaysShow(!alwaysShow)} className="font-medium hover:text-gray-600">{alwaysShow ? 'Đang luôn hiện nghĩa' : 'Luôn hiện nghĩa'}</button>
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => review('hard')} className="rounded-2xl border border-error-200 bg-error-50 px-4 py-4 text-center font-bold text-error-700 transition-all active:scale-95 hover:bg-error-100 dark:border-error-500/30 dark:bg-error-950/30 dark:text-error-400">← Chưa thuộc</button>
        <button onClick={() => review('good')} className="rounded-2xl border border-success-200 bg-success-50 px-4 py-4 text-center font-bold text-success-700 transition-all active:scale-95 hover:bg-success-100 dark:border-success-500/30 dark:bg-success-950/30 dark:text-success-400">Thuộc rồi →</button>
      </div>
      <div className="flex justify-between text-sm">
        <span className="text-success-600">Thuộc rồi: {stats.known}</span>
        {onExit && <button onClick={onExit} className={`${muted} hover:underline`}>{exitLabel}</button>}
        <span className="text-error-600">Chưa thuộc: {stats.unknown}</span>
      </div>
    </div>
  );
}
