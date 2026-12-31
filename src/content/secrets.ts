import type { Effect } from '../core/types.ts';

/** Un secreto espera en cada lugar y sale al agotar sus pistas. Cada noche se reparten al azar, así que ninguno puede nombrar dónde está. */
export interface Secret { id: string; title: string; text: string; effects: Effect[]; xp?: number }
export const SECRETS: Secret[] = [
  { id: 'sueldos', title: 'Sueldos sin pagar', text: 'Detrás de un tablón suelto hay una caja con el sello de la Compañía. Adentro, los jornales de la galería once. Nunca los entregaron.', effects: [{ k: 'coins', n: 4 }] },
  { id: 'perro', title: 'Alguien sigue aquí', text: 'Un perro flaco sale de debajo de unas mantas. No ladra. Aprendió más rápido que las personas.', effects: [{ k: 'card', id: 'perro' }] },
  { id: 'cartuchos', title: 'Un plan abandonado', text: 'Cartuchos envueltos en hule y un croquis del Salar. Alguien pensó en volarlo entero. No se atrevió.', effects: [{ k: 'card', id: 'dinamita' }] },
  { id: 'diario', title: 'El diario de Amalia', text: '«Papá conversa solo por las noches. Dice que es mamá. Le expliqué que mamá no hablaba así.» La fecha es de hace un año.', effects: [], xp: 1 },
  { id: 'partitura', title: 'Una partitura muy corta', text: 'Cinco notas iguales y una indicación al margen: «Despacio, como una ola». Es el toque de la campana del Salar.', effects: [{ k: 'bag', stone: 'mas' }] },
  { id: 'nudo', title: 'El nudo de los fundadores', text: 'Un nudo de sal gris, gastado por cuarenta años de manos nerviosas. Cuando lo aprietas, todo suena más lejos.', effects: [{ k: 'bag', stone: 'ancla' }] },
  { id: 'mano', title: 'No era un cristal', text: 'Tiras del último cristal y el cristal tira de ti. Era un dedo. El resto viene detrás.', effects: [{ k: 'spawn', creature: 'salobre' }], xp: 1 },
  { id: 'soplo', title: 'La última voz', text: 'El último cristal se rompe entre tus manos. La voz que guardaba no se apaga. Te rodea y pregunta por su cuerpo.', effects: [{ k: 'spawn', creature: 'velo' }], xp: 1 },
  { id: 'botellas', title: 'Mar embotellado', text: 'Veinte botellas con agua de mar, etiquetadas por un niño. Las agitas todas a la vez. Durante un minuto, suena la bahía.', effects: [{ k: 'tide', n: -1 }] },
  { id: 'familia', title: 'Los escondidos', text: 'Bajo el piso hay una familia entera con los oídos tapados. Te hacen un lugar y te dan la mitad de su pan.', effects: [{ k: 'hp', n: 2 }, { k: 'luc', n: 2 }] },
  { id: 'plano', title: 'El plano de la galería once', text: 'Un túnel que no figura en ningún mapa oficial. Termina justo debajo del Salar, con una palabra escrita a lápiz: «Respira».', effects: [{ k: 'eco', n: 1 }] },
  { id: 'campanillas', title: 'Una trampa vieja', text: 'Un hilo a la altura del tobillo. Doce campanillas. Alguien quería saber cuándo venían. Ahora lo sabe todo el pueblo.', effects: [{ k: 'noise', n: 3 }, { k: 'coins', n: 2 }] },
  { id: 'espejo', title: 'El espejo tapado', text: 'Levantas el paño. Tu reflejo está hablando, y tú no. Alcanzas a leerle los labios antes de volver a cubrirlo.', effects: [{ k: 'luc', n: -2 }], xp: 2 },
  { id: 'contrabando', title: 'Doble fondo', text: 'El cajón es más corto por dentro que por fuera. El contrabandista que lo hizo ya no va a venir por lo suyo.', effects: [{ k: 'card' }, { k: 'coins', n: 1 }] },
  { id: 'aliento', title: 'El hueco respira', text: 'Donde estaba el último cristal queda un agujero. Sale aire tibio, en bocanadas largas. Las cuentas. Son cada vez más cortas.', effects: [{ k: 'tide', n: 1 }], xp: 2 },
  { id: 'cuadernos', title: 'La biblioteca de Vidal', text: 'Vidal repartió copias de sus notas por todo el pueblo, por si le pasaba algo. Le pasó algo.', effects: [{ k: 'draw', n: 2 }] },
];
