import type { CreatureId, Difficulty, Effect, Encounter, Flag, LocId, OmenId, Slot, TideCard } from '../core/types.ts';

/** Escenario «La bahía vacía». Un escenario nuevo es otro objeto con esta forma. */
export const SCENARIO = {
  title: 'La bahía vacía',
  start: 'pulperia' as LocId,
  actionsPerRound: 3,
  maxHand: 8, openingHand: 5, startCoins: 4, slots: { mano: 2, cuerpo: 1, amuleto: 1, compañía: 1 } as Record<Slot, number>,
  decipher: { at: 'observatorio' as LocId, ecos: 4 },
  lamps: { at: ['faro', 'capilla', 'socavon'] as LocId[], need: 2, diff: 2 },
  /** Con menos luces se puede ir igual a la campana: cuesta `perDark` toques más por cada una que falte. */
  bell: { at: 'salar' as LocId, need: 5, diff: 3, minLamps: 1, perDark: 2 },
  /** Pistas de la noche: una por lugar y el resto al azar. */
  clues: { total: 15, max: 3 },
  /** `steps` es lo que hay que hacer, en orden. Se muestra al empezar cada acto y en el cuaderno. */
  acts: {
    1: { title: 'Las voces en la sal', button: 'Unir pistas', steps: ['Ve a los lugares con cristales verdes y toca Investigar. Cada acierto te da una pista.', 'Con 4 pistas, camina hasta el Observatorio.', 'Allí toca Unir pistas.'] },
    2: { title: 'Tres luces', button: 'Encender', steps: ['Ve al Faro, a la Capilla y al Socavón, en el orden que quieras.', 'En cada uno, toca Encender hasta completar 2 aciertos.', '¿Poco tiempo? Con una luz ya puedes ir al Salar, pero la campana pedirá 2 toques más por cada luz que falte.'] },
    3: { title: 'La campana del Salar', button: 'Tañer', steps: ['Ve al Salar.', 'Toca Tañer hasta completar los toques.', 'Cada día verás qué hará el Oyente esa noche. Si es peligroso, aléjate del Salar y vuelve después.'] },
  } as Record<1 | 2 | 3, { title: string; button: string; steps: string[] }>,
  /** Lo que el Oyente anuncia de día y cumple de noche, en el acto final. `here` solo alcanza a quien esté en el Salar. */
  omens: {
    grito: { text: 'Va a gritar: en el Salar perderás 2 de lucidez', here: [{ k: 'luc', n: -2 }] },
    hundir: { text: 'Va a hundir la costra: en el Salar perderás 2 de cuerpo', here: [{ k: 'hp', n: -2 }] },
    llamar: { text: 'Va a llamar: algo saldrá en el Salar', always: [{ k: 'spawn', creature: 'salobre', at: 'salar' }] },
    escuchar: { text: 'Va a escucharte: harás 3 de ruido donde estés', always: [{ k: 'noise', n: 3 }] },
  } as Record<OmenId, { text: string; here?: Effect[]; always?: Effect[] }>,
  /** Al llegar a este punto de la campana, el Oyente cambia. */
  unbind: { at: 3, title: 'El Oyente se da cuenta', text: 'Tres olas, y ninguna moja. Suelta la campana y busca con todo el cuerpo a quien la está tocando. Te encuentra.', effects: [{ k: 'bag', stone: 'm3' }, { k: 'spawn', creature: 'velo', at: 'salar' }] as Effect[] },
  /** Etapas de la marea: al cruzar cada parte de la barra, el pueblo cambia. */
  tides: [
    { at: 1 / 3, title: 'Suben los pozos', text: 'El Oyente ya no aguanta el aire. El agua brota en los pozos del pueblo y, con ella, las voces de los que bajaron.', effects: [{ k: 'spawn', creature: 'velo', at: 'observatorio' }, { k: 'noise', n: 2, at: 'estacion' }, { k: 'bag', stone: 'campana' }] },
    { at: 2 / 3, title: 'Se oye el mar', text: 'Detrás del horizonte hay un ruido largo que no se corta. Es el mar, y viene de vuelta. Queda poco tiempo.', effects: [{ k: 'spawn', creature: 'zancuda', at: 'lecho' }, { k: 'bag', stone: 'm3' }] },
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
  { id: 'huellas', title: 'Huellas mojadas', text: 'Suben descalzas desde el lecho. Uno de los vecinos que bajó al Salar viene de vuelta. Adentro ya no hay nadie.', effects: [{ k: 'spawn', creature: 'salobre', at: 'lecho' }] },
  { id: 'costra', title: 'La costra cruje', text: 'El Salar se quiebra desde abajo. Una mano blanca busca de dónde sujetarse.', effects: [{ k: 'spawn', creature: 'salobre', at: 'salar' }, { k: 'noise', n: 1, at: 'salar' }] },
  { id: 'zancos', title: 'Patas en la niebla', text: 'Algo muy alto cruza la vía. Vivía en el fondo del mar, y se quedó sin mar.', effects: [{ k: 'spawn', creature: 'zancuda', at: 'estacion' }] },
  { id: 'horizonte', title: 'El horizonte camina', text: 'Creíste que eran los mástiles de un naufragio. Se están acercando.', effects: [{ k: 'spawn', creature: 'zancuda', at: 'lecho' }] },
  { id: 'sabana', title: 'Ropa tendida', text: 'Una de las sábanas del muelle no cuelga de nada. Canta bajito con la voz de alguien que se fue.', effects: [{ k: 'spawn', creature: 'velo', at: 'muelle' }] },
  { id: 'aliento', title: 'Aliento frío', text: 'La cúpula se empaña por dentro. Una voz sin cuerpo recorre los apuntes de Vidal.', effects: [{ k: 'spawn', creature: 'velo', at: 'observatorio' }] },
  { id: 'doble', title: 'Doblan por alguien', text: 'Se oye una campana en la capilla, y la capilla no tiene campana.', effects: [{ k: 'spawn', creature: 'doblador', at: 'capilla' }], from: 2 },
  { id: 'cadena', title: 'Una cadena en la mina', text: 'Sube del Socavón, eslabón por eslabón. Lo que la arrastra también trae una campana.', effects: [{ k: 'spawn', creature: 'doblador', at: 'socavon' }], from: 2 },
  { id: 'tren', title: 'Tren sin maquinista', text: 'Cruza la Estación silbando, sin nadie a bordo. Todo lo que escucha gira la cabeza hacia allá.', effects: [{ k: 'noise', n: 3, at: 'estacion' }] },
  { id: 'perros', title: 'Los perros del muelle', text: 'Ladran todos a la vez. Es suficiente para que algo se levante a mirar.', effects: [{ k: 'noise', n: 2, at: 'muelle' }] },
  { id: 'resaca', title: 'Lo que deja el fondo', text: 'El viento barre el lecho seco y descubre más cristales de sal. Todavía guardan voces.', effects: [{ k: 'ecosAt', at: 'lecho', n: 2 }, { k: 'ecosAt', at: 'muelle', n: 1 }] },
  { id: 'telegrama', title: 'Papeles al viento', text: 'La gerencia de la Compañía está abierta y vacía. Sus papeles vuelan por el pueblo.', effects: [{ k: 'ecosAt', at: 'estacion', n: 1 }, { k: 'ecosAt', at: 'observatorio', n: 1 }] },
  { id: 'salojos', title: 'Viento del Salar', text: 'Viene cargado de sal y corta como vidrio molido.', test: { attr: 'vigor', diff: 3 }, rule: 'Vigor 3 o pierdes 2 de cuerpo', effects: [{ k: 'hp', n: -2 }] },
  { id: 'coro', title: 'Coro bajo las tablas', text: 'Los que bajaron cantan bajo tus pies. Te guardaron un lugar en la canción.', test: { attr: 'temple', diff: 3 }, rule: 'Temple 3 o pierdes 2 de lucidez', effects: [{ k: 'luc', n: -2 }] },
  { id: 'grieta', title: 'El suelo se abre', text: 'El Oyente se acomoda allá abajo, y una grieta recta corre hacia tus pies.', test: { attr: 'ingenio', diff: 3 }, rule: 'Ingenio 3 o pierdes 1 de cuerpo y 1 acción', effects: [{ k: 'hp', n: -1 }, { k: 'actions', n: -1 }] },
  { id: 'arenosa', title: 'Bolsillos llenos de sal', text: 'Pesan más que ayer. Así empiezan los que después se van caminando.', test: { attr: 'ingenio', diff: 2 }, rule: 'Ingenio 2 o pierdes 3 fichas', effects: [{ k: 'coins', n: -3 }] },
  { id: 'olvido', title: '¿Qué venías a hacer?', text: 'Alguien te lo pregunta con cariño. Por un momento no sabes la respuesta.', test: { attr: 'temple', diff: 2 }, rule: 'Temple 2 o descartas 2 cartas al azar', effects: [{ k: 'discard', n: 2 }] },
  { id: 'fondo', title: 'Frío de fondo', text: 'Es el frío que había bajo seis metros de agua. El mar se fue y lo dejó aquí.', test: { attr: 'vigor', diff: 2 }, rule: 'Vigor 2 o el frío se queda contigo', effects: [{ k: 'burden', id: 'frio' }] },
  { id: 'igual', title: 'Alguien habla como tú', text: 'Está detrás de la puerta y ensaya tu nombre hasta que le sale perfecto.', test: { attr: 'temple', diff: 3 }, rule: 'Temple 3 o la voz se queda contigo', effects: [{ k: 'burden', id: 'voz' }] },
  { id: 'calma', title: 'Calma chicha', text: 'El Oyente se distrae con otra cosa. Por una noche, nada escucha.', effects: [{ k: 'hush' }] },
  { id: 'cuna', title: 'Canción de cuna', text: 'Una madre le canta a su hijo con la ventana abierta. El Salar también se calma, y eso te da miedo.', effects: [{ k: 'hush' }, { k: 'luc', n: -1 }] },
  { id: 'faroles', title: 'Los faroles se inclinan', text: 'Todos los faroles del pueblo se tuercen hacia el mismo lado. Hacia ti.', effects: [{ k: 'noise', n: 2 }] },
  { id: 'correo', title: 'Carta sin remitente', text: '«Perdón por lo que hice. Use esto para arreglarlo.» El papel lleva el membrete de la Compañía.', effects: [{ k: 'coins', n: 2 }] },
  { id: 'coral', title: 'Respiran las paredes', text: 'La sal crece dentro de las casas. Sube por los muros al ritmo de una respiración.', test: { attr: 'vigor', diff: 3 }, rule: 'Vigor 3 o pierdes 1 de cuerpo y 1 de lucidez', effects: [{ k: 'hp', n: -1 }, { k: 'luc', n: -1 }], from: 2 },
  { id: 'segunda', title: 'Una campana de más', text: 'Oyes doblar una campana donde no hay ninguna. Está practicando para llamarte.', test: { attr: 'temple', diff: 3 }, rule: 'Temple 3 o una Campana entra en tu bolsa', effects: [{ k: 'bag', stone: 'campana' }], from: 3 },
  { id: 'salto', title: 'El mar avanza', text: 'En el horizonte, la línea blanca se movió. El Oyente está soltando el aire.', effects: [{ k: 'tide', n: 1 }], from: 2 },
];

/** Cómo vuelven las decisiones en el acto final. Lamarca actúa la primera vez que el Oyente te alcanza; las demás, cuando se da cuenta de ti. */
export const PAYBACK: Partial<Record<Flag, { title: string; text: string; effects: Effect[] }>> = {
  lamarca: { title: 'Lamarca grita', text: '«¡Amalia! ¡Aquí estoy!» Corre por la orilla del Salar golpeando una olla. El Oyente gira hacia él y se olvida de ti por esta noche.', effects: [] },
  solo: { title: 'Lamarca vuelve', text: 'Sale de la sal sin zapatos, con la boca abierta. Ya no busca a su hija. Te busca a ti.', effects: [{ k: 'spawn', creature: 'salobre', at: 'salar' }] },
  aviso: { title: 'Fogatas en los cerros', text: 'Los vecinos que avisaste encendieron fuego en cada cerro. No es mucha luz, pero el Oyente la siente. No estás peleando a solas.', effects: [{ k: 'bag', stone: 'mas' }, { k: 'luc', n: 1 }] },
  secreto: { title: 'El pueblo contesta', text: 'Las ventanas se abren una por una. Los vecinos no sabían que no debían contestar. Tú sí.', effects: [{ k: 'noise', n: 3, at: 'pulperia' }, { k: 'luc', n: -1 }] },
};

/** Momentos en que la historia pregunta. Van después de cada acto y al callar la campana. */
export const STORIES: Record<'acto2' | 'acto3' | 'final', Encounter> = {
  acto2: { id: 'acto2', title: 'Los que quedan', text: 'En el pueblo quedan cuarenta personas detrás de las ventanas. No saben que el mar puede caerles encima. Avisarles hará ruido, y lo de abajo oye.', choices: [
    { label: 'Avisar puerta por puerta', flag: 'aviso', win: [{ k: 'noise', n: 3, at: 'pulperia' }, { k: 'luc', n: 1 }], winText: 'Golpeas hasta quedarte sin nudillos. Se van hacia los cerros en fila, con los niños dormidos en brazos.' },
    { label: 'Callar y seguir', flag: 'secreto', win: [{ k: 'coins', n: 3 }, { k: 'draw', n: 1 }], winText: 'Pasas de largo frente a las ventanas. Usas ese tiempo para prepararte. Si fallas, no lo sabrán hasta que sea tarde.' } ] },
  acto3: { id: 'acto3', title: 'Evaristo Lamarca', text: 'A la orilla del Salar hay un hombre con una lámpara, en calcetines. Es Lamarca. «Es mi hija», te dice. «Me está esperando abajo.»', choices: [
    { label: 'Decirle que esa no es Amalia', flag: 'lamarca', win: [{ k: 'bag', stone: 'mas' }, { k: 'spawn', creature: 'doblador', at: 'socavon' }], winText: 'Te grita, te empuja y al final llora. Te deja su lámpara y se va. Los gritos se oyeron hasta el fondo de la mina.' },
    { label: 'Dejarlo ir y pasar en silencio', flag: 'solo', win: [{ k: 'hush' }, { k: 'luc', n: -1 }], winText: 'Se quita los calcetines, los dobla y baja. Mientras el Oyente lo recibe, nadie te escucha pasar.' } ] },
  final: { id: 'final', title: 'La última ola', text: 'El Oyente se recuesta en la sal y empieza a respirar despacio. El badajo de la campana queda suelto en tus manos, tibio. Sin él, nadie podrá volver a tocarla.', choices: [
    { label: 'Romperlo contra la piedra', flag: 'rota', win: [], winText: 'Nadie volverá a despertarlo con esta campana. Tampoco a dormirlo.' },
    { label: 'Llevártelo envuelto en un paño', flag: 'badajo', win: [], winText: 'Si algún día despierta, alguien tendrá que tocarla otra vez. Mejor que seas tú.' } ] },
};
