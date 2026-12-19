const BLOOM_LABELS: Record<string, string> = {
  B11: '記憶瞭解 × 事實',
  B12: '記憶瞭解 × 概念',
  B13: '記憶瞭解 × 程序',
  B21: '應用 × 事實',
  B22: '應用 × 概念',
  B23: '應用 × 程序',
  B31: '分析 × 事實',
  B32: '分析 × 概念',
  B33: '分析 × 程序',
  B41: '評價 × 事實',
  B42: '評價 × 概念',
  B43: '評價 × 程序',
};

const KNOWLEDGE_CARD_TYPE_LABELS: Record<string, string> = {
  keyword: '關鍵字',
  function: '函式',
  concept: '概念',
  syntax: '語法',
  example: '範例',
  method: '方法',
  class: '類別',
};

export function getBloomLabel(code?: string | null): string {
  if (!code) return '';
  const normalized = code.toUpperCase();
  return BLOOM_LABELS[normalized] ?? normalized;
}

export function getBloomDisplayLabel(code?: string | null): string {
  if (!code) return '';
  const normalized = code.toUpperCase();
  const label = getBloomLabel(normalized);
  return label === normalized ? normalized : `${normalized}｜${label}`;
}

export function getKnowledgeCardTypeLabel(type?: string | null): string {
  if (!type) return '';
  const normalized = type.trim().toLowerCase();
  return KNOWLEDGE_CARD_TYPE_LABELS[normalized] ?? type;
}
