import { NAMED } from './named.ts';
import type { CreatureId, NamedId, Flag, GameState, HeroId, LocId, Outcome } from '../core/types.ts';

/**
 * La historia de «La bahía vacía». El mundo completo está explicado en docs/mundo.md:
 * todo texto nuevo debe poder deducirse de ahí.
 */

/** Hacia dónde mira la cámara mientras se lee. */
export type Look = LocId | 'investigador' | 'oyente' | 'bahia';
/** Una página de una escena. `who` es quien habla. */
export interface Page { text: string; who?: string; title?: string; look?: Look }

/** Por qué esta persona, y no otra, está aquí. */
const WHY: Record<HeroId, string> = {
  ines: 'Eres Inés Quiroga. Cuidaste el faro durante treinta años. La noche en que el mar se fue, alguien te encerró en tu casa y apagó la lámpara. Quieres saber quién fue.',
  mateo: 'Eres Mateo Huanca, minero de la sal. Hace nueve años perdiste a tu cuadrilla en la galería once. Desde que el mar se fue, los oyes llamarte por tu nombre.',
  elvira: 'Eres Elvira Stroem y estudias el sonido. Viniste a grabar el silencio del desierto. En la grabación, algo respira. El mar se fue la noche en que lo descubriste.',
  bautista: 'Eres Bautista Leal, campanero. Hace años perdiste el oído haciendo sonar una campana en medio del Salar. Eres la única persona del puerto que no puede oír la voz.',
};
export const intro = (h: HeroId): Page[] => [
  { title: 'Puerto Ánimas, 1927', look: 'bahia', text: 'Un puerto de mineros y pescadores, entre el desierto y el mar. Hace tres noches el mar se retiró de la bahía. Todavía no vuelve.' },
  { look: 'salar', text: 'Desde entonces, cada noche alguien oye que lo llaman desde el Salar, la llanura blanca detrás del pueblo. Es la voz de una persona querida. Quien le contesta se va caminando y no regresa.' },
  { look: 'investigador', text: WHY[h] },
  { look: 'observatorio', who: 'Nota de Ismael Vidal, el astrónomo', text: '«Las voces de los que se fueron quedaron guardadas en cristales de sal, por todo el pueblo. Junta cuatro y tráelas al Observatorio. Si las oímos juntas, sabremos qué hay ahí abajo.»' },
];

/** Las pistas, en el orden en que se encuentran. `fact` es lo que queda escrito en el cuaderno. */
export const VOICES: { who: string; text: string; fact: string }[] = [
  { who: 'Rosa, lavandera', text: '«Esa noche se apagó el faro. Después la capilla, después la mina. Las tres luces, una detrás de otra. Entonces se fue el mar.»', fact: 'Alguien apagó las tres luces del puerto. Por eso se fue el mar.' },
  { who: 'Un niño del muelle', text: '«Mi papá oyó a la abuela llamándolo desde el Salar. La abuela está muerta. Él le contestó igual, se sacó los zapatos y se fue.»', fact: 'Algo bajo el Salar imita a los muertos. Quien le contesta, baja.' },
  { who: 'Ismael Vidal, astrónomo', text: '«El mar no se fue: él tomó aire y lo arrastró. Dormía bajo la sal desde antes del pueblo. Cuando suelte ese aire, el mar volverá de golpe, y nos pasará por encima.»', fact: 'Lo llaman el Oyente. Cuando suelte el aire, el mar caerá sobre el pueblo.' },
  { who: 'Evaristo Lamarca, gerente de la Compañía', text: '«Me habló con la voz de Amalia, mi hija. Dijo que volvería conmigo si la dejaba a oscuras. Yo di la orden de apagar las luces.»', fact: 'Lamarca, el gerente, mandó apagar las luces. El Oyente le prometió a su hija muerta.' },
  { who: 'Ulloa, capataz de la mina', text: '«En la galería once la pala dio con algo blando. Respiraba. Lamarca nos hizo tapiar el muro con la cuadrilla adentro, para que nadie lo supiera.»', fact: 'La Compañía sabía del Oyente hace nueve años, y enterró a los que lo vieron.' },
  { who: 'El padre Anselmo', text: '«La campana del Salar no llama a misa. La hicieron para que sonara igual que una ola. Mi abuelo decía: mientras oiga el mar, duerme.»', fact: 'La campana del Salar imita al mar. El ruido del mar es lo que lo duerme.' },
  { who: 'Amalia Lamarca', text: '«Papá, no soy yo la que te habla. Yo no conozco este lugar. No bajes.»', fact: 'Amalia nunca estuvo ahí abajo. El Oyente solo aprendió su voz.' },
  { who: 'Ismael Vidal, la última noche', text: '«Si oyes tu propia voz, no le respondas. Yo respondí. Perdóname por no estar cuando llegues.»', fact: 'Vidal también bajó. Por eso no te esperaba en el Observatorio.' },
];

/** Escena que abre cada acto. */
const SCENES: Record<2 | 3, Page[]> = {
  2: [
    { look: 'observatorio', text: 'Vidal no está. Su abrigo cuelga de la silla y el fonógrafo sigue girando. Pones las cuatro voces, una sobre otra, como él te pidió.' },
    { look: 'observatorio', who: 'Las cuatro voces, a la vez', text: '«Lo encontraron los fundadores, dormido bajo la sal. Tres luces lo dejan quieto. La campana lo hace dormir. No apaguen nunca las luces.»' },
    { look: 'faro', text: 'Así vivió tranquilo el puerto treinta años, hasta que Lamarca mandó apagarlas. Tienes que volver a encender las tres: el Faro, la Capilla y el Socavón de la mina.' },
  ],
  3: [
    { look: 'oyente', text: 'Las tres luces atraviesan la sal y se juntan en el Salar. Por primera vez se lo ve entero: una cosa enorme, encorvada sobre una campana para que nadie la toque.' },
    { look: 'oyente', text: 'La luz lo deja clavado ahí, pero no lo duerme. Para eso está la campana. Hazla sonar cinco veces: para él serán cinco olas, y creerá que el mar volvió.' },
  ],
};
/** Con menos de tres luces, el último acto empieza peor, y se dice. */
export function sceneOf(act: 2 | 3, s: GameState): Page[] {
  const dark = Object.keys(LAMPS).filter((l) => (s.lamps[l as LocId] ?? 0) < 2).length;
  if (act === 2 || !dark) return SCENES[act];
  return [
    { look: 'oyente', text: `Falta luz, y se nota. ${dark === 1 ? 'Dos haces se cruzan' : 'Un solo haz llega'} en el Salar y lo ${dark === 1 ? 'muestran' : 'muestra'} a medias: una cosa enorme, encorvada sobre una campana, que todavía puede moverse.` },
    { look: 'oyente', text: `La campana imita al mar, y el mar es lo que lo duerme. Con esta oscuridad no bastan cinco toques. Harán falta ${s.need}.` },
  ];
}
/** Lo que se ve al encender cada luz. */
export const LAMPS: Partial<Record<LocId, { text: string; fact: string }>> = {
  faro: { text: 'El haz barre la bahía vacía. Donde toca, la sal se vuelve transparente. Muy abajo, algo se encoge.', fact: 'El Faro arde otra vez.' },
  capilla: { text: 'Los santos de sal se iluminan por dentro. En el piso aparecen los nombres de todos los que bajaron. El último es el de Ismael Vidal.', fact: 'La Capilla arde. Vidal está entre los que bajaron.' },
  socavon: { text: 'La luz entra hasta la galería once. Al fondo, los mineros que la Compañía dio por perdidos sostienen el techo con las manos, blancos de sal.', fact: 'El Socavón arde. La cuadrilla perdida todavía sostiene la mina.' },
};

/** Primera vez que se pisa un lugar. */
export const PLACES: Record<LocId, string> = {
  faro: 'La primera de las tres luces. Se ve desde treinta kilómetros mar adentro, cuando hay mar.',
  lecho: 'El fondo de la bahía, al aire por primera vez. Los vecinos lo cruzan de noche, descalzos, camino al Salar.',
  muelle: 'Los pescadores esperan sentados sobre sus redes. Nadie habla fuerte. Ya aprendieron que hablar fuerte los atrae.',
  pulperia: 'El almacén del pueblo, con las ventanas clavadas. Quien tiene algo que contar, todavía lo cuenta aquí.',
  capilla: 'La segunda luz. Está hecha de bloques de sal, y adentro las voces llegan apagadas. Es un buen lugar para recuperarse.',
  estacion: 'De aquí sale el salitre y, hace dos días, salió el último tren. En la oficina hay un botiquín.',
  observatorio: 'Vidal vino a mirar las estrellas y terminó apuntando el telescopio al suelo. Aquí se unen las pistas.',
  socavon: 'La tercera luz, en la boca de la mina. La Compañía cavó hacia abajo durante años, hasta que algo respondió.',
  salar: 'Una llanura de sal, lisa como un plato. Lo que duerme debajo es más grande que el pueblo.',
};
/** De dónde sale el cristal cuando se investiga en cada lugar. */
export const FINDS: Record<LocId, string> = {
  faro: 'Al pie de la linterna brilla un cristal de sal.', lecho: 'Medio hundido en el fango brilla un cristal de sal.', muelle: 'Enredado en una red brilla un cristal de sal.',
  pulperia: 'En el fondo de un saco brilla un cristal de sal.', capilla: 'En la mano de un santo brilla un cristal de sal.', estacion: 'Dentro de una maleta brilla un cristal de sal.',
  observatorio: 'Junto al fonógrafo brilla un cristal de sal.', socavon: 'En la pared de la galería brilla un cristal de sal.', salar: 'Bajo la costra brilla un cristal de sal.',
};
/** Qué son las criaturas en este mundo. */
export const TALES: Record<CreatureId, string> = {
  salobre: 'Un vecino que contestó. La sal lo trajo de vuelta, pero adentro ya no hay nadie.',
  zancuda: 'Vivía en el fondo del mar. El mar se fue sin ella, y ahora lo busca por las calles.',
  velo: 'La voz de alguien que bajó. Se quedó sin cuerpo, y el tuyo le sirve.',
  doblador: 'Tocaba las campanas del puerto. El Oyente le encadenó una para que llame a los demás.',
  vidal: NAMED.vidal.arrive, ulloa: NAMED.ulloa.arrive, constanza: NAMED.constanza.arrive, amalia: NAMED.amalia.arrive,
};

/** Finales. `lines` acumula lo que pasó según lo decidido. */
const ENDINGS: Record<Outcome, { title: string; text: string }> = {
  victoria: { title: 'El mar vuelve', text: 'El Oyente suelta el aire despacio, como quien se queda dormido. Al alba el agua entra en la bahía sin hacer ruido, y levanta los barcos uno por uno.' },
  cuerpo: { title: 'Una estatua más', text: 'Te encuentran de pie a la orilla del Salar, blanco de sal, mirando hacia abajo. Nadie logra moverte.' },
  mente: { title: 'Contestaste', text: 'La voz te hizo una pregunta sencilla, con el tono de alguien a quien querías. Le respondes. Te descalzas y empiezas a caminar.' },
  marea: { title: 'El mar cae', text: 'El Oyente suelta el aire de golpe. El mar vuelve entero, en una sola ola, y pasa por encima de Puerto Ánimas.' },
  huida: { title: 'Te vas del puerto', text: 'Caminas toda la noche siguiendo la vía del tren. A tu espalda, alguien te llama por tu nombre. No te das vuelta.' },
};
const HOME: Record<HeroId, string> = {
  ines: 'Esa noche subes al faro y enciendes la lámpara con tus propias manos. Nadie vuelve a pedirte la llave.',
  mateo: 'Abres el muro de la galería once y sacas a tu cuadrilla, uno por uno, para enterrarlos con su nombre.',
  elvira: 'Vuelves a escuchar la grabación. Al minuto doce ya no respira nadie. Solo hay mar.',
  bautista: 'No oyes la campana ni las olas. Pero pones la mano en la arena, y la arena tiembla con cada una.',
};
export function epilogue(s: Pick<GameState, 'over' | 'flags' | 'act' | 'ends'> & { hero: Pick<GameState['hero'], 'id'> }): { title: string; lines: string[] } {
  const end = ENDINGS[s.over!], has = (f: Flag) => s.flags.includes(f), lines = [end.text];
  if (s.over === 'victoria') {
    lines.push(has('aviso') ? 'Los que mandaste a los cerros bajan a mediodía con sus niños y sus colchones. Están todos.' : 'Los vecinos despiertan sin saber qué tan cerca estuvo. Tú se lo contarás, o no.');
    if (has('lamarca')) lines.push('Lamarca se entrega en la Estación con los planos de la galería once bajo el brazo.');
    if (has('solo')) lines.push('De Lamarca solo aparecen los zapatos, muy bien lustrados, a la orilla del Salar.');
    for (const [n, how] of Object.entries(s.ends)) if (how === 'paz') lines.push(NAMED[n as NamedId].peace.end);
    lines.push(HOME[s.hero.id]);
    lines.push(has('badajo') ? 'Tres días después llega un telegrama desde Caleta Sombra, al norte: «EL MAR SE FUE ANOCHE». En tu maleta, el badajo da un golpe suave.' : 'Tres días después llega un telegrama desde Caleta Sombra, al norte: «EL MAR SE FUE ANOCHE». Y ya no hay campana.');
  } else if (has('aviso')) lines.push('Desde los cerros, los vecinos que avisaste ven apagarse el puerto. Están vivos gracias a ti.');
  return { title: end.title, lines };
}

/** Lo que el cuaderno recuerda: voces oídas, luces encendidas y decisiones. */
export function facts(s: GameState): { text: string; who?: string }[] {
  const all: { text: string; who?: string }[] = VOICES.slice(0, s.heard).map((v) => ({ text: v.fact, who: v.who }));
  if (s.act > 1) all.push({ text: 'Tres luces dejan quieto al Oyente. La campana del Salar lo hace dormir.', who: 'Las cuatro voces juntas' });
  if (s.act > 1) for (const [l, x] of Object.entries(LAMPS)) if ((s.lamps[l as LocId] ?? 0) >= 2) all.push({ text: x.fact });
  for (const [n, how] of Object.entries(s.ends)) all.push({ text: how === 'paz' ? NAMED[n as NamedId].peace.fact : NAMED[n as NamedId].slain.fact });
  if (s.flags.includes('aviso')) all.push({ text: 'Los vecinos subieron a los cerros. Los avisaste tú.' });
  if (s.flags.includes('secreto')) all.push({ text: 'El pueblo no sabe que el mar puede caerle encima.' });
  if (s.flags.includes('lamarca')) all.push({ text: 'Lamarca no bajó. Te dio su lámpara.' });
  if (s.flags.includes('solo')) all.push({ text: 'Lamarca contestó la voz de su hija y bajó.' });
  return all;
}
