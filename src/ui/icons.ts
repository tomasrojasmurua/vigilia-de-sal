import type { Attr } from '../core/types.ts';

/** Iconos propios, trazo de 24×24. */
const P = {
  hp: '<path d="M12 20S4 14.6 4 9a4 4 0 0 1 8-1.6A4 4 0 0 1 20 9c0 5.6-8 11-8 11Z" fill="currentColor"/>',
  luc: '<path d="M19 14.5A8 8 0 1 1 10.2 4.6a6.5 6.5 0 0 0 8.8 9.9Z" fill="currentColor"/>',
  eco: '<path d="M12 2.5 17 11l-5 10.5L7 11Z" fill="currentColor"/><path d="M12 2.5V21M7 11h10" stroke="#0a1718" stroke-width="1"/>',
  luz: '<path d="M12 3c4 4.5 5.5 7 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2 1-3.5 2.5-4.5.3 1.3 1 2 1.5 2C10.5 8 11 5.5 12 3Z" fill="currentColor"/>',
  ojo: '<path d="M2.5 12Q12 3.5 21.5 12 12 20.5 2.5 12Z"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/>',
  vigor: '<path d="m5 19 8-8M11 5l8 8-3 1.5L9.5 8ZM4 17.5 6.5 20"/>',
  ingenio: '<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5M8 10a2.5 2.5 0 0 1 2.5-2.5"/>',
  temple: '<circle cx="12" cy="5" r="2"/><path d="M12 7v13M8 10.5h8M4.5 13.5c.5 4 3.5 6.5 7.5 6.5s7-2.5 7.5-6.5"/>',
  search: '<path d="M9 4h6M12 4v3M8 7h8l1.5 9h-11ZM7 20h10M12 10v3.5"/>',
  end: '<path d="M18 14.5A7.5 7.5 0 1 1 10 5a6 6 0 0 0 8 9.5Z"/><path d="M17 4v4M15 6h4"/>',
  goal: '<path d="M12 3v2M7 18c1-1.5 1-3.5 1-6a4 4 0 0 1 8 0c0 2.5 0 4.5 1 6ZM5.5 18h13M11 21h2"/>',
  special: '<path d="M12 4v5M12 15v5M4 12h5M15 12h5M7 7l2.5 2.5M14.5 14.5 17 17M17 7l-2.5 2.5M9.5 14.5 7 17"/>',
  menu: '<path d="M5 8h14M5 12h14M5 16h14"/>',
  noise: '<path d="M4 10v4h3l4 3.5v-11L7 10ZM14.5 9.5a4 4 0 0 1 0 5M17.5 7a8 8 0 0 1 0 10"/>',
  farol: '<path d="M9 7h6l1.5 2v8H7.5V9ZM10 7a2 2 0 0 1 4 0M7 20h10M12 10.5c1.5 1.8 1.5 4 0 4s-1.5-2.2 0-4Z"/>',
  ficha: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.6"/><path d="M12 4v2.5M12 17.5V20M4 12h2.5M17.5 12H20"/>',
  mano: '<path d="m5 8 6-2 3 12-6 2ZM12 6l5-1 2.5 11-5 1.5"/>',
  zafarse: '<path d="M4 17c5 1 7-2 8-6 1-3 3-5 7-5M15 3l4 3-3 4M4 12h4M3 8h5"/>',
  garra: '<path d="M6 4c0 6 1 11 4 16M12 3c0 6 0 11 2 17M18 5c0 5 0 10-1 14"/>',
  mejora: '<path d="m12 3 2.6 5.7 6.2.7-4.6 4.2 1.3 6.1L12 16.6l-5.5 3.1 1.3-6.1L3.2 9.4l6.2-.7Z"/>',
  cuaderno: '<path d="M6 4h11a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6ZM6 4v16M9.5 8.5h5M9.5 12h5M4 8h3M4 12h3M4 16h3"/>',
  deshacer: '<path d="M8 5 4 9l4 4M4 9h9.5a5.5 5.5 0 0 1 0 11H9"/>',
  bolsa: '<path d="M9 7c-5 3-6 7-5 10 1 3 4 4 8 4s7-1 8-4c1-3 0-7-5-10ZM8 7h8M9 7 7 3h10l-2 4"/>',
  campana: '<path d="M5 17c2-2 2-4 2-7a5 5 0 0 1 10 0c0 3 0 5 2 7ZM12 20v.1M12 5V3"/>',
  ancla: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 11h8M4 14c0 5 4 7 8 7s8-2 8-7"/>',
  hondo: '<path d="M12 12c1-1 3 0 2.5 2-.5 2.5-4.5 2.5-5.5 0-1.5-3.5 1.5-6.5 5-6 4.5.7 6 5.5 4 9-2.5 4.5-9.5 4.5-12.5 0C2.5 11.5 6 5 12 4"/>',
  gota: '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11Z"/>',
  apagada: '<path d="M8 11h8v9H8ZM12 11V8.5M12 6c-2-1 1-2-.5-4M6 20h12M10.5 11c0 3-1 3-1 5"/>',
} satisfies Record<Attr, string> & Record<string, string>;
export type IconId = keyof typeof P;
export const icon = (id: IconId, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[id]}</svg>`;
