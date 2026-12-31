import type { CreatureId, Difficulty, LocId, Slot, TideCard } from '../core/types.ts';

/** Escenario «La noche sin marea». Un escenario nuevo es otro objeto con esta forma. */
export const SCENARIO = {
  title: 'La noche sin marea',
  start: 'pulperia' as LocId,
  actionsPerRound: 3,
  maxHand: 8, openingHand: 5, startCoins: 4, slots: { mano: 2, cuerpo: 1, amuleto: 1, compañía: 1 } as Record<Slot, number>,
  intro: [
    'Puerto Ánimas, 1927. Anoche el mar se retiró.',
    'Esta mañana no volvió.',
    'Debajo del salar, algo dejó de dormir para escuchar.',
  ],
  decipher: { at: 'observatorio' as LocId, ecos: 4 },
  lamps: { at: ['faro', 'capilla', 'socavon'] as LocId[], need: 2 },
  bell: { at: 'salar' as LocId, need: 7 },
  acts: {
    1: { title: 'Lo que dejó el mar', goal: 'Reúne 4 ecos y descífralos en el Observatorio', button: 'Descifrar' },
    2: { title: 'Tres luces', goal: 'Enciende el Faro, la Capilla y el Socavón', button: 'Encender' },
    3: { title: 'La campana muda', goal: 'Tañe la campana en El Salar hasta que calle', button: 'Tañer' },
  },
  actStory: {
    1: '',
    2: 'Los ecos son una sola frase, repetida: «apaguen las luces». Entonces hay que encenderlas.',
    3: 'Con tres luces ardiendo, el salar se parte. Allí abajo hay una campana, y algo enroscado alrededor.',
  },
  endings: {
    victoria: { title: 'Pleamar', text: 'La campana calla y el Oyente se cierra como un puño. Al alba, el mar vuelve a su sitio.' },
    cuerpo: { title: 'Sal en las manos', text: 'Te encuentran de pie, blanco y quieto, mirando hacia el salar. Nadie logra moverte.' },
    mente: { title: 'Alguien contestó', text: 'La voz de abajo hizo una pregunta sencilla. Sigues respondiéndola.' },
    marea: { title: 'La marea entra', text: 'Lo que vuelve por la bahía no es agua. El pueblo entero aprende a escuchar.' },
  },
  difficulty: {
    calma: { tideMax: 20, maxFoes: 2, start: [{ type: 'salobre', at: 'lecho' }] },
    vigilia: { tideMax: 16, maxFoes: 4, start: [{ type: 'salobre', at: 'lecho' }, { type: 'salobre', at: 'salar' }] },
    naufragio: { tideMax: 14, maxFoes: 6, start: [{ type: 'salobre', at: 'lecho' }, { type: 'zancuda', at: 'salar' }] },
  } satisfies Record<Difficulty, { tideMax: number; maxFoes: number; start: { type: CreatureId; at: LocId }[] }>,
};

/** `from`/`to` limitan los actos en que puede salir la carta. */
export const TIDE_CARDS: TideCard[] = [
  { id: 'huellas', title: 'Huellas mojadas', text: 'Suben desde el lecho. Ninguna baja.', effects: [{ k: 'spawn', creature: 'salobre', at: 'lecho' }] },
  { id: 'costra', title: 'La costra cruje', text: 'El salar respira una sola vez.', effects: [{ k: 'spawn', creature: 'salobre', at: 'salar' }, { k: 'noise', n: 1, at: 'salar' }] },
  { id: 'zancos', title: 'Patas en la niebla', text: 'Algo muy alto cruza la vía sin tocarla.', effects: [{ k: 'spawn', creature: 'zancuda', at: 'estacion' }] },
  { id: 'horizonte', title: 'El horizonte camina', text: 'No era un mástil.', effects: [{ k: 'spawn', creature: 'zancuda', at: 'lecho' }] },
  { id: 'sabana', title: 'Ropa tendida', text: 'Una de las sábanas no está sujeta a nada.', effects: [{ k: 'spawn', creature: 'velo', at: 'muelle' }] },
  { id: 'aliento', title: 'Aliento frío', text: 'La cúpula se empaña por dentro.', effects: [{ k: 'spawn', creature: 'velo', at: 'observatorio' }] },
  { id: 'doble', title: 'Doblan por alguien', text: 'La capilla no tiene campana desde hace años.', effects: [{ k: 'spawn', creature: 'doblador', at: 'capilla' }], from: 2 },
  { id: 'cadena', title: 'Arrastra la cadena', text: 'Sube del socavón, eslabón por eslabón.', effects: [{ k: 'spawn', creature: 'doblador', at: 'socavon' }], from: 2 },
  { id: 'tren', title: 'Tren sin maquinista', text: 'Silba, frena y no se detiene.', effects: [{ k: 'noise', n: 3, at: 'estacion' }] },
  { id: 'perros', title: 'Los perros del muelle', text: 'Ladran todos a la vez. Callan todos a la vez.', effects: [{ k: 'noise', n: 2, at: 'muelle' }] },
  { id: 'resaca', title: 'Resaca', text: 'El lecho devuelve cosas que nadie perdió.', effects: [{ k: 'ecosAt', at: 'lecho', n: 2 }, { k: 'ecosAt', at: 'muelle', n: 1 }] },
  { id: 'telegrama', title: 'Telegrama en blanco', text: 'Llegó firmado con tu letra.', effects: [{ k: 'ecosAt', at: 'estacion', n: 1 }, { k: 'ecosAt', at: 'observatorio', n: 1 }] },
  { id: 'susurro', title: 'Tu nombre, abajo', text: 'Lo pronuncia bien. Eso es lo peor.', effects: [{ k: 'luc', n: -1 }] },
  { id: 'polvo', title: 'Viento de caliche', text: 'La arena corta como vidrio.', effects: [{ k: 'hp', n: -1 }] },
  { id: 'calma', title: 'Calma chicha', text: 'Por un momento, nada escucha.', effects: [{ k: 'hush' }] },
  { id: 'salto', title: 'Pulso de fondo', text: 'La marea sube dos veces.', effects: [{ k: 'tide', n: 1 }], from: 2 },
];
