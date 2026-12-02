import { useState, useMemo } from 'react';
import { PageHeader, Tabs, card, muted, btnPrimary, btnGhost, SpeakBtn, TonePinyin } from '@/components/Ui';
import { QuizRunner } from '@/components/QuizRunner';
import { speakChinese } from '@/lib/speech';
import { numberToChinese, join, yearToChinese, timeToChinese, periodOfDay } from '@/lib/numbers';
import { makeChoices } from '@/lib/quiz';
import type { QuizQ } from '@/lib/quiz';
import { shuffle } from '@/lib/shuffle';
import { MEASURE_WORDS, TIME_WORDS, WEEKDAYS, MONTHS, DURATIONS, PARTICLE_GROUPS } from '@/data/appendixData';
import type { PyRow } from '@/data/appendixData';

type Tab = 'num' | 'mw' | 'time' | 'part';

export function AppendixView() {
  const [tab, setTab] = useState<Tab>('num');
  return (
    <div className="space-y-6">
      <PageHeader index="09" kicker="付録" title="Phụ lục tra cứu" sub="Số đếm, lượng từ, giờ giấc – ngày tháng, trợ từ và liên từ để tra nhanh. Chạm vào chữ hoặc ô để nghe đọc." />
      <Tabs value={tab} onChange={setTab} items={[{ key: 'num', label: 'Số đếm' }, { key: 'mw', label: 'Lượng từ', count: MEASURE_WORDS.length }, { key: 'time', label: 'Giờ & ngày tháng' }, { key: 'part', label: 'Trợ từ & liên từ' }]} />
      {tab === 'num' && <Numbers />}
      {tab === 'mw' && <Measure />}
      {tab === 'time' && <TimeTab />}
      {tab === 'part' && <Particles />}
    </div>
  );
}

function Chip({ hz, py, vi }: { hz: string; py: string; vi?: string }) {
  return (
    <button onClick={() => speakChinese(hz)} className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-center transition-colors hover:border-primary-400 dark:border-gray-800 dark:bg-gray-900/60">
      <div className="font-hanzi text-xl font-bold text-gray-900 dark:text-gray-100">{hz}</div>
      <TonePinyin text={py} className="text-xs" />
      {vi && <div className={`text-xs ${muted}`}>{vi}</div>}
    </button>
  );
}

const Grid = ({ rows }: { rows: readonly PyRow[] }) => (
  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{rows.map(([h, p, v]) => <Chip key={h} hz={h} py={p} vi={v} />)}</div>
);

function Numbers() {
  const [raw, setRaw] = useState('2026');
  const n = Number(raw.replace(/[^0-9]/g, ''));
  const r = useMemo(() => (raw.trim() && Number.isFinite(n) ? join(numberToChinese(n)) : { h: '', p: '' }), [raw, n]);
  const basic: PyRow[] = Array.from({ length: 11 }, (_, i) => { const j = join(numberToChinese(i)); return [j.h, j.p, String(i)] as const; });
  const big: PyRow[] = [['十', 'shí', '10'], ['百', 'bǎi', '100'], ['千', 'qiān', '1.000'], ['万', 'wàn', '10.000'], ['十万', 'shí wàn', '100.000'], ['百万', 'bǎi wàn', '1.000.000'], ['千万', 'qiān wàn', '10 triệu'], ['亿', 'yì', '100 triệu']];
  return (
    <div className="space-y-6">
      <div className={`${card} space-y-3`}>
        <h3 className="font-bold text-gray-900 dark:text-gray-100">Đổi số sang tiếng Trung</h3>
        <input inputMode="numeric" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder="Nhập số, vd 20350" className="w-full max-w-xs rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-lg outline-none focus:border-primary-500 dark:border-gray-700 dark:bg-gray-900" />
        {raw.trim() && n > 999_999_999_999 && <p className="text-sm text-error-600">Tối đa 999.999.999.999.</p>}
        {r.h && (
          <div className="flex items-center gap-3">
            <div>
              <div className="font-hanzi text-3xl font-bold text-gray-900 dark:text-gray-100">{r.h}</div>
              <TonePinyin text={r.p} className="text-base" />
            </div>
            <SpeakBtn text={r.h} />
          </div>
        )}
        <div>
          <div className="mb-1 text-sm font-semibold text-gray-700 dark:text-gray-300">Đọc năm: từng chữ số</div>
          <div className="flex items-center gap-2"><span className="font-hanzi text-lg font-bold">{yearToChinese(n >= 100 && n < 10000 ? n : 2026).h}年</span><span className={`text-sm ${muted}`}>{n >= 100 && n < 10000 ? `${n}` : '2026'} → đọc từng số, 0 là 〇 (líng)</span><SpeakBtn text={`${yearToChinese(n >= 100 && n < 10000 ? n : 2026).h}年`} /></div>
        </div>
      </div>
      <div className="space-y-2"><h3 className="font-bold text-gray-900 dark:text-gray-100">Số cơ bản 0–10</h3><Grid rows={basic} /></div>
      <div className="space-y-2"><h3 className="font-bold text-gray-900 dark:text-gray-100">Hàng chục, trăm, nghìn, vạn, ức</h3><Grid rows={big} /></div>
      <div className={`${card} space-y-1 text-sm text-gray-700 dark:text-gray-300`}>
        <h3 className="font-bold text-gray-900 dark:text-gray-100">Quy tắc cần nhớ</h3>
        <p>• 11–19 đọc 十一…十九; từ 110 trở đi mới đọc 一百一十 (có 一 trước 十).</p>
        <p>• 2 đứng trước lượng từ hoặc 千, 万, 亿 thường đọc 两 (两个, 两千, 两万); 二百 và 两百 đều dùng được.</p>
        <p>• Có chữ số 0 ở giữa thì đọc 零 (một lần cho cả cụm số 0 liền nhau): 101 → 一百零一, 1005 → 一千零五.</p>
        <p>• Số điện thoại, số phòng, năm đọc từng chữ số; 1 đọc là yāo để tránh nhầm với 7: 110 yāo yāo líng.</p>
        <p>• Pinyin ở đây ghi thanh gốc; khi nói, 一 đổi điệu như đã học ở mục Làm quen (yì bǎi, yí gè).</p>
      </div>
    </div>
  );
}

function Measure() {
  const [quiz, setQuiz] = useState(false);
  const make = (): QuizQ[] => {
    const all = MEASURE_WORDS.flatMap((m) => m.ex.map(([hz, py, vi]) => ({ m, hz, py, vi })));
    const pick = shuffle(all.filter((x) => /^[一二两三四五六七八九十几半]/.test(x.hz) && x.hz.length >= 3 && x.hz.includes(x.m.mw))).slice(0, 12);
    return pick.map((x, i) => {
      const idx = x.hz.indexOf(x.m.mw);
      const prompt = x.hz.slice(0, idx) + '＿' + x.hz.slice(idx + 1);
      const c = makeChoices(x.m.mw, MEASURE_WORDS.map((m) => m.mw));
      return { id: `m${i}`, kind: 'Chọn lượng từ', prompt, sub: x.vi, speak: x.hz, speakAfter: true, ...c, explain: `${x.hz} (${x.py}): ${x.m.mw} – ${x.m.note}` };
    });
  };
  if (quiz) return <QuizRunner title="Luyện lượng từ" questions={make()} regenerate={make} onExit={() => setQuiz(false)} exitLabel="Về danh sách" passPct={0.7} />;
  return (
    <div className="space-y-4">
      <p className={`max-w-3xl text-sm ${muted}`}>Công thức: <b>số + lượng từ + danh từ</b>. Mỗi danh từ đi với một lượng từ riêng; 个 dùng được rộng rãi khi chưa biết lượng từ phù hợp.</p>
      <button className={btnPrimary} onClick={() => setQuiz(true)}>🧠 Luyện chọn lượng từ</button>
      <div className="grid gap-3 sm:grid-cols-2">
        {MEASURE_WORDS.map((m) => (
          <div key={m.mw} className={card}>
            <div className="flex items-center gap-3">
              <span className="font-hanzi text-4xl font-black text-primary-600 dark:text-primary-400">{m.mw}</span>
              <div className="min-w-0 flex-1"><TonePinyin text={m.py} /><div className={`text-sm ${muted}`}>{m.note}</div></div>
              <SpeakBtn text={m.mw} />
            </div>
            <div className="mt-3 grid gap-1.5">
              {m.ex.map(([hz, py, vi]) => (
                <button key={hz} onClick={() => speakChinese(hz)} className="flex items-baseline justify-between gap-3 rounded-lg bg-gray-50 px-3 py-1.5 text-left hover:bg-gray-100 dark:bg-gray-800/60 dark:hover:bg-gray-800">
                  <span><span className="font-hanzi font-bold text-gray-900 dark:text-gray-100">{hz}</span> <TonePinyin text={py} className="text-xs" /></span>
                  <span className={`text-xs ${muted}`}>{vi}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TimeTab() {
  const [h, setH] = useState(14);
  const [m, setM] = useState(30);
  const [mo, setMo] = useState(12);
  const [d, setD] = useState(1);
  const t = timeToChinese(h, m);
  const per = periodOfDay(h);
  const mon = join(numberToChinese(mo));
  const day = join(numberToChinese(d));
  const dateHz = `${yearToChinese(2026).h}年${mon.h}月${day.h}号`;
  const sel = 'rounded-xl border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900';
  return (
    <div className="space-y-6">
      <div className={`${card} space-y-3`}>
        <h3 className="font-bold text-gray-900 dark:text-gray-100">Nói giờ</h3>
        <div className="flex flex-wrap items-center gap-2">
          <select value={h} onChange={(e) => setH(Number(e.target.value))} className={sel}>{Array.from({ length: 24 }, (_, i) => <option key={i} value={i}>{i} giờ</option>)}</select>
          <select value={m} onChange={(e) => setM(Number(e.target.value))} className={sel}>{Array.from({ length: 60 }, (_, i) => <option key={i} value={i}>{i} phút</option>)}</select>
          <span className="font-mono text-sm">{String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}</span>
        </div>
        <div className="flex items-center gap-3">
          <div>
            <div className="font-hanzi text-2xl font-bold text-gray-900 dark:text-gray-100">{per.h}{t.h}</div>
            <TonePinyin text={`${per.p} ${t.p}`} />
          </div>
          <SpeakBtn text={`${per.h}${t.h}`} />
        </div>
        <p className={`text-xs ${muted}`}>点 = giờ, 分 = phút, 刻 = 15 phút, 半 = rưỡi, 整 = tròn giờ. Giờ 2 đọc 两点. Muốn nói "kém": 差五分三点 (kém 5 phút 3 giờ).</p>
      </div>
      <div className={`${card} space-y-3`}>
        <h3 className="font-bold text-gray-900 dark:text-gray-100">Nói ngày tháng</h3>
        <div className="flex flex-wrap items-center gap-2">
          <select value={mo} onChange={(e) => setMo(Number(e.target.value))} className={sel}>{Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>Tháng {i + 1}</option>)}</select>
          <select value={d} onChange={(e) => setD(Number(e.target.value))} className={sel}>{Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>Ngày {i + 1}</option>)}</select>
        </div>
        <div className="flex items-center gap-3"><div className="font-hanzi text-2xl font-bold text-gray-900 dark:text-gray-100">{dateHz}</div><SpeakBtn text={dateHz} /></div>
        <p className={`text-xs ${muted}`}>Thứ tự: năm → tháng → ngày (年 → 月 → 号/日). Văn nói dùng 号, văn viết dùng 日. Năm đọc từng chữ số.</p>
        <button className={btnGhost} onClick={() => { setH(Math.floor(Math.random() * 24)); setM([0, 5, 15, 30, 45, 50][Math.floor(Math.random() * 6)]); }}>Giờ ngẫu nhiên</button>
      </div>
      <Section title="Tháng"><Grid rows={MONTHS} /></Section>
      <Section title="Thứ trong tuần"><Grid rows={WEEKDAYS} /></Section>
      <Section title="Từ chỉ thời điểm"><Grid rows={TIME_WORDS} /></Section>
      <Section title="Khoảng thời gian"><Grid rows={DURATIONS} /></Section>
    </div>
  );
}

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="space-y-2"><h3 className="font-bold text-gray-900 dark:text-gray-100">{title}</h3>{children}</div>
);

function Particles() {
  return (
    <div className="space-y-6">
      {PARTICLE_GROUPS.map((g) => (
        <Section key={g.title} title={g.title}>
          <div className="overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
            {g.rows.map(([w, wp, note, ex, exPy, vi], i) => (
              <div key={w} className={`flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-2.5 ${i % 2 ? 'bg-gray-50/60 dark:bg-gray-900/40' : 'bg-white dark:bg-gray-900/70'}`}>
                <button onClick={() => speakChinese(w.replace('…', ''))} className="font-hanzi w-28 shrink-0 text-left text-lg font-bold text-primary-600 dark:text-primary-400">{w}<span className="block text-xs font-normal text-gray-400">{wp}</span></button>
                <div className="min-w-[10rem] flex-1 text-sm text-gray-700 dark:text-gray-300">{note}</div>
                <button onClick={() => speakChinese(ex)} className="text-left text-sm"><span className="font-hanzi font-semibold text-gray-900 dark:text-gray-100">{ex}</span> <TonePinyin text={exPy} className="text-xs" /><span className={`block text-xs ${muted}`}>{vi}</span></button>
              </div>
            ))}
          </div>
        </Section>
      ))}
    </div>
  );
}
