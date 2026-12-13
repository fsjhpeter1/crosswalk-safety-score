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
