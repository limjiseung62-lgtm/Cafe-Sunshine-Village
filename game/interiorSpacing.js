import { fixedMega, fixtureParts, iso, megaDimensions, tableParts } from './megaSpace.js';
import { studioDecorBox } from './renewalFurnitureGeometry.js';
const bounds = parts => ({ left: Math.min(...parts.map(p => p.left)), right: Math.max(...parts.map(p => p.right)), top: Math.min(...parts.map(p => p.top)), bottom: Math.max(...parts.map(p => p.bottom)) });
const gap = (a, b) => Math.hypot(Math.max(0, a.left - b.right, b.left - a.right), Math.max(0, a.top - b.bottom, b.top - a.bottom));
const projected = r => { const p = [[r.left, r.top], [r.right, r.top], [r.right, r.bottom], [r.left, r.bottom]].map(([x, y]) => iso({ x, y })); return { left: Math.min(...p.map(p => p.x)), right: Math.max(...p.map(p => p.x)), top: Math.min(...p.map(p => p.y)), bottom: Math.max(...p.map(p => p.y)) }; };
const decorBounds = d => studioDecorBox(d) ?? { left: d.x - .35, right: d.x + .35, top: d.y - .35, bottom: d.y + .35 };
/** Recommendation only: never changes collision rules, ownership, saves or manual placements. */
export function placementComfort(plan, id) {
    const groups = [...plan.tables.map(t => ({ id: t.id, box: bounds(tableParts(t)) })), ...(plan.fixtures ?? []).map(f => ({ id: f.id, box: bounds(fixtureParts(f)) })), ...plan.decor.filter(d => !d.wall).map(d => ({ id: d.id, box: decorBounds(d) }))];
    const selected = groups.find(g => g.id === id);
    if (!selected) return { recommended: true, floorGap: null, visualGap: null }; // Attached chairs/wall decor retain their existing placement contract.
    const others = groups.filter(g => g.id !== id), fixed = fixedMega(plan.level, plan.kitchenAnchorWidth, plan.prepIsland, plan.starterKitchenOnly);
    const floorGap = Math.min(Infinity, ...others.map(g => gap(selected.box, g.box)), ...fixed.map(r => gap(selected.box, r)));
    const visualGap = Math.min(Infinity, ...others.map(g => gap(projected(selected.box), projected(g.box))));
    const [w, h] = megaDimensions[plan.level - 1], margin = Math.min(selected.box.left, w - selected.box.right, selected.box.top, h - selected.box.bottom);
    return { recommended: floorGap >= .6 && visualGap >= 6 && margin >= .35, floorGap, visualGap, margin };
}
