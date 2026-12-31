import type { CreatureId, Difficulty, Effect, LocId, Slot, TideCard } from '../core/types.ts';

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
  lamps: { at: ['faro', 'capilla', 'socavon'] as LocId[], need: 2, diff: 2 },
  bell: { at: 'salar' as LocId, need: 5, diff: 3 },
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
  /** Etapas de la marea: al cruzar cada parte de la barra, el pueblo cambia. */
  tides: [
    { at: 1 / 3, title: 'El agua recuerda', text: 'Los pozos se llenan de golpe. Algo sube a mirar quién vive.', effects: [{ k: 'spawn', creature: 'velo', at: 'observatorio' }, { k: 'noise', n: 2, at: 'estacion' }, { k: 'bag', stone: 'campana' }] },
    { at: 2 / 3, title: 'Línea de naufragio', text: 'La marca del agua ya está sobre las puertas. Por dentro.', effects: [{ k: 'spawn', creature: 'zancuda', at: 'lecho' }, { k: 'bag', stone: 'm3' }] },
  ] as { at: number; title: string; text: string; effects: Effect[] }[],
  xp: { act: 1, win: 2 },
  difficulty: {
    calma: { tideMax: 20, maxFoes: 2, start: [{ type: 'salobre', at: 'lecho' }] },
    vigilia: { tideMax: 18, maxFoes: 3, start: [{ type: 'salobre', at: 'lecho' }, { type: 'salobre', at: 'salar' }] },
    naufragio: { tideMax: 16, maxFoes: 4, start: [{ type: 'salobre', at: 'lecho' }, { type: 'zancuda', at: 'salar' }] },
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
  { id: 'salojos', title: 'Sal en los ojos', text: 'El viento cambia de lado y te encuentra de frente.', test: { attr: 'vigor', diff: 3 }, rule: 'Vigor 3 o pierdes 2 de cuerpo', effects: [{ k: 'hp', n: -2 }] },
  { id: 'coro', title: 'Coro bajo las tablas', text: 'Cantan en voz baja. Se saben tu canción.', test: { attr: 'temple', diff: 3 }, rule: 'Temple 3 o pierdes 2 de lucidez', effects: [{ k: 'luc', n: -2 }] },
  { id: 'grieta', title: 'El suelo se abre', text: 'Una grieta fina, muy recta, justo hacia tus pies.', test: { attr: 'ingenio', diff: 3 }, rule: 'Ingenio 3 o pierdes 1 de cuerpo y 1 acción', effects: [{ k: 'hp', n: -1 }, { k: 'actions', n: -1 }] },
  { id: 'arenosa', title: 'Bolsillos llenos de arena', text: 'Pesan más que ayer. No recuerdas haberlos llenado.', test: { attr: 'ingenio', diff: 2 }, rule: 'Ingenio 2 o pierdes 3 fichas', effects: [{ k: 'coins', n: -3 }] },
  { id: 'olvido', title: '¿Qué venías a hacer?', text: 'La pregunta es tuya. La voz, no.', test: { attr: 'temple', diff: 2 }, rule: 'Temple 2 o descartas 2 cartas al azar', effects: [{ k: 'discard', n: 2 }] },
  { id: 'fondo', title: 'Frío de fondo', text: 'Es el frío que hace donde no llega la luz.', test: { attr: 'vigor', diff: 2 }, rule: 'Vigor 2 o el frío se queda contigo', effects: [{ k: 'burden', id: 'frio' }] },
  { id: 'igual', title: 'Alguien habla como tú', text: 'Está detrás de la puerta y sabe tu apodo de niño.', test: { attr: 'temple', diff: 3 }, rule: 'Temple 3 o la voz se queda contigo', effects: [{ k: 'burden', id: 'voz' }] },
  { id: 'calma', title: 'Calma chicha', text: 'Por un momento, nada escucha.', effects: [{ k: 'hush' }] },
  { id: 'salto', title: 'Pulso de fondo', text: 'La marea sube dos veces.', effects: [{ k: 'tide', n: 1 }], from: 2 },
];
