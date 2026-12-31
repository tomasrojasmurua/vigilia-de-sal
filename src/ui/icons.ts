import type { Attr, ItemId } from '../core/types.ts';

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
  barreta: '<path d="M5 20 17 6M17 6c1-2 2.5-2 3-1M4 18.5 6.5 21"/>',
  revolver: '<path d="M3 8h15v3h-7l-1 2H8l-2 6H3l2-7H3ZM11 11v2.5M18 7v1"/>',
  dinamita: '<path d="M6 10h9v10H6ZM9 10v10M12 10v10M12 10c0-4 3-2 4-5M17 3l1 1M18.5 6H20"/>',
  tonico: '<path d="M10 3h4v4l2 3v10H8V10l2-3ZM8 14h8"/>',
  vendas: '<path d="M4 9.5 9.5 4 20 14.5 14.5 20ZM8.5 5l10.5 10.5M5 8.5 15.5 19M11 12h2M12 11v2"/>',
  cera: '<path d="M8 12a4 4 0 0 1 8 0c0 3-3 3-3 6a2 2 0 0 1-4 0M5 5l14 14"/>',
  caja: '<path d="M4 11h13v8H4ZM4 11l2-5h13l-2 5M17 15h4v-3M9 14.5v2M12 14.5v2"/>',
  amuleto: '<path d="M7 9a3.5 3.5 0 1 1 5 3 3.5 3.5 0 1 0 5 3 3.5 3.5 0 1 0-5-3 3.5 3.5 0 1 1-5-3Z"/>',
  botas: '<path d="M8 4h6v9l5 3v4H8ZM8 8h6M8 17h11"/>',
  diapason: '<path d="M8 3v7a4 4 0 0 0 8 0V3M12 14v7"/>',
  reloj: '<circle cx="12" cy="13.5" r="6.5"/><path d="M12 4v3M10 3.5h4M12 13.5V10M12 13.5h2.5"/>',
  carta: '<path d="M5 4h14v16H5ZM8 9c1.5-2 2.5 2 4 0s2.5 2 4 0M8 13c1.5-2 2.5 2 4 0s2.5 2 4 0M8 17h5"/>',
} satisfies Record<string, string> & Record<ItemId | Attr, string>;
export type IconId = keyof typeof P;
export const icon = (id: IconId, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[id]}</svg>`;
