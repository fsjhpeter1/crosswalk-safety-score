# crosswalk-safety-score

Score intersection safety from object detections (crosswalk, traffic light,
pedestrian, vehicle). Built for school traffic-safety projects in Taiwan:
feed detections from any model (YOLO, Roboflow, ONNX Runtime Web, …) and get
a 0–100 score, a grade, counts, and plain-language advice.

## Install

```bash
npm install crosswalk-safety-score
```

## Usage

```js
import { scoreIntersection } from 'crosswalk-safety-score';

const result = scoreIntersection([
  { label: 'crosswalk', confidence: 0.91 },
  { label: 'traffic light', confidence: 0.87 },
  { label: 'person', confidence: 0.79 },
  { label: 'car', confidence: 0.83 },
]);

console.log(result);
// { score: 93, grade: 'A',
//   counts: { crosswalk: 1, trafficLight: 1, pedestrian: 1, vehicle: 1, other: 0 },
//   advice: ['Basic pedestrian infrastructure detected.'] }
```

## Scoring

| Signal | Points |
| --- | --- |
| Crosswalk detected | 40 |
| Traffic light detected | 35 |
| Pedestrian detected | 10 |
| No vehicles / few vehicles | 15 / 8 |

Detections below 0.35 confidence are ignored.

## Test

```bash
npm test
```

## License

MIT

## More features (v0.2.0)

```js
import { scoreIntersection, batchScore, historyTrend, explainRisk } from 'crosswalk-safety-score';

// Custom weights / confidence threshold (partial override, score clamped 0–100)
scoreIntersection(detections, { weights: { crosswalk: 50, trafficLight: 30 }, minConfidence: 0.5 });
// result also includes breakdown, weights and risk { grade, level, label, description }

// Batch scoring (arrays, or named items)
batchScore([
  [{ label: 'crosswalk' }, { label: 'traffic light' }],
  { id: 'school-gate', detections: [{ label: 'person' }] },
]);

// History trend: average / min / max / delta / slope / direction
historyTrend([50, 60, 70, 80]);
// { count: 4, average: 65, delta: 30, slope: 10, direction: 'improving', label: '改善中', … }

explainRisk(90); // { grade: 'A', level: 'low', label: '低風險', description: '…' }
```

Risk levels: A ≥85 低風險 · B ≥70 中低風險 · C ≥50 中高風險 · D <50 高風險.

### CLI example

```bash
node examples/cli.mjs crosswalk traffic-light person car:0.9
node examples/cli.mjs crosswalk traffic-light --json
```
