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
