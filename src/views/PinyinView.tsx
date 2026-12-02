import { useState, useMemo } from 'react';
import { PageHeader, BackBar, Tabs, card, muted, btnPrimary, btnGhost, SpeakBtn, TonePinyin } from '@/components/Ui';
import { GenericFlashcards } from '@/components/GenericFlashcards';
import { TypeRunner } from '@/components/TypeRunner';
import type { TypeItem } from '@/components/TypeRunner';
import { QuizRunner } from '@/components/QuizRunner';
import { ALL_SOUND_CARDS } from '@/lib/cards';
import type { QuizQ } from '@/lib/quiz';
import { shuffle } from '@/lib/shuffle';
import { speakChinese } from '@/lib/speech';
import { loadJSON, saveJSON } from '@/lib/store';
import { INITIAL_GROUPS, FINAL_GROUPS, TONES, PRON_LESSONS, MINIMAL_PAIRS } from '@/data/pinyinData';
import type { SoundGroup } from '@/data/pinyinData';

type Screen = 'hub' | 'table' | 'cards' | 'type' | 'pron' | 'pairs' | 'listen';
const PROG_KEY = 'han_pinyin_prog_v1';

export function PinyinView() {
  const [screen, setScreen] = useState<Screen>('hub');
  const [prog, setProg] = useState<Record<string, boolean>>(() => loadJSON(PROG_KEY, {}));
  const [pronKey, setPronKey] = useState(PRON_LESSONS[0].key);
  const [scope, setScope] = useState<'initial' | 'final' | 'all'>('initial');
  const mark = (k: string) => { const n = { ...prog, [k]: true }; setProg(n); saveJSON(PROG_KEY, n); };
  const back = () => setScreen('hub');

  const groupsOf = (s: typeof scope): SoundGroup[] => (s === 'initial' ? INITIAL_GROUPS : s === 'final' ? FINAL_GROUPS : [...INITIAL_GROUPS, ...FINAL_GROUPS]);

  const typeItems: TypeItem[] = useMemo(
    () => shuffle(groupsOf(scope).flatMap((g) => g.rows)).map((r) => ({ id: r[0], prompt: r[1], sub: `Âm tiết mẫu của "${r[0]}"`, answer: r[2], speak: r[1], big: true })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [scope, screen]
  );

  const makeListen = (): QuizQ[] => {
    const pairQs: QuizQ[] = shuffle(MINIMAL_PAIRS).slice(0, 10).map((p, i) => {
      const first = Math.random() < 0.5;
      const [hz, py] = first ? [p[0], p[1]] : [p[3], p[4]];
      const opts = shuffle([p[1], p[4]]);
      return { id: `lp${i}`, kind: `Nghe và chọn · ${p[6]}`, prompt: '🔊 Bạn vừa nghe âm nào?', speak: hz, options: opts, answer: opts.indexOf(py), explain: `${p[0]} ${p[1]} (${p[2]}) – ${p[3]} ${p[4]} (${p[5]})` };
    });
    const toneChars = TONES.slice(0, 4).map((t, i) => ({ hz: ['妈', '麻', '马', '骂'][i], n: t.n }));
    const toneQs: QuizQ[] = Array.from({ length: 6 }, (_, i) => {
      const t = toneChars[Math.floor(Math.random() * 4)];
      const opts = ['Thanh 1 (mā)', 'Thanh 2 (má)', 'Thanh 3 (mǎ)', 'Thanh 4 (mà)'];
      return { id: `lt${i}`, kind: 'Nghe thanh điệu', prompt: '🔊 Đây là thanh mấy?', speak: t.hz, options: opts, answer: t.n - 1, explain: 'mā – má – mǎ – mà' };
    });
    return shuffle([...pairQs, ...toneQs]);
  };

  if (screen === 'cards')
    return (
      <div className="space-y-5">
        <BackBar onBack={back} label="Làm quen" />
        <PageHeader kicker="記憶" title="Nhớ bằng thẻ" sub="Mỗi thẻ là một thanh mẫu hoặc vận mẫu kèm cách đọc so với tiếng Việt." />
        <GenericFlashcards cards={ALL_SOUND_CARDS([...INITIAL_GROUPS, ...FINAL_GROUPS])} title="Pinyin" onExit={() => { mark('cards'); back(); }} exitLabel="Xong, về Làm quen" />
      </div>
    );

  if (screen === 'type')
    return (
      <div className="space-y-5">
        <BackBar onBack={back} label="Làm quen" />
        <PageHeader kicker="反射" title="Luyện phản xạ" sub="Nhìn chữ mẫu, gõ pinyin của nó. Gõ đúng tự sang chữ kế." />
        <Tabs value={scope} onChange={setScope} items={[{ key: 'initial', label: 'Thanh mẫu' }, { key: 'final', label: 'Vận mẫu' }, { key: 'all', label: 'Cả hai' }]} />
        <TypeRunner key={scope} title="Gõ pinyin" items={typeItems} onExit={() => { mark('type'); back(); }} exitLabel="Về Làm quen" />
      </div>
    );

  if (screen === 'listen')
    return (
      <div className="space-y-5">
        <BackBar onBack={back} label="Làm quen" />
        <PageHeader kicker="聴" title="Luyện nghe" sub="Nghe âm thanh rồi chọn đúng cách đọc. Phù hợp để tập phân biệt các cặp dễ nhầm và 4 thanh điệu." />
        <QuizRunner title="Luyện nghe" questions={makeListen()} regenerate={makeListen} onExit={back} exitLabel="Về Làm quen" passPct={0.8} onFinish={(s, t) => { if (s / t >= 0.8) mark('listen'); }} />
      </div>
    );

  if (screen === 'pairs')
    return (
      <div className="space-y-5">
        <BackBar onBack={back} label="Làm quen" />
        <PageHeader kicker="対比" title="Cặp âm dễ nhầm" sub="Bấm hai nút để nghe lần lượt từng âm, hoặc “So sánh” để nghe liền hai âm." />
        <div className="grid gap-3 sm:grid-cols-2">
          {MINIMAL_PAIRS.map((p, i) => (
            <div key={i} className={card}>
              <div className="mb-2 text-xs font-semibold text-primary-600 dark:text-primary-400">{p[6]}</div>
              <div className="grid grid-cols-2 gap-3">
                {[[p[0], p[1], p[2]], [p[3], p[4], p[5]]].map(([hz, py, vi], j) => (
                  <button key={j} onClick={() => speakChinese(hz)} className="rounded-xl border border-gray-200 p-3 text-center hover:border-primary-400 dark:border-gray-700">
                    <div className="font-hanzi text-3xl font-bold text-gray-900 dark:text-gray-100">{hz}</div>
                    <TonePinyin text={py} />
                    <div className={`text-xs ${muted}`}>{vi}</div>
                  </button>
                ))}
              </div>
              <button className={`${btnGhost} mt-3 w-full !py-1.5`} onClick={() => { speakChinese(p[0]); window.setTimeout(() => speakChinese(p[3]), 1300); }}>So sánh hai từ</button>
            </div>
          ))}
        </div>
      </div>
    );

  if (screen === 'pron') {
    const L = PRON_LESSONS.find((x) => x.key === pronKey) ?? PRON_LESSONS[0];
    return (
      <div className="space-y-5">
        <BackBar onBack={back} label="Làm quen" />
        <PageHeader kicker="発音" title="Phát âm cơ bản" sub="Năm bài ngắn về những điểm người Việt hay gặp khó khi mới học pinyin." />
        <Tabs value={pronKey} onChange={(k) => { setPronKey(k); mark('pron'); }} items={PRON_LESSONS.map((l) => ({ key: l.key, label: l.title }))} />
        <div className={`${card} space-y-3`}>
          <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">{L.title}</h3>
          {L.intro.map((t, i) => <p key={i} className="text-sm text-gray-700 dark:text-gray-300">{t}</p>)}
          <ul className="space-y-1 rounded-xl bg-primary-50 p-3 text-sm font-medium text-primary-800 dark:bg-primary-950/30 dark:text-primary-300">
            {L.rules.map((r, i) => <li key={i}>• {r}</li>)}
          </ul>
          <div className="grid gap-2 sm:grid-cols-2">
            {L.examples.map(([hz, py, vi, note], i) => (
              <div key={i} className="flex items-center justify-between rounded-xl border border-gray-200 px-3 py-2 dark:border-gray-700">
                <div>
                  <span className="font-hanzi text-xl font-bold text-gray-900 dark:text-gray-100">{hz}</span>{' '}
                  <TonePinyin text={py} />
                  <div className={`text-xs ${muted}`}>{vi} · {note}</div>
                </div>
                <SpeakBtn text={hz} />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (screen === 'table') return <TableScreen onBack={back} onSeen={() => mark('table')} />;

  const stages: { key: Screen; id: string; kicker: string; title: string; desc: string; done?: boolean }[] = [
    { key: 'table', id: 'table', kicker: '認識', title: 'Nhận mặt chữ', desc: 'Bảng thanh mẫu (21), vận mẫu (36) và 4 thanh điệu. Chạm vào ô để nghe.', done: prog.table },
    { key: 'cards', id: 'cards', kicker: '記憶', title: 'Nhớ bằng thẻ', desc: 'Thẻ cho từng thanh mẫu, vận mẫu kèm cách so với âm tiếng Việt.', done: prog.cards },
    { key: 'type', id: 'type', kicker: '反射', title: 'Luyện phản xạ', desc: 'Nhìn chữ mẫu, gõ pinyin. Có đếm lỗi và hiện đáp án.', done: prog.type },
    { key: 'pron', id: 'pron', kicker: '発音', title: 'Phát âm cơ bản', desc: 'Biến điệu thanh 3, 不 và 一, phân biệt z c s / zh ch sh / j q x, ü, khinh thanh và nhi hóa.', done: prog.pron },
    { key: 'pairs', id: 'pairs', kicker: '対比', title: 'Cặp âm dễ nhầm', desc: '18 cặp âm hay nhầm, nghe so sánh từng cặp.', done: prog.pairs },
    { key: 'listen', id: 'listen', kicker: '聴', title: 'Luyện nghe', desc: 'Nghe rồi chọn đúng âm hoặc đúng thanh điệu. Đạt từ 80% để hoàn thành.', done: prog.listen },
  ];

  return (
    <div className="space-y-6">
      <PageHeader index="01" kicker="入門" title="Làm quen với pinyin" sub="Pinyin là cách ghi âm của tiếng Trung bằng chữ Latin, gồm thanh mẫu (phụ âm đầu), vận mẫu (phần vần) và thanh điệu. Học lần lượt từ trên xuống dưới." />
      <div className="grid gap-3 sm:grid-cols-2">
        {stages.map((s, i) => (
          <button key={s.id} onClick={() => setScreen(s.key)} className={`${card} text-left transition-all hover:-translate-y-0.5 hover:border-primary-400 hover:shadow-md`}>
            <div className="flex items-center justify-between">
              <span className="font-hanzi text-xs font-semibold tracking-widest text-primary-600 dark:text-primary-400">{String(i + 1).padStart(2, '0')} · {s.kicker}</span>
              {s.done && <span className="rounded-full bg-success-100 px-2 py-0.5 text-xs font-semibold text-success-700 dark:bg-success-950/40 dark:text-success-400">Đã làm</span>}
            </div>
            <h3 className="mt-1 text-lg font-bold text-gray-900 dark:text-gray-100">{s.title}</h3>
            <p className={`mt-1 text-sm ${muted}`}>{s.desc}</p>
          </button>
        ))}
      </div>
      <button className={btnPrimary} onClick={() => setScreen('table')}>Bắt đầu từ bảng chữ</button>
    </div>
  );
}

function TableScreen({ onBack, onSeen }: { onBack: () => void; onSeen: () => void }) {
  const [tab, setTab] = useState<'initial' | 'final' | 'tone'>('initial');
  const [hideTip, setHideTip] = useState(false);
  const [hidePy, setHidePy] = useState(false);
  const groups = tab === 'initial' ? INITIAL_GROUPS : FINAL_GROUPS;
  return (
    <div className="space-y-5">
      <BackBar onBack={onBack} label="Làm quen" right={<button className={btnGhost} onClick={onSeen}>Đánh dấu đã xem</button>} />
      <PageHeader kicker="認識" title="Nhận mặt chữ" sub="Chạm vào ô để nghe âm tiết mẫu. Bật “Ẩn pinyin” để tự kiểm tra." />
      <div className="flex flex-wrap items-center gap-3">
        <Tabs value={tab} onChange={setTab} items={[{ key: 'initial', label: 'Thanh mẫu' }, { key: 'final', label: 'Vận mẫu' }, { key: 'tone', label: 'Thanh điệu' }]} />
        {tab !== 'tone' && (
          <>
            <button onClick={() => setHidePy(!hidePy)} className={btnGhost}>{hidePy ? 'Hiện pinyin' : 'Ẩn pinyin'}</button>
            <button onClick={() => setHideTip(!hideTip)} className={btnGhost}>{hideTip ? 'Hiện gợi ý' : 'Ẩn gợi ý'}</button>
          </>
        )}
      </div>
      {tab === 'tone' ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {TONES.map((t) => (
            <div key={t.n} className={card}>
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900 dark:text-gray-100">{t.name}</h3>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 font-mono text-xs dark:bg-gray-800">{t.shape}</span>
              </div>
              <p className={`mt-1 text-sm ${muted}`}>{t.vn}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {t.ex.map((e) => (
                  <button key={e.hz} onClick={() => speakChinese(e.hz)} className="rounded-xl border border-gray-200 px-3 py-2 text-center hover:border-primary-400 dark:border-gray-700">
                    <div className="font-hanzi text-2xl font-bold text-gray-900 dark:text-gray-100">{e.hz}</div>
                    <TonePinyin text={e.py} />
                    <div className={`text-xs ${muted}`}>{e.vi}</div>
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className={`${card} sm:col-span-2`}>
            <div className="text-sm font-semibold text-gray-900 dark:text-gray-100">Nghe cả 4 thanh trên cùng một âm</div>
            <button className={`${btnPrimary} mt-2`} onClick={() => ['妈', '麻', '马', '骂'].forEach((c, i) => window.setTimeout(() => speakChinese(c), i * 1200))}>mā – má – mǎ – mà</button>
          </div>
        </div>
      ) : (
        groups.map((g) => (
          <div key={g.key} className="space-y-2">
            <h3 className="font-bold text-gray-900 dark:text-gray-100">{g.title}</h3>
            <p className={`text-sm ${muted}`}>{g.note}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {g.rows.map(([sym, hz, py, vi, tip]) => (
                <button key={sym} onClick={() => speakChinese(hz)} className="rounded-2xl border border-gray-200 bg-white p-3 text-left transition-all hover:border-primary-400 hover:shadow dark:border-gray-800 dark:bg-gray-900/60">
                  <div className="flex items-baseline justify-between">
                    <span className="text-3xl font-black text-primary-600 dark:text-primary-400">{sym}</span>
                    <span className="font-hanzi text-lg text-gray-700 dark:text-gray-300">{hz}</span>
                  </div>
                  <div className="text-sm text-gray-800 dark:text-gray-200">{hidePy ? '···' : py} <span className={muted}>· {vi}</span></div>
                  {!hideTip && <div className={`mt-1 text-xs ${muted}`}>{tip}</div>}
                </button>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
}
