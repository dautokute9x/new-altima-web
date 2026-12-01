// 47 prefectures -> 8 regions. Region labels live in the i18n dictionaries as `region.<key>`.
const REGIONS = {
  hokkaido: ['北海道'],
  tohoku: ['青森県', '岩手県', '宮城県', '秋田県', '山形県', '福島県'],
  kanto: ['茨城県', '栃木県', '群馬県', '埼玉県', '千葉県', '東京都', '神奈川県'],
  chubu: ['新潟県', '富山県', '石川県', '福井県', '山梨県', '長野県', '岐阜県', '静岡県', '愛知県'],
  kinki: ['三重県', '滋賀県', '京都府', '大阪府', '兵庫県', '奈良県', '和歌山県'],
  chugoku: ['鳥取県', '島根県', '岡山県', '広島県', '山口県'],
  shikoku: ['徳島県', '香川県', '愛媛県', '高知県'],
  kyushu: ['福岡県', '佐賀県', '長崎県', '熊本県', '大分県', '宮崎県', '鹿児島県', '沖縄県'],
};
export const REGION_KEYS = Object.keys(REGIONS);
const BY_PREF = new Map(Object.entries(REGIONS).flatMap(([k, ps]) => ps.map((p) => [p, k])));

// Accepts the full name (東京都) or without the suffix (東京); returns '' when unknown.
export function regionOf(name = '') {
  const n = String(name).trim();
  if (BY_PREF.has(n)) return BY_PREF.get(n);
  if (n.length < 2) return '';
  for (const [p, k] of BY_PREF) if (p.slice(0, -1) === n) return k;
  return '';
}

const ROMAJI = {'北海道': 'Hokkaido', '青森県': 'Aomori', '岩手県': 'Iwate', '宮城県': 'Miyagi', '秋田県': 'Akita', '山形県': 'Yamagata', '福島県': 'Fukushima', '茨城県': 'Ibaraki', '栃木県': 'Tochigi', '群馬県': 'Gunma', '埼玉県': 'Saitama', '千葉県': 'Chiba', '東京都': 'Tokyo', '神奈川県': 'Kanagawa', '新潟県': 'Niigata', '富山県': 'Toyama', '石川県': 'Ishikawa', '福井県': 'Fukui', '山梨県': 'Yamanashi', '長野県': 'Nagano', '岐阜県': 'Gifu', '静岡県': 'Shizuoka', '愛知県': 'Aichi', '三重県': 'Mie', '滋賀県': 'Shiga', '京都府': 'Kyoto', '大阪府': 'Osaka', '兵庫県': 'Hyogo', '奈良県': 'Nara', '和歌山県': 'Wakayama', '鳥取県': 'Tottori', '島根県': 'Shimane', '岡山県': 'Okayama', '広島県': 'Hiroshima', '山口県': 'Yamaguchi', '徳島県': 'Tokushima', '香川県': 'Kagawa', '愛媛県': 'Ehime', '高知県': 'Kochi', '福岡県': 'Fukuoka', '佐賀県': 'Saga', '長崎県': 'Nagasaki', '熊本県': 'Kumamoto', '大分県': 'Oita', '宮崎県': 'Miyazaki', '鹿児島県': 'Kagoshima', '沖縄県': 'Okinawa'};

// vi/id/my/en show "Kanagawa (神奈川県)"; ja shows the prefecture as is. Unknown names pass through.
export function placeName(lang, name = '') {
  const n = String(name ?? '').trim();
  const full = BY_PREF.has(n) ? n : [...BY_PREF.keys()].find((p) => n.length > 1 && p.slice(0, -1) === n);
  return lang === 'ja' || !full ? n : `${ROMAJI[full]} (${full})`;
}
