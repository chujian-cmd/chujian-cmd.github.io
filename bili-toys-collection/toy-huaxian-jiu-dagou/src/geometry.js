export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const lengthOf = points => points.slice(1).reduce((sum, p, i) => sum + distance(points[i], p), 0);
export function pointSegment(p, a, b) {
  const dx = b.x - a.x, dy = b.y - a.y, d = dx * dx + dy * dy;
  const t = d ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / d)) : 0;
  return distance(p, { x: a.x + dx * t, y: a.y + dy * t });
}
export function simplify(points, epsilon = 2) {
  if (points.length < 3) return points.map(p => ({ ...p }));
  let index = 0, max = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const d = pointSegment(points[i], points[0], points.at(-1));
    if (d > max) { max = d; index = i; }
  }
  if (max <= epsilon) return [{ ...points[0] }, { ...points.at(-1) }];
  return [...simplify(points.slice(0, index + 1), epsilon).slice(0, -1), ...simplify(points.slice(index), epsilon)];
}
export function localPoint(p, box) {
  const cos = Math.cos(-box.angle), sin = Math.sin(-box.angle), x = p.x - box.x, y = p.y - box.y;
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}
export function circleTouchesBox(p, r, box) {
  const q = localPoint(p, box), dx = Math.max(0, Math.abs(q.x) - box.w / 2), dy = Math.max(0, Math.abs(q.y) - box.h / 2);
  return dx * dx + dy * dy < r * r - 0.01;
}
export function segmentSamples(a, b, step, callback) {
  const count = Math.max(1, Math.ceil(distance(a, b) / step));
  for (let i = 0; i <= count; i++) if (callback({ x: a.x + (b.x - a.x) * i / count, y: a.y + (b.y - a.y) * i / count }) === false) return false;
  return true;
}
export const worldPoint = (p, body) => ({ x: body.position.x + p.x * Math.cos(body.angle) - p.y * Math.sin(body.angle), y: body.position.y + p.x * Math.sin(body.angle) + p.y * Math.cos(body.angle) });
export function enclosesPoint(segments, body, point, closingGap) {
  if (segments.length < 3) return false;
  const polygon = [worldPoint(segments[0].a, body), ...segments.map(s => worldPoint(s.b, body))];
  if (distance(polygon[0], polygon.at(-1)) > closingGap) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}
// Midpoint quadrature: total impulse depends on path length, never pointer sample count.
export function barkImpulse(segments, body, origin, config) {
  let x = 0, y = 0, torque = 0, pressure = 0;
  for (const segment of segments) {
    const a = worldPoint(segment.a, body), b = worldPoint(segment.b, body), len = distance(a, b);
    const count = Math.max(1, Math.ceil(len / config.sampleStep - 1e-9));
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count, p = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      const dx = p.x - origin.x, dy = p.y - origin.y, d = Math.hypot(dx, dy);
      if (d < 0.001 || d >= config.radius) continue;
      const power = config.impulsePerUnit * len / count * (1 - d / config.radius);
      pressure += power;
      const ix = dx / d * power, iy = dy / d * power;
      x += ix; y += iy; torque += (p.x - body.position.x) * iy - (p.y - body.position.y) * ix;
    }
  }
  return { x, y, torque, pressure };
}
