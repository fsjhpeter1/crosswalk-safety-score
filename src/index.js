/**
 * Score an intersection from object detections.
 * @param {Array<{label:string,confidence?:number}>} detections
 * @returns {{score:number,grade:string,counts:object,advice:string[]}}
 */
export function scoreIntersection(detections = []) {
  const counts = { crosswalk: 0, trafficLight: 0, pedestrian: 0, vehicle: 0, other: 0 };
  for (const d of detections) {
    if (!d || typeof d.label !== 'string') continue;
    if (typeof d.confidence === 'number' && d.confidence < 0.35) continue;
    const label = d.label.toLowerCase();
    if (label.includes('crosswalk') || label.includes('zebra')) counts.crosswalk++;
    else if (label.includes('traffic') && label.includes('light')) counts.trafficLight++;
    else if (label.includes('person') || label.includes('pedestrian')) counts.pedestrian++;
    else if (/(car|truck|bus|motorcycle|bicycle)/.test(label)) counts.vehicle++;
    else counts.other++;
  }
  let score = 0;
  if (counts.crosswalk > 0) score += 40;
  if (counts.trafficLight > 0) score += 35;
  if (counts.pedestrian > 0) score += 10;
  if (counts.vehicle === 0) score += 15;
  else if (counts.vehicle <= 3) score += 8;
  const advice = [];
  if (!counts.crosswalk) advice.push('No crosswalk detected: check markings or camera angle.');
  if (!counts.trafficLight) advice.push('No traffic light detected: verify signal visibility.');
  if (counts.vehicle > 3) advice.push('Many vehicles detected: consider a pedestrian refuge island.');
  if (!advice.length) advice.push('Basic pedestrian infrastructure detected.');
  const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : 'D';
  return { score, grade, counts, advice };
}
export default scoreIntersection;
