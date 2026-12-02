/** Đọc số tiếng Trung: trả về chữ Hán và pinyin (không đổi điệu 一 / 不). */
export interface Tok { h: string; p: string }

const D: Tok[] = [
  { h: '零', p: 'líng' }, { h: '一', p: 'yī' }, { h: '二', p: 'èr' }, { h: '三', p: 'sān' }, { h: '四', p: 'sì' },
  { h: '五', p: 'wǔ' }, { h: '六', p: 'liù' }, { h: '七', p: 'qī' }, { h: '八', p: 'bā' }, { h: '九', p: 'jiǔ' },
];
const LIANG: Tok = { h: '两', p: 'liǎng' };
const U: Record<string, Tok> = {
  十: { h: '十', p: 'shí' }, 百: { h: '百', p: 'bǎi' }, 千: { h: '千', p: 'qiān' }, 万: { h: '万', p: 'wàn' }, 亿: { h: '亿', p: 'yì' },
};

/** Đọc số 1..9999. `lead` = đứng đầu cả số (10–19 đọc 十…, không đọc 一十…). */
function sec(n: number, lead: boolean): Tok[] {
  const ds = [Math.floor(n / 1000) % 10, Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10];
  const units = ['千', '百', '十', ''];
  const out: Tok[] = [];
  let started = false;
  let zero = false;
  ds.forEach((d, i) => {
    if (d === 0) { if (started) zero = true; return; }
    if (zero) out.push(D[0]);
    zero = false;
    const tens = units[i] === '十';
    if (!(lead && !started && tens && d === 1)) out.push(d === 2 && units[i] === '千' ? LIANG : D[d]);
    if (units[i]) out.push(U[units[i]]);
    started = true;
  });
  return out;
}

function conv(n: number, lead: boolean): Tok[] {
  if (n >= 1e8) {
    const hi = Math.floor(n / 1e8);
    const r = n % 1e8;
    const head = hi === 2 ? [LIANG] : conv(hi, lead);
    const out = [...head, U['亿']];
    if (r > 0) { if (r < 1e7) out.push(D[0]); out.push(...conv(r, false)); }
    return out;
  }
  if (n >= 1e4) {
    const hi = Math.floor(n / 1e4);
    const r = n % 1e4;
    const head = hi === 2 ? [LIANG] : conv(hi, lead);
    const out = [...head, U['万']];
    if (r > 0) { if (r < 1000) out.push(D[0]); out.push(...sec(r, false)); }
    return out;
  }
  return sec(n, lead);
}

export function numberToChinese(n: number): Tok[] {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999_999) return [];
  if (n === 0) return [D[0]];
  return conv(n, true);
}

export const join = (t: Tok[]) => ({ h: t.map((x) => x.h).join(''), p: t.map((x) => x.p).join(' ') });

/** Năm đọc từng chữ số: 2026 -> 二〇二六. */
export function yearToChinese(y: number): { h: string; p: string } {
  const t = String(y).split('').map((c) => (c === '0' ? { h: '〇', p: 'líng' } : D[Number(c)]));
  return join(t);
}

/** Cách nói giờ: 2:05 -> 两点零五分, 2:30 -> 两点半, 2:15 -> 两点一刻. */
export function timeToChinese(h: number, m: number): { h: string; p: string } {
  const hour = h % 12 === 0 ? 12 : h % 12;
  const ht: Tok[] = hour === 2 ? [LIANG] : numberToChinese(hour);
  const out: Tok[] = [...ht, { h: '点', p: 'diǎn' }];
  if (m === 0) out.push({ h: '整', p: 'zhěng' });
  else if (m === 30) out.push({ h: '半', p: 'bàn' });
  else if (m === 15) out.push(D[1], { h: '刻', p: 'kè' });
  else if (m === 45) out.push(D[3], { h: '刻', p: 'kè' });
  else {
    if (m < 10) out.push(D[0]);
    out.push(...numberToChinese(m), { h: '分', p: 'fēn' });
  }
  return join(out);
}

export function periodOfDay(h: number): { h: string; p: string } {
  if (h < 5) return { h: '凌晨', p: 'líng chén' };
  if (h < 9) return { h: '早上', p: 'zǎo shang' };
  if (h < 12) return { h: '上午', p: 'shàng wǔ' };
  if (h < 13) return { h: '中午', p: 'zhōng wǔ' };
  if (h < 18) return { h: '下午', p: 'xià wǔ' };
  return { h: '晚上', p: 'wǎn shang' };
}
