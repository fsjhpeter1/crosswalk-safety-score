export const DEFAULT_WEIGHTS = Object.freeze({
  crosswalk: 40,
  trafficLight: 35,
  pedestrian: 10,
  noVehicle: 15,
  fewVehicles: 8,
});

const RISK_LEVELS = [
  { min: 85, grade: 'A', level: 'low', label: '低風險', description: '斑馬線與號誌等基本行人設施齊全，仍應注意轉彎車輛。' },
  { min: 70, grade: 'B', level: 'moderate', label: '中低風險', description: '主要設施大致齊全，但仍有可改善項目。' },
  { min: 50, grade: 'C', level: 'elevated', label: '中高風險', description: '缺少部分關鍵設施或車流較多，行人需特別留意。' },
  { min: 0, grade: 'D', level: 'high', label: '高風險', description: '關鍵行人設施不足，建議優先檢查標線、號誌與拍攝角度。' },
];

/** Explain the risk level for a 0–100 score (or a result object). */
export function explainRisk(scoreOrResult) {
  const score = typeof scoreOrResult === 'object' && scoreOrResult !== null
    ? Number(scoreOrResult.score) : Number(scoreOrResult);
  if (!Number.isFinite(score)) throw new TypeError('score must be a number');
  const clamped = Math.max(0, Math.min(100, score));
  const found = RISK_LEVELS.find((r) => clamped >= r.min);
  return { score: clamped, grade: found.grade, level: found.level, label: found.label, description: found.description };
}

function resolveWeights(weights) {
  const merged = { ...DEFAULT_WEIGHTS, ...(weights || {}) };
  for (const [key, value] of Object.entries(merged)) {
    if (!Number.isFinite(value) || value < 0) throw new TypeError(`weight "${key}" must be a non-negative number`);
  }
  return merged;
}

/**
 * Score an intersection from object detections.
 * @param {Array<{label:string,confidence?:number}>} detections
 * @param {{weights?:object,minConfidence?:number,fewVehicleMax?:number}} [options]
 *   weights: partial override of DEFAULT_WEIGHTS. Scores are clamped to 0–100.
 */
export function scoreIntersection(detections = [], options = {}) {
  if (!Array.isArray(detections)) throw new TypeError('detections must be an array');
  const weights = resolveWeights(options.weights);
  const minConfidence = options.minConfidence ?? 0.35;
  const fewVehicleMax = options.fewVehicleMax ?? 3;
  const counts = { crosswalk: 0, trafficLight: 0, pedestrian: 0, vehicle: 0, other: 0 };
  for (const d of detections) {
    if (!d || typeof d.label !== 'string') continue;
    if (typeof d.confidence === 'number' && d.confidence < minConfidence) continue;
    const label = d.label.toLowerCase();
    if (label.includes('crosswalk') || label.includes('zebra')) counts.crosswalk++;
    else if (label.includes('traffic') && label.includes('light')) counts.trafficLight++;
    else if (label.includes('person') || label.includes('pedestrian')) counts.pedestrian++;
    else if (/(car|truck|bus|motorcycle|bicycle)/.test(label)) counts.vehicle++;
    else counts.other++;
  }
  const breakdown = {
    crosswalk: counts.crosswalk > 0 ? weights.crosswalk : 0,
    trafficLight: counts.trafficLight > 0 ? weights.trafficLight : 0,
    pedestrian: counts.pedestrian > 0 ? weights.pedestrian : 0,
    vehicle: counts.vehicle === 0 ? weights.noVehicle
      : counts.vehicle <= fewVehicleMax ? weights.fewVehicles : 0,
  };
  const raw = Object.values(breakdown).reduce((a, b) => a + b, 0);
  const score = Math.max(0, Math.min(100, Math.round(raw)));
  const advice = [];
  if (!counts.crosswalk) advice.push('No crosswalk detected: check markings or camera angle.');
  if (!counts.trafficLight) advice.push('No traffic light detected: verify signal visibility.');
  if (counts.vehicle > fewVehicleMax) advice.push('Many vehicles detected: consider a pedestrian refuge island.');
  if (!advice.length) advice.push('Basic pedestrian infrastructure detected.');
  const risk = explainRisk(score);
  return { score, grade: risk.grade, risk, counts, breakdown, weights, advice };
}

/**
 * Score many intersections at once.
 * Items may be detection arrays, or { id, detections, options } objects.
 * @returns {Array<{id:*,score:number,grade:string,risk:object,counts:object,breakdown:object,weights:object,advice:string[]}>}
 */
export function batchScore(items = [], sharedOptions = {}) {
  if (!Array.isArray(items)) throw new TypeError('items must be an array');
  return items.map((item, index) => {
    if (Array.isArray(item)) return { id: index, ...scoreIntersection(item, sharedOptions) };
    const options = { ...sharedOptions, ...(item.options || {}),
      weights: { ...(sharedOptions.weights || {}), ...((item.options || {}).weights || {}) } };
    return { id: item.id ?? index, ...scoreIntersection(item.detections || [], options) };
  });
}

/**
 * Summarise a score history (numbers, or result objects with .score,
 * optionally .timestamp/.date). Direction uses first→last delta;
 * slope is a least-squares fit per step.
 */
export function historyTrend(history = []) {
  if (!Array.isArray(history)) throw new TypeError('history must be an array');
  const scores = history.map((h) => (typeof h === 'number' ? h : Number(h?.score)))
    .filter((s) => Number.isFinite(s));
  if (!scores.length) {
    return { count: 0, average: null, min: null, max: null, first: null, last: null,
      delta: null, slope: null, direction: 'unknown', label: '無資料' };
  }
  const n = scores.length;
  const average = scores.reduce((a, b) => a + b, 0) / n;
  const delta = scores[n - 1] - scores[0];
  let slope = 0;
  if (n > 1) {
    const meanX = (n - 1) / 2;
    const num = scores.reduce((a, y, x) => a + (x - meanX) * (y - average), 0);
    const den = scores.reduce((a, _y, x) => a + (x - meanX) ** 2, 0);
    slope = den === 0 ? 0 : num / den;
  }
  const direction = delta > 2 ? 'improving' : delta < -2 ? 'declining' : 'stable';
  const label = direction === 'improving' ? '改善中' : direction === 'declining' ? '變差中' : '大致穩定';
  const round2 = (v) => Math.round(v * 100) / 100;
  return { count: n, average: round2(average), min: Math.min(...scores), max: Math.max(...scores),
    first: scores[0], last: scores[n - 1], delta, slope: round2(slope), direction, label };
}

/** Format a result as a plain-text report (for CLI / logs). */
export function formatScoreReport(result) {
  const r = result && typeof result.score === 'number' ? result : scoreIntersection(result || []);
  const lines = [
    `Intersection safety score: ${r.score}/100 (grade ${r.grade}, ${r.risk?.label ?? explainRisk(r.score).label})`,
    `Counts: crosswalk=${r.counts.crosswalk} trafficLight=${r.counts.trafficLight} pedestrian=${r.counts.pedestrian} vehicle=${r.counts.vehicle} other=${r.counts.other}`,
    ...r.advice.map((a) => `- ${a}`),
  ];
  return lines.join('\n');
}

/**
 * CLI example helper: parse labels from argv and return a report string.
 * e.g. runCliExample(['crosswalk', 'traffic light', 'car:0.9'])
 * A trailing :confidence (0–1) is honoured. `--json` returns JSON.
 */
export function runCliExample(argv = []) {
  const args = [...argv];
  const asJson = args.includes('--json');
  const detections = args.filter((a) => a !== '--json').map((arg) => {
    const m = String(arg).match(/^(.*?)(?::(\d*\.?\d+))?$/);
    const detection = { label: m[1].replace(/[-_]/g, ' ') };
    if (m[2] !== undefined) detection.confidence = Number(m[2]);
    return detection;
  });
  const result = scoreIntersection(detections);
  return asJson ? JSON.stringify(result, null, 2) : formatScoreReport(result);
}

export default scoreIntersection;
