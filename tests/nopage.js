// The game is made for a page. A test without one gets this instead: whatever is asked of it, it gives, and nothing happens.
export const any = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : k === Symbol.iterator ? [][Symbol.iterator].bind([]) : any, set: () => true, apply: () => any, construct: () => any });
for (const [k, v] of Object.entries({ document: any, Path2D: any, ResizeObserver: any, matchMedia: () => any, addEventListener() {} })) if (!(k in globalThis)) globalThis[k] = v;
