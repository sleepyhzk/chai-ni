import { stripTones } from './typing';

const MARKS: Record<string, string> = {
  a: 'āáǎà', e: 'ēéěè', i: 'īíǐì', o: 'ōóǒò', u: 'ūúǔù', ü: 'ǖǘǚǜ',
};

/** "ma1" -> "mā", "nv3" -> "nǚ". Chấp nhận cả pinyin đã có dấu. Âm tiết không có số giữ nguyên. */
export function applyToneNumbers(input: string): string {
  return input
    .toLowerCase()
    .replace(/u:/g, 'ü')
    .replace(/v/g, 'ü')
    .replace(/([a-zü]+)([1-5])/g, (_m, syl: string, d: string) => {
      const t = Number(d);
      if (t === 5) return syl;
      let idx = syl.search(/[ae]/);
      if (idx < 0) idx = syl.indexOf('ou') >= 0 ? syl.indexOf('o') : -1;
      if (idx < 0) {
        for (let i = syl.length - 1; i >= 0; i--) {
          if ('iouü'.includes(syl[i])) { idx = i; break; }
        }
      }
      if (idx < 0) return syl;
      const base = syl[idx];
      return syl.slice(0, idx) + MARKS[base][t - 1] + syl.slice(idx + 1);
    });
}

/** So khớp có tính thanh điệu: bỏ khoảng trắng và dấu nháy, gộp nhi hóa "er" ở cuối. */
export function normalizeTonal(s: string): string {
  return applyToneNumbers(s)
    .normalize('NFC')
    .replace(/[\s'’,.!?;:，。！？；：]/g, '');
}

export function samePinyin(input: string, expected: string, withTone: boolean): boolean {
  const variants = (x: string) => {
    const v = [x];
    if (x.endsWith('er') && x.length > 3) v.push(x.slice(0, -2) + 'r');
    if (x.endsWith('r') && !x.endsWith('er')) v.push(x.slice(0, -1) + 'er');
    return v;
  };
  if (!withTone) {
    const a = stripTones(input).replace(/v/g, 'u');
    return variants(stripTones(expected)).includes(a);
  }
  return variants(normalizeTonal(expected)).includes(normalizeTonal(input));
}
