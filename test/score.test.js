import test from 'node:test';
import assert from 'node:assert/strict';
import { scoreIntersection } from '../src/index.js';

test('full infrastructure scores A', () => {
  const r = scoreIntersection([
    { label: 'crosswalk', confidence: 0.9 },
    { label: 'traffic light', confidence: 0.88 },
    { label: 'person', confidence: 0.8 },
  ]);
  assert.equal(r.score, 100);
  assert.equal(r.grade, 'A');
});

test('empty detections score low with advice', () => {
  const r = scoreIntersection([]);
  assert.equal(r.grade, 'D');
  assert.ok(r.advice.length >= 2);
});

test('low-confidence detections are ignored', () => {
  const r = scoreIntersection([{ label: 'crosswalk', confidence: 0.1 }]);
  assert.equal(r.counts.crosswalk, 0);
});

import { batchScore, historyTrend, explainRisk, runCliExample, formatScoreReport, DEFAULT_WEIGHTS } from '../src/index.js';

test('custom weights change the score and breakdown', () => {
  const r = scoreIntersection([{ label: 'crosswalk' }], { weights: { crosswalk: 10, noVehicle: 0 } });
  assert.equal(r.score, 10);
  assert.equal(r.breakdown.crosswalk, 10);
  assert.equal(DEFAULT_WEIGHTS.crosswalk, 40);
  assert.throws(() => scoreIntersection([], { weights: { crosswalk: -1 } }), TypeError);
});

test('custom minConfidence', () => {
  const r = scoreIntersection([{ label: 'crosswalk', confidence: 0.2 }], { minConfidence: 0.1 });
  assert.equal(r.counts.crosswalk, 1);
});

test('batchScore handles arrays and named items', () => {
  const out = batchScore([
    [{ label: 'crosswalk' }, { label: 'traffic light' }],
    { id: 'gate-a', detections: [] },
  ]);
  assert.equal(out.length, 2);
  assert.equal(out[0].id, 0);
  assert.equal(out[1].id, 'gate-a');
  assert.ok(out[0].score > out[1].score);
});

test('historyTrend summarises direction and slope', () => {
  const t = historyTrend([50, 60, 70, 80]);
  assert.equal(t.direction, 'improving');
  assert.equal(t.delta, 30);
  assert.equal(t.average, 65);
  assert.equal(t.slope, 10);
  assert.equal(historyTrend([{ score: 80 }, { score: 60 }]).direction, 'declining');
  assert.equal(historyTrend([]).direction, 'unknown');
});

test('explainRisk gives grade, level and Chinese label', () => {
  assert.deepEqual(
    (({ grade, level, label }) => ({ grade, level, label }))(explainRisk(90)),
    { grade: 'A', level: 'low', label: '低風險' });
  assert.equal(explainRisk(10).level, 'high');
  assert.equal(scoreIntersection([]).risk.level, 'high');
});

test('CLI example parses labels, confidence and --json', () => {
  const text = runCliExample(['crosswalk', 'traffic-light', 'car:0.9']);
  assert.match(text, /score: 83\/100/);
  const parsed = JSON.parse(runCliExample(['crosswalk', '--json']));
  assert.equal(parsed.counts.crosswalk, 1);
  assert.match(formatScoreReport(scoreIntersection([])), /grade D/);
});
