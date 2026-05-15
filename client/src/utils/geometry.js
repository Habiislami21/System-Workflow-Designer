// Geometry utilities for canvas math

/**
 * Get bezier control points for a curve between two nodes
 */
export function getBezierPath(x1, y1, x2, y2) {
  const dx = Math.abs(x2 - x1);
  const dy = Math.abs(y2 - y1);
  const curvature = Math.min(Math.max(dx, dy) * 0.4, 120);

  if (Math.abs(dx) > Math.abs(dy)) {
    // Horizontal dominates
    const cx1 = x1 + curvature;
    const cy1 = y1;
    const cx2 = x2 - curvature;
    const cy2 = y2;
    return { path: `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`, cx1, cy1, cx2, cy2 };
  } else {
    // Vertical dominates
    const cx1 = x1;
    const cy1 = y1 + curvature;
    const cx2 = x2;
    const cy2 = y2 - curvature;
    return { path: `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`, cx1, cy1, cx2, cy2 };
  }
}

/**
 * Get midpoint of a bezier curve (approximation)
 */
export function getBezierMidpoint(x1, y1, x2, y2) {
  const t = 0.5;
  const { cx1, cy1, cx2, cy2 } = getBezierPath(x1, y1, x2, y2);
  const mx = Math.pow(1-t,3)*x1 + 3*Math.pow(1-t,2)*t*cx1 + 3*(1-t)*t*t*cx2 + t*t*t*x2;
  const my = Math.pow(1-t,3)*y1 + 3*Math.pow(1-t,2)*t*cy1 + 3*(1-t)*t*t*cy2 + t*t*t*y2;
  return { x: mx, y: my };
}

/**
 * Get the border connection point of a node given a direction
 */
export function getPortPosition(node, pos, nodeW = 120, nodeH = 72) {
  const x = node.x;
  const y = node.y;
  switch (pos) {
    case 'top':    return { x: x + nodeW / 2, y: y };
    case 'bottom': return { x: x + nodeW / 2, y: y + nodeH };
    case 'left':   return { x: x, y: y + nodeH / 2 };
    case 'right':  return { x: x + nodeW, y: y + nodeH / 2 };
    default:       return { x: x + nodeW / 2, y: y + nodeH / 2 };
  }
}

/**
 * Get best port pair between two nodes
 */
export function getBestPortPair(from, to, nodeW = 120, nodeH = 72) {
  const fromCx = from.x + nodeW / 2;
  const fromCy = from.y + nodeH / 2;
  const toCx   = to.x + nodeW / 2;
  const toCy   = to.y + nodeH / 2;

  const dx = toCx - fromCx;
  const dy = toCy - fromCy;

  let fromPort, toPort;
  if (Math.abs(dx) > Math.abs(dy)) {
    fromPort = dx > 0 ? 'right' : 'left';
    toPort   = dx > 0 ? 'left'  : 'right';
  } else {
    fromPort = dy > 0 ? 'bottom' : 'top';
    toPort   = dy > 0 ? 'top'    : 'bottom';
  }

  return {
    from: getPortPosition(from, fromPort, nodeW, nodeH),
    to:   getPortPosition(to, toPort, nodeW, nodeH),
    fromPort,
    toPort
  };
}

/**
 * Arrowhead path at target point with angle
 */
export function getArrowhead(x, y, angle, size = 8) {
  const a1 = angle + Math.PI * 0.8;
  const a2 = angle - Math.PI * 0.8;
  const x1 = x + Math.cos(a1) * size;
  const y1 = y + Math.sin(a1) * size;
  const x2 = x + Math.cos(a2) * size;
  const y2 = y + Math.sin(a2) * size;
  return `M ${x} ${y} L ${x1} ${y1} L ${x2} ${y2} Z`;
}

/**
 * Angle from (x2,y2) approaching (x,y) along bezier
 */
export function getApproachAngle(x1, y1, cx2, cy2, x2, y2) {
  const dx = x2 - cx2;
  const dy = y2 - cy2;
  return Math.atan2(dy, dx);
}

/**
 * Point-to-bezier-path approximate distance (for hit testing edges)
 */
export function distanceToBezier(px, py, x1, y1, x2, y2, steps = 20) {
  const { cx1, cy1, cx2, cy2 } = getBezierPath(x1, y1, x2, y2);
  let minDist = Infinity;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const bx = Math.pow(1-t,3)*x1 + 3*Math.pow(1-t,2)*t*cx1 + 3*(1-t)*t*t*cx2 + t*t*t*x2;
    const by = Math.pow(1-t,3)*y1 + 3*Math.pow(1-t,2)*t*cy1 + 3*(1-t)*t*t*cy2 + t*t*t*y2;
    const d = Math.sqrt((px-bx)**2 + (py-by)**2);
    if (d < minDist) minDist = d;
  }
  return minDist;
}

/**
 * AABB point-in-rect
 */
export function pointInRect(px, py, x, y, w, h) {
  return px >= x && px <= x + w && py >= y && py <= y + h;
}

/**
 * AABB rect overlap (for selection box)
 */
export function rectsOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

/**
 * Generate a short random ID
 */
export function uid() {
  return Math.random().toString(36).slice(2, 9);
}
