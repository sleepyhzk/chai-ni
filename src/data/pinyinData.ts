/* Dữ liệu mục "Làm quen": thanh mẫu, vận mẫu, thanh điệu, quy tắc phát âm và các cặp âm dễ nhầm. */

/** [thanh mẫu, chữ mẫu, pinyin chữ mẫu, nghĩa, gợi ý cách đọc cho người Việt] */
export type SoundRow = readonly [string, string, string, string, string];

export interface SoundGroup {
  key: string;
  title: string;
  note: string;
  rows: SoundRow[];
}

export const INITIAL_GROUPS: SoundGroup[] = [
  {
    key: 'lip',
    title: 'Âm môi',
    note: 'b / p chỉ khác nhau ở hơi bật ra: b không bật hơi, p bật hơi mạnh (đặt tờ giấy trước miệng, p làm giấy bay).',
    rows: [
      ['b', '爸', 'bà', 'bố', 'Giống "p" trong "pa", không bật hơi.'],
      ['p', '爬', 'pá', 'leo', 'Giống "p" nhưng bật hơi mạnh ra ngoài.'],
      ['m', '妈', 'mā', 'mẹ', 'Giống "m" tiếng Việt.'],
      ['f', '发', 'fā', 'phát', 'Giống "ph" tiếng Việt (răng trên chạm môi dưới).'],
    ],
  },
  {
    key: 'tip',
    title: 'Âm đầu lưỡi',
    note: 'd / t và g / k cũng là cặp không bật hơi / bật hơi.',
    rows: [
      ['d', '大', 'dà', 'to', 'Giống "t" trong "tai", không bật hơi.'],
      ['t', '他', 'tā', 'anh ấy', 'Giống "th" nhưng bật hơi mạnh.'],
      ['n', '你', 'nǐ', 'bạn', 'Giống "n" tiếng Việt.'],
      ['l', '来', 'lái', 'đến', 'Giống "l" tiếng Việt.'],
    ],
  },
  {
    key: 'root',
    title: 'Âm gốc lưỡi',
    note: 'g không bật hơi, k bật hơi, h phát âm ở cổ họng, nhẹ hơn "kh".',
    rows: [
      ['g', '哥', 'gē', 'anh trai', 'Giống "c/k" trong "cá", không bật hơi.'],
      ['k', '可', 'kě', 'có thể', 'Giống "kh" nhưng bật hơi mạnh.'],
      ['h', '喝', 'hē', 'uống', 'Giống "h" nhưng ma sát mạnh ở cổ họng.'],
    ],
  },
  {
    key: 'flat',
    title: 'Âm mặt lưỡi (j q x)',
    note: 'Chỉ ghép với i, ü và các vận mẫu bắt đầu bằng i, ü. Môi hơi kéo ngang, mặt lưỡi áp vòm trên.',
    rows: [
      ['j', '鸡', 'jī', 'gà', 'Gần "ch" nhẹ, lưỡi bẹt, không bật hơi.'],
      ['q', '七', 'qī', 'bảy', 'Như j nhưng bật hơi mạnh.'],
      ['x', '西', 'xī', 'tây', 'Giữa "x" và "s", lưỡi bẹt, môi kéo ngang.'],
    ],
  },
  {
    key: 'curl',
    title: 'Âm uốn lưỡi (zh ch sh r)',
    note: 'Cong đầu lưỡi lên chạm hoặc gần vòm trên. Đây là nhóm khó nhất với người Việt, hãy nghe và nhại lại nhiều lần.',
    rows: [
      ['zh', '知', 'zhī', 'biết', 'Gần "tr" miền Bắc, uốn lưỡi, không bật hơi.'],
      ['ch', '吃', 'chī', 'ăn', 'Như zh nhưng bật hơi mạnh.'],
      ['sh', '师', 'shī', 'thầy', 'Gần "s" trong "sư", uốn lưỡi.'],
      ['r', '日', 'rì', 'ngày', 'Giữa "r" và "d" nhẹ, uốn lưỡi, rung dây thanh.'],
    ],
  },
  {
    key: 'blade',
    title: 'Âm đầu lưỡi phẳng (z c s)',
    note: 'Đầu lưỡi đặt sau răng cửa dưới, phát âm ở đầu lưỡi (khác nhóm uốn lưỡi ở trên).',
    rows: [
      ['z', '早', 'zǎo', 'sớm', 'Như "tz", đầu lưỡi phẳng, không bật hơi.'],
      ['c', '菜', 'cài', 'rau', 'Như z nhưng bật hơi mạnh.'],
      ['s', '四', 'sì', 'bốn', 'Gần "x" miền Nam, đầu lưỡi phẳng.'],
    ],
  },
  {
    key: 'semi',
    title: 'Bán nguyên âm (y w)',
    note: 'y và w là cách viết của i và u khi đứng đầu âm tiết (yī, wǒ).',
    rows: [
      ['y', '一', 'yī', 'một', 'Như "i" đầu âm, hơi lướt.'],
      ['w', '我', 'wǒ', 'tôi', 'Như "u/o" đầu âm, hơi lướt.'],
    ],
  },
];

export const FINAL_GROUPS: SoundGroup[] = [
  {
    key: 'single',
    title: 'Vận mẫu đơn',
    note: 'ü phát âm như "u" nhưng môi chu tròn, lưỡi để như khi đọc "i" (yú, nǚ, lǜ). Sau j q x, ü viết thành u (jù, qù, xué).',
    rows: [
      ['a', '啊', 'ā', 'a', 'Miệng mở rộng, giống "a".'],
      ['o', '喔', 'ō', 'ồ', 'Tròn môi, giống "ô".'],
      ['e', '鹅', 'é', 'ngỗng', 'Giống "ơ" kéo về phía sau, môi không tròn.'],
      ['i', '衣', 'yī', 'áo', 'Giống "i". Sau z c s / zh ch sh r thì đọc nhẹ như "ư" (四 sì, 是 shì).'],
      ['u', '乌', 'wū', 'đen, quạ', 'Giống "u", tròn môi.'],
      ['ü', '鱼', 'yú', 'cá', 'Tròn môi như "u" nhưng đặt lưỡi như "i".'],
      ['er', '二', 'èr', 'hai', 'Uốn đầu lưỡi lên khi đọc "ơ".'],
    ],
  },
  {
    key: 'compound',
    title: 'Vận mẫu kép',
    note: 'Trượt từ nguyên âm này sang nguyên âm kia, nguyên âm đầu đọc rõ hơn.',
    rows: [
      ['ai', '爱', 'ài', 'yêu', 'Gần "ai" tiếng Việt.'],
      ['ei', '黑', 'hēi', 'đen', 'Gần "ây" (êi).'],
      ['ao', '包', 'bāo', 'bao', 'Gần "ao".'],
      ['ou', '头', 'tóu', 'đầu', 'Gần "âu".'],
      ['ia', '家', 'jiā', 'nhà', 'i + a, lướt nhanh.'],
      ['ie', '些', 'xiē', 'một vài', 'i + ê.'],
      ['ua', '花', 'huā', 'hoa', 'u + a.'],
      ['uo', '我', 'wǒ', 'tôi', 'u + ô.'],
      ['üe', '月', 'yuè', 'tháng', 'ü + ê.'],
    ],
  },
  {
    key: 'triple',
    title: 'Vận mẫu ba',
    note: 'Nguyên âm giữa đọc rõ nhất, hai nguyên âm hai bên lướt nhanh.',
    rows: [
      ['iao', '小', 'xiǎo', 'nhỏ', 'i + a + o.'],
      ['iu', '六', 'liù', 'sáu', 'Thực chất là iou, giữa bị nuốt.'],
      ['uai', '快', 'kuài', 'nhanh', 'u + a + i.'],
      ['ui', '水', 'shuǐ', 'nước', 'Thực chất là uei, giữa bị nuốt.'],
    ],
  },
  {
    key: 'nasal',
    title: 'Vận mẫu mũi',
    note: 'Cuối -n: đầu lưỡi chạm lợi trên (như "n"). Cuối -ng: gốc lưỡi chạm ngạc mềm (như "ng"). Cặp an/ang, en/eng, in/ing dễ nhầm.',
    rows: [
      ['an', '安', 'ān', 'yên', 'Như "an".'],
      ['en', '门', 'mén', 'cửa', 'Như "ân/ơn".'],
      ['in', '心', 'xīn', 'tim', 'Như "in".'],
      ['ün', '云', 'yún', 'mây', 'ü + n.'],
      ['ang', '帮', 'bāng', 'giúp', 'Như "ang".'],
      ['eng', '朋', 'péng', 'bạn', 'Như "âng/ơng".'],
      ['ing', '星', 'xīng', 'sao', 'Như "inh/iêng".'],
      ['ong', '红', 'hóng', 'đỏ', 'Như "ung/ông".'],
      ['ian', '天', 'tiān', 'trời', 'i + an (đọc gần "iên").'],
      ['uan', '万', 'wàn', 'vạn', 'u + an.'],
      ['üan', '远', 'yuǎn', 'xa', 'ü + an.'],
      ['uen/un', '春', 'chūn', 'xuân', 'Viết un khi có thanh mẫu (chūn).'],
      ['iang', '亮', 'liàng', 'sáng', 'i + ang.'],
      ['uang', '黄', 'huáng', 'vàng', 'u + ang.'],
      ['iong', '用', 'yòng', 'dùng', 'i + ong.'],
    ],
  },
];

export const TONES: { n: number; mark: string; name: string; vn: string; shape: string; ex: { hz: string; py: string; vi: string }[] }[] = [
  { n: 1, mark: 'ā', name: 'Thanh 1 – ngang cao', vn: 'Cao và đều, giống giọng khi ngân dài "a——".', shape: '55', ex: [{ hz: '妈', py: 'mā', vi: 'mẹ' }, { hz: '天', py: 'tiān', vi: 'trời' }, { hz: '书', py: 'shū', vi: 'sách' }] },
  { n: 2, mark: 'á', name: 'Thanh 2 – lên', vn: 'Đi lên từ giữa lên cao, giống dấu sắc khi hỏi lại "á?".', shape: '35', ex: [{ hz: '麻', py: 'má', vi: 'gai, tê' }, { hz: '学', py: 'xué', vi: 'học' }, { hz: '人', py: 'rén', vi: 'người' }] },
  { n: 3, mark: 'ǎ', name: 'Thanh 3 – xuống rồi lên', vn: 'Hạ thấp rồi nhích lên, hơi giống dấu hỏi. Đứng giữa câu thường chỉ đọc nửa đầu (xuống thấp).', shape: '214', ex: [{ hz: '马', py: 'mǎ', vi: 'ngựa' }, { hz: '好', py: 'hǎo', vi: 'tốt' }, { hz: '水', py: 'shuǐ', vi: 'nước' }] },
  { n: 4, mark: 'à', name: 'Thanh 4 – xuống', vn: 'Rơi từ cao xuống thấp, dứt khoát như quát "à!".', shape: '51', ex: [{ hz: '骂', py: 'mà', vi: 'mắng' }, { hz: '大', py: 'dà', vi: 'to' }, { hz: '是', py: 'shì', vi: 'là' }] },
  { n: 5, mark: 'a', name: 'Khinh thanh – nhẹ', vn: 'Đọc nhẹ và ngắn, không có dấu, độ cao tùy âm tiết trước.', shape: '·', ex: [{ hz: '妈妈', py: 'mā ma', vi: 'mẹ' }, { hz: '吗', py: 'ma', vi: 'không? (hỏi)' }, { hz: '我们', py: 'wǒ men', vi: 'chúng tôi' }] },
];

export interface PronLesson {
  key: string;
  title: string;
  intro: string[];
  rules: string[];
  /** [chữ Hán, pinyin, nghĩa, ghi chú ngắn] */
  examples: readonly [string, string, string, string][];
}

export const PRON_LESSONS: PronLesson[] = [
  {
    key: 'tone-change',
    title: 'Biến điệu thanh 3',
    intro: [
      'Hai thanh 3 đứng liền nhau thì âm tiết đầu đổi thành thanh 2. Viết vẫn giữ dấu thanh 3 nhưng đọc là thanh 2.',
      'Ba thanh 3 liên tiếp: thường đọc 2 – 2 – 3 hoặc 2 – 3 – 3 tùy cách ngắt nhịp.',
    ],
    rules: ['3 + 3 → 2 + 3', 'Thanh 3 đứng trước thanh 1, 2, 4 hoặc khinh thanh: chỉ đọc nửa thấp (半三声).'],
    examples: [
      ['你好', 'nǐ hǎo', 'xin chào', 'đọc ní hǎo'],
      ['可以', 'kě yǐ', 'có thể', 'đọc ké yǐ'],
      ['水果', 'shuǐ guǒ', 'trái cây', 'đọc shuí guǒ'],
      ['老师', 'lǎo shī', 'thầy cô', 'thanh 3 nửa thấp'],
      ['很好', 'hěn hǎo', 'rất tốt', 'đọc hén hǎo'],
    ],
  },
  {
    key: 'bu-yi',
    title: 'Biến điệu của 不 và 一',
    intro: [
      '不 (bù) đọc thành bú khi đứng trước âm tiết thanh 4.',
      '一 (yī) đọc yí trước thanh 4, đọc yì trước thanh 1, 2, 3. Khi đứng một mình, đếm số hoặc đứng cuối từ thì giữ yī.',
    ],
    rules: ['不 + thanh 4 → bú', '一 + thanh 4 → yí; 一 + thanh 1/2/3 → yì'],
    examples: [
      ['不是', 'bú shì', 'không phải', 'bù → bú'],
      ['不去', 'bú qù', 'không đi', 'bù → bú'],
      ['不好', 'bù hǎo', 'không tốt', 'giữ bù'],
      ['一个', 'yí gè', 'một cái', 'yī → yí'],
      ['一天', 'yì tiān', 'một ngày', 'yī → yì'],
      ['一起', 'yì qǐ', 'cùng nhau', 'yī → yì'],
    ],
  },
  {
    key: 'retroflex',
    title: 'Phân biệt z c s, zh ch sh và j q x',
    intro: [
      'Ba nhóm này dễ nhầm nhất. z c s: đầu lưỡi phẳng sau răng cửa. zh ch sh: cong đầu lưỡi lên. j q x: mặt lưỡi áp vòm cứng, môi kéo ngang, chỉ đi với i và ü.',
      'Mẹo: luyện từng cặp theo thứ tự không bật hơi rồi bật hơi (z–c, zh–ch, j–q).',
    ],
    rules: ['z / zh / j: không bật hơi', 'c / ch / q: bật hơi mạnh'],
    examples: [
      ['早', 'zǎo', 'sớm', 'z'],
      ['找', 'zhǎo', 'tìm', 'zh'],
      ['菜', 'cài', 'rau', 'c'],
      ['四', 'sì', 'bốn', 's'],
      ['是', 'shì', 'là', 'sh'],
      ['七', 'qī', 'bảy', 'q'],
      ['西', 'xī', 'tây', 'x'],
    ],
  },
  {
    key: 'ueu',
    title: 'ü và các vận mẫu khó',
    intro: [
      'ü: giữ lưỡi như đọc "i" rồi chu tròn môi. Sau j, q, x, y thì viết u nhưng vẫn đọc là ü (去 qù, 学 xué, 鱼 yú).',
      'Chỉ sau n và l mới phân biệt u và ü trên chữ viết: nǚ (女) khác nǔ (努), lǜ (绿) khác lù (路).',
    ],
    rules: ['j q x y + ü → viết u', 'n, l + ü giữ dấu hai chấm'],
    examples: [
      ['女', 'nǚ', 'nữ', 'ü'],
      ['绿', 'lǜ', 'xanh lá', 'ü'],
      ['去', 'qù', 'đi', 'viết u, đọc ü'],
      ['鱼', 'yú', 'cá', 'viết u, đọc ü'],
      ['路', 'lù', 'đường', 'u thường'],
    ],
  },
  {
    key: 'neutral-er',
    title: 'Khinh thanh và âm uốn lưỡi (儿化)',
    intro: [
      'Khinh thanh xuất hiện ở âm tiết thứ hai của nhiều từ lặp hoặc từ thông dụng, đọc ngắn và nhẹ, không viết dấu.',
      'Nhi hóa (儿化): thêm 儿 cuối từ, đọc như uốn lưỡi ở âm cuối, thường gặp ở giọng Bắc Kinh. Trên bàn phím pinyin gõ r.',
    ],
    rules: ['Từ lặp: 妈妈 mā ma, 爸爸 bà ba', '一点儿 yì diǎnr, 玩儿 wánr'],
    examples: [
      ['妈妈', 'mā ma', 'mẹ', 'khinh thanh'],
      ['朋友', 'péng you', 'bạn', 'khinh thanh'],
      ['谢谢', 'xiè xie', 'cảm ơn', 'khinh thanh'],
      ['一点儿', 'yì diǎnr', 'một chút', 'nhi hóa'],
      ['玩儿', 'wánr', 'chơi', 'nhi hóa'],
    ],
  },
];

/** Cặp dễ nhầm: [chữ A, pinyin A, nghĩa A, chữ B, pinyin B, nghĩa B, nhóm] */
export type PairRow = readonly [string, string, string, string, string, string, string];

export const MINIMAL_PAIRS: PairRow[] = [
  ['爸', 'bà', 'bố', '怕', 'pà', 'sợ', 'b / p'],
  ['多', 'duō', 'nhiều', '脱', 'tuō', 'cởi', 'd / t'],
  ['个', 'gè', 'cái', '课', 'kè', 'bài học', 'g / k'],
  ['早', 'zǎo', 'sớm', '找', 'zhǎo', 'tìm', 'z / zh'],
  ['次', 'cì', 'lần', '吃', 'chī', 'ăn', 'c / ch'],
  ['四', 'sì', 'bốn', '是', 'shì', 'là', 's / sh'],
  ['鸡', 'jī', 'gà', '七', 'qī', 'bảy', 'j / q'],
  ['七', 'qī', 'bảy', '西', 'xī', 'tây', 'q / x'],
  ['你', 'nǐ', 'bạn', '里', 'lǐ', 'trong', 'n / l'],
  ['山', 'shān', 'núi', '上', 'shàng', 'trên', 'an / ang'],
  ['心', 'xīn', 'tim', '星', 'xīng', 'sao', 'in / ing'],
  ['鱼', 'yú', 'cá', '无', 'wú', 'không có', 'ü / u'],
  ['女', 'nǚ', 'nữ', '努', 'nǔ', 'cố gắng', 'ü / u'],
  ['买', 'mǎi', 'mua', '卖', 'mài', 'bán', 'thanh 3 / thanh 4'],
  ['妈', 'mā', 'mẹ', '马', 'mǎ', 'ngựa', 'thanh 1 / thanh 3'],
  ['麻', 'má', 'gai, tê', '骂', 'mà', 'mắng', 'thanh 2 / thanh 4'],
  ['水饺', 'shuǐ jiǎo', 'sủi cảo', '睡觉', 'shuì jiào', 'đi ngủ', 'thanh điệu'],
  ['问', 'wèn', 'hỏi', '玩', 'wán', 'chơi', 'e / a'],
];
