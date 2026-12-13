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
