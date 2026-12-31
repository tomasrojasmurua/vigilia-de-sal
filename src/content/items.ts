import type { ItemDef, ItemId } from '../core/types.ts';

export const ITEMS: Record<ItemId, ItemDef> = {
  farol: { id: 'farol', name: 'Farol de carburo', text: '+1 dado al investigar.', dice: { on: ['search'], n: 1 } },
  barreta: { id: 'barreta', name: 'Barreta', text: '+1 dado al atacar.', dice: { on: ['attack'], n: 1 } },
  revolver: { id: 'revolver', name: 'Revólver', text: '+2 dados al atacar. +1 ruido.', dice: { on: ['attack'], n: 2 }, attackNoise: 1 },
  botas: { id: 'botas', name: 'Botas de fieltro', text: '+2 dados al escabullirte.', dice: { on: ['slip'], n: 2 } },
  amuleto: { id: 'amuleto', name: 'Nudo de sal', text: '+1 dado en los encuentros.', dice: { on: ['choice'], n: 1 } },
  diapason: { id: 'diapason', name: 'Diapasón', text: '+1 dado al encender y al tañer.', dice: { on: ['lamp', 'toll'], n: 1 } },
  cera: { id: 'cera', name: 'Tapones de cera', text: 'Las criaturas te quitan 1 lucidez menos.', guardLuc: 1 },
  dinamita: { id: 'dinamita', name: 'Dinamita', text: '3 daño a todo lo que haya aquí. 3 ruido.', use: [{ k: 'hurtHere', n: 3 }, { k: 'noise', n: 3 }] },
  tonico: { id: 'tonico', name: 'Tónico', text: 'Recupera 3 de lucidez.', use: [{ k: 'luc', n: 3 }] },
  vendas: { id: 'vendas', name: 'Vendas', text: 'Recupera 3 de cuerpo.', use: [{ k: 'hp', n: 3 }] },
  caja: { id: 'caja', name: 'Caja de música', text: 'Pone 4 de ruido en el lugar que elijas.', use: [{ k: 'noise', n: 4 }], aim: true },
  reloj: { id: 'reloj', name: 'Reloj detenido', text: 'Ganas 2 acciones.', use: [{ k: 'actions', n: 2 }] },
  carta: { id: 'carta', name: 'Tabla de mareas', text: 'La marea baja 2.', use: [{ k: 'tide', n: -2 }] },
};
export const ITEM_IDS = Object.keys(ITEMS) as ItemId[];
