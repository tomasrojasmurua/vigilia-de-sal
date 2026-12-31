/** Contratos del juego. Este módulo no depende de render, audio ni interfaz. */

export type Attr = 'vigor' | 'ingenio' | 'temple';
/** Piedras de la bolsa: números, y cuatro signos que hacen algo más. */
export type StoneId = 'mas' | 'cero' | 'm1' | 'm2' | 'm3' | 'm4' | 'ojo' | 'campana' | 'ancla' | 'hondo';

export type LocId =
  | 'faro' | 'lecho' | 'muelle' | 'pulperia' | 'capilla'
  | 'estacion' | 'observatorio' | 'socavon' | 'salar';
export type HeroId = 'ines' | 'mateo' | 'elvira' | 'bautista';
/** Únicos: tienen historia propia y se pueden resolver sin matarlos. */
export type NamedId = 'vidal' | 'ulloa' | 'constanza' | 'amalia';
export type CreatureId = 'salobre' | 'zancuda' | 'velo' | 'doblador' | NamedId;
/** Versiones mejoradas: se consiguen con experiencia, entre partidas. */
export type ImprovedId = 'farol2' | 'barreta2' | 'revolver2' | 'diapason2' | 'perro2' | 'vendas2' | 'tonico2' | 'dinamita2' | 'jornal2' | 'botas2' | 'destellos2' | 'barreno2' | 'frecuencia2' | 'cordel2';
export type CardId =
  | 'farol' | 'barreta' | 'revolver' | 'caja' | 'diapason' | 'botas' | 'cera' | 'amuleto' | 'perro' | 'telegrafista' | 'pulpera'
  | 'lente' | 'poncho' | 'trompeta' | 'martillo'
  | 'dinamita' | 'tirosal' | 'tonico' | 'vendas' | 'reloj' | 'carta' | 'contener' | 'caracola' | 'jornal' | 'impulso' | 'arena'
  | 'destellos' | 'barreno' | 'camara' | 'nooigo'
  | 'aceite' | 'guardia' | 'contraluz' | 'relevo'
  | 'mecha' | 'derrumbe' | 'cuadrilla' | 'faena'
  | 'fonografo' | 'frecuencia' | 'apuntes' | 'resonancia'
  | 'cordel' | 'bronce' | 'aprendiz' | 'compas'
  | 'pulso' | 'oido' | 'fe' | 'instinto'
  | ImprovedId
  | 'frio' | 'voz'
  | 'apagada' | 'deuda' | 'tono' | 'repique' | 'insomnio' | 'temblor' | 'sed';
export type Slot = 'mano' | 'cuerpo' | 'amuleto' | 'compañía';
export type Difficulty = 'calma' | 'vigilia' | 'naufragio';

/** Situaciones que las cartas reconocen. */
export type When = 'ciega' | 'silencio' | 'ruido' | 'mano';
/** Momentos que despiertan a un apoyo en juego. */
export type Trigger = 'ciega' | 'mata' | 'calla' | 'insiste' | 'campana';

/** Efectos declarativos: el contenido describe, el motor ejecuta. */
export type Effect =
  | { k: 'hp' | 'luc' | 'eco' | 'tide' | 'actions' | 'coins' | 'draw' | 'discard' | 'boost'; n: number }
  | { k: 'noise'; n: number; at?: LocId }
  | { k: 'ecosAt'; at: LocId; n: number }
  | { k: 'card'; id?: CardId }
  /** Echa una piedra en la bolsa para el resto de la noche. */
  | { k: 'bag'; stone: StoneId }
  /** Deja una carga encima del investigador hasta que la suelte. */
  | { k: 'burden'; id: CardId }
  | { k: 'spawn'; creature: CreatureId; at?: LocId }
  | { k: 'move'; to: LocId }
  | { k: 'hurtHere' | 'hurtOne' | 'stunHere'; n: number }
  /** Aparta las peores piedras de la bolsa hasta el amanecer. */
  | { k: 'seal'; n: number }
  /** Consume el ruido de tu lugar y lo convierte en otra cosa, uno por uno. */
  | { k: 'drain'; to: 'hurt' | 'draw'; max: number }
  | { k: 'if'; when: When; then: Effect[]; else?: Effect[] }
  /** El siguiente enemigo con nombre llegará al amanecer. */
  | { k: 'named' }
  | { k: 'hush' } | { k: 'sweep' };

export interface TestSpec { attr: Attr; diff: number }

export interface Choice {
  label: string;
  /** Ecos que cuesta elegir esta opción. */
  cost?: number;
  test?: TestSpec;
  win: Effect[];
  winText: string;
  fail?: Effect[];
  failText?: string;
  /** Lo que la historia recordará de esta decisión. */
  flag?: Flag;
}
/** Decisiones que cambian el final y pasan a la siguiente noche. */
export type Flag = 'aviso' | 'secreto' | 'lamarca' | 'solo' | 'rota' | 'badajo';
export type OmenId = 'grito' | 'hundir' | 'llamar' | 'escuchar';
/** Encuentro de un lugar o, con `title`, un momento de la historia. `hero` lo reserva para un investigador. */
export interface Encounter { id: string; loc?: LocId; title?: string; hero?: HeroId; text: string; choices: Choice[] }

export interface HeroDef {
  id: HeroId; name: string; role: string; hp: number; luc: number;
  attrs: Record<Attr, number>; power: string;
  /** Cómo juega su mazo. */
  style: { name: string; text: string };
  /** Lo que hace al sacar el Ancla. */
  anchor: { text: string; effects: Effect[] }; line: string;
}
export interface CreatureDef {
  id: CreatureId; name: string; hp: number; speed: number;
  hitHp: number; hitLuc: number;
  /** Persigue al héroe aunque no haya ruido. */
  hunts?: boolean;
  /** Ruido que hace cada noche en su lugar. */
  tolls?: number;
  /** Dificultad para herirla y para zafarse de ella. */
  fight: number; evade: number;
  /** Devuelve el golpe si fallas al atacar, o al zafarte. */
  fierce?: boolean; alert?: boolean;
  /** Experiencia por deshacerla. */
  xp?: number;
  title?: string; named?: boolean;
  /** Al golpear se lleva una pista. */
  steals?: boolean;
  /** Resta a todas las pruebas mientras está contigo, despierta. */
  aura?: number;
  /** Ningún golpe le quita más que esto. */
  cap?: number;
  hint: string;
}
export type TestKind = 'search' | 'attack' | 'slip' | 'lamp' | 'toll' | 'choice' | 'tide' | 'settle';
export interface CardDef {
  id: CardId; name: string; text: string; type: 'apoyo' | 'suceso' | 'pericia' | 'debilidad' | 'adversidad';
  /** Fichas para jugarla; en una debilidad que se queda, fichas para soltarla. */
  cost: number;
  /** Jugarla no gasta acción. */
  fast?: boolean;
  slot?: Slot;
  icons: Attr[];
  /** Exclusiva de un investigador. */
  hero?: HeroId;
  /** Suma a tu valor en ciertas pruebas mientras está en juego. */
  bonus?: { on: TestKind[]; n: number; when?: When };
  /** Se activa solo, una vez por ronda. */
  react?: { on: Trigger; do: Effect[] };
  /** Cargas. Las de ataque se gastan solas. */
  uses?: number;
  daily?: boolean;
  damage?: number;
  attackNoise?: number;
  guardLuc?: number;
  /** Daño que recibe en tu lugar antes de perderse. */
  soak?: { hp: number; luc: number };
  use?: Effect[];
  /** Pide elegir un lugar del mapa. */
  aim?: boolean;
  /** Solo se puede jugar con una criatura presente. */
  foe?: boolean;
  /** Pericia: lo que da si la prueba sale bien. */
  win?: Effect[];
  /** Mejorada: de qué carta viene y cuánta experiencia cuesta. */
  base?: CardId; xp?: number;
  onDraw?: Effect[];
  dawn?: Effect[];
}
/** Carta en juego frente al investigador. */
export interface InPlay { id: CardId; uses: number; hp: number; luc: number }
export interface LocationDef {
  id: LocId; name: string; links: LocId[]; diff: number;
  special?: { label: string; cost?: number; effects: Effect[]; sweep?: boolean };
}
export interface TideCard { id: string; title: string; text: string; effects: Effect[]; from?: number; to?: number;
  /** Adversidad: hay que superarla o sufrir `effects`. `rule` lo dice en una línea. */
  test?: TestSpec; rule?: string }

export interface Creature { uid: number; type: CreatureId; loc: LocId; hp: number; stun: number; /** Aciertos para resolverlo sin pelear. */ calm?: number }

export type TestSource =
  | { t: 'search' } | { t: 'attack'; uid: number } | { t: 'slip'; uid: number } | { t: 'settle'; uid: number }
  | { t: 'lamp' } | { t: 'toll' } | { t: 'choice'; enc: string; i: number } | { t: 'tide'; id: string };

export type Pending =
  | { kind: 'encounter'; id: string }
  | { kind: 'test'; test: TestSpec; source: TestSource; freeRerolls: number;
      /** Antes de meter la mano en la bolsa se comprometen cartas; después solo queda insistir. */
      stone: StoneId | null; insisted: boolean; skill: number; added: number; committed: CardId[] };

export interface Hero {
  id: HeroId; hp: number; luc: number; loc: LocId; play: InPlay[]; hand: CardId[]; deck: CardId[]; discard: CardId[]; coins: number; boost: number; ecos: number; freeReroll: boolean;
}
export type Outcome = 'victoria' | 'cuerpo' | 'mente' | 'marea' | 'huida';

export interface GameState {
  v: 8;
  /** Enemigos con nombre: quién falta, quién llega al amanecer y cómo terminó cada uno. */
  names: NamedId[]; due: NamedId[]; ends: Partial<Record<NamedId, 'paz' | 'caido'>>;
  /** Piedras apartadas hasta el amanecer. */
  sealed: StoneId[];
  /** Secreto que espera en cada lugar. */
  secrets: Partial<Record<LocId, string>>;
  /** Toques que pide la campana: más cuantas menos luces ardan. */
  need: number;
  /** Lamarca todavía puede distraer al Oyente una vez. */
  favor: boolean;
  /** Cuántas voces ha oído. Las pistas gastadas no se olvidan. */
  heard: number;
  flags: Flag[];
  /** Lo que el Oyente hará esta noche; se anuncia con una ronda de anticipación. */
  omen: OmenId | null;
  rng: number;
  difficulty: Difficulty;
  round: number;
  actions: number;
  tide: number;
  tideMax: number;
  /** Etapas de la marea ya cumplidas. */
  stage: number;
  act: 1 | 2 | 3;
  lamps: Partial<Record<LocId, number>>;
  tolls: number;
  hero: Hero;
  bag: StoneId[];
  creatures: Creature[];
  nextUid: number;
  noise: Partial<Record<LocId, number>>;
  ecosAt: Record<LocId, number>;
  /** Se puede cambiar la mano inicial una vez, antes de actuar. */
  canRedraw: boolean;
  tideDeck: string[];
  encDecks: Partial<Record<LocId, string[]>>;
  pending: Pending | null;
  over: Outcome | null;
  stats: { slain: number; insisted: number; xp: number };
}

export type Action =
  | { a: 'move'; to: LocId }
  | { a: 'search' } | { a: 'special' } | { a: 'objective' } | { a: 'end' }
  | { a: 'attack' | 'evade' | 'settle'; uid: number }
  | { a: 'play'; i: number } | { a: 'use'; card: CardId; at?: LocId } | { a: 'commit'; i: number }
  /** Abandonar la noche sin caer. */
  | { a: 'flee' }
  | { a: 'draw' } | { a: 'coin' } | { a: 'redraw' } | { a: 'shed'; card: CardId }
  | { a: 'choose'; i: number }
  | { a: 'cast' } | { a: 'insist' } | { a: 'accept' };

/** Todo lo que ocurre se narra como eventos; la escena los reproduce en orden. */
export type GameEvent =
  | { e: 'walk'; from: LocId; to: LocId }
  | { e: 'stone'; stone: StoneId; mod: number; skill: number; diff: number; ok: boolean; again: boolean; attr: Attr }
  | { e: 'bag'; stone: StoneId }
  | { e: 'result'; ok: boolean; margin: number; source: TestSource }
  | { e: 'noise'; at: LocId; n: number }
  | { e: 'hush' }
  | { e: 'hp' | 'luc' | 'eco' | 'actions'; n: number }
  | { e: 'ecosAt'; at: LocId; n: number }
  | { e: 'coins'; n: number } | { e: 'boost'; n: number }
  | { e: 'card'; id: CardId; found: boolean } | { e: 'discard'; id: CardId } | { e: 'reshuffle' } | { e: 'redraw' }
  | { e: 'played'; id: CardId } | { e: 'used'; id: CardId } | { e: 'commit'; id: CardId; added: number } | { e: 'soak'; id: CardId; dead: boolean }
  | { e: 'weakness'; id: CardId } | { e: 'shed'; id: CardId }
  | { e: 'spawn'; uid: number; type: CreatureId; at: LocId }
  | { e: 'creep'; uid: number; path: LocId[] }
  | { e: 'follow'; uid: number; to: LocId }
  | { e: 'provoke' } | { e: 'stage'; i: number }
  | { e: 'strike'; uid: number }
  | { e: 'hurt'; uid: number; n: number; dead: boolean }
  | { e: 'stun'; uid: number }
  | { e: 'seal'; stones: StoneId[] }
  | { e: 'react'; id: CardId }
  /** Una criatura con nombre llega, se calma un poco, o termina su historia. */
  | { e: 'arrive'; id: NamedId } | { e: 'calm'; uid: number; n: number } | { e: 'rest'; uid: number } | { e: 'named'; id: NamedId; how: 'paz' | 'caido' }
  | { e: 'encounter'; id: string }
  /** `fx`: lo que dio o costó, para mostrarlo junto al texto. */
  | { e: 'story'; text: string; fx: readonly Effect[] }
  | { e: 'clue'; i: number }
  | { e: 'secret'; id: string; at: LocId }
  /** Una decisión anterior se hace sentir. */
  | { e: 'payback'; flag: Flag }
  | { e: 'night' } | { e: 'dawn'; round: number }
  | { e: 'tide'; n: number; tide: number }
  | { e: 'tideCard'; id: string }
  | { e: 'act'; act: 1 | 2 | 3 }
  | { e: 'lamp'; at: LocId; progress: number; lit: boolean }
  | { e: 'toll'; total: number; n: number }
  | { e: 'pulse'; omen: OmenId } | { e: 'omen'; omen: OmenId } | { e: 'unbind' }
  | { e: 'over'; outcome: Outcome };
