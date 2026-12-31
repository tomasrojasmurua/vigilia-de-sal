/** Contratos del juego. Este módulo no depende de render, audio ni interfaz. */

export type Attr = 'vigor' | 'ingenio' | 'temple';
/** Caras del dado de sal: luz = éxito, sal = nada, ojo = suma ruido y no se repite. */
export type Face = 'luz' | 'sal' | 'ojo';

export type LocId =
  | 'faro' | 'lecho' | 'muelle' | 'pulperia' | 'capilla'
  | 'estacion' | 'observatorio' | 'socavon' | 'salar';
export type HeroId = 'ines' | 'mateo' | 'elvira' | 'bautista';
export type CreatureId = 'salobre' | 'zancuda' | 'velo' | 'doblador';
export type CardId =
  | 'farol' | 'barreta' | 'revolver' | 'caja' | 'diapason' | 'botas' | 'cera' | 'amuleto' | 'perro' | 'telegrafista' | 'pulpera'
  | 'lente' | 'poncho' | 'trompeta' | 'martillo'
  | 'dinamita' | 'tirosal' | 'tonico' | 'vendas' | 'reloj' | 'carta' | 'contener' | 'caracola' | 'jornal' | 'impulso' | 'arena'
  | 'destellos' | 'barreno' | 'camara' | 'nooigo'
  | 'apagada' | 'deuda' | 'tono' | 'repique' | 'insomnio' | 'temblor' | 'sed';
export type Slot = 'mano' | 'cuerpo' | 'amuleto' | 'compañía';
export type Difficulty = 'calma' | 'vigilia' | 'naufragio';

/** Efectos declarativos: el contenido describe, el motor ejecuta. */
export type Effect =
  | { k: 'hp' | 'luc' | 'eco' | 'tide' | 'actions' | 'coins' | 'draw' | 'discard' | 'boost'; n: number }
  | { k: 'noise'; n: number; at?: LocId }
  | { k: 'ecosAt'; at: LocId; n: number }
  | { k: 'card'; id?: CardId }
  | { k: 'spawn'; creature: CreatureId; at?: LocId }
  | { k: 'move'; to: LocId }
  | { k: 'hurtHere' | 'hurtOne' | 'stunHere'; n: number }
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
}
export interface Encounter { id: string; loc: LocId; text: string; choices: Choice[] }

export interface HeroDef {
  id: HeroId; name: string; role: string; hp: number; luc: number;
  attrs: Record<Attr, number>; power: string; line: string;
}
export interface CreatureDef {
  id: CreatureId; name: string; hp: number; speed: number;
  hitHp: number; hitLuc: number;
  /** Persigue al héroe aunque no haya ruido. */
  hunts?: boolean;
  /** Ruido que hace cada noche en su lugar. */
  tolls?: number;
  hint: string;
}
export type TestKind = 'search' | 'attack' | 'slip' | 'lamp' | 'toll' | 'choice';
export interface CardDef {
  id: CardId; name: string; text: string; type: 'apoyo' | 'suceso' | 'debilidad';
  /** Fichas para jugarla; en una debilidad que se queda, fichas para soltarla. */
  cost: number;
  /** Jugarla no gasta acción. */
  fast?: boolean;
  slot?: Slot;
  icons: Attr[];
  /** Exclusiva de un investigador. */
  hero?: HeroId;
  /** Dados extra para ciertas pruebas mientras está en juego. */
  dice?: { on: TestKind[]; n: number };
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
  onDraw?: Effect[];
  dawn?: Effect[];
}
/** Carta en juego frente al investigador. */
export interface InPlay { id: CardId; uses: number; hp: number; luc: number }
export interface LocationDef {
  id: LocId; name: string; links: LocId[]; diff: number; ecos: number;
  special?: { label: string; cost?: number; effects: Effect[]; sweep?: boolean };
}
export interface TideCard { id: string; title: string; text: string; effects: Effect[]; from?: number; to?: number }

export interface Creature { uid: number; type: CreatureId; loc: LocId; hp: number; stun: number }

export type TestSource =
  | { t: 'search' } | { t: 'attack'; uid: number } | { t: 'slip'; to: LocId }
  | { t: 'lamp' } | { t: 'toll' } | { t: 'choice'; enc: string; i: number };

export type Pending =
  | { kind: 'encounter'; id: string }
  | { kind: 'test'; test: TestSpec; dice: Face[]; source: TestSource; freeRerolls: number };

export interface Hero {
  id: HeroId; hp: number; luc: number; loc: LocId; play: InPlay[]; hand: CardId[]; deck: CardId[]; discard: CardId[]; coins: number; boost: number; ecos: number; freeReroll: boolean;
}
export type Outcome = 'victoria' | 'cuerpo' | 'mente' | 'marea';

export interface GameState {
  v: 2;
  rng: number;
  difficulty: Difficulty;
  round: number;
  actions: number;
  tide: number;
  tideMax: number;
  act: 1 | 2 | 3;
  lamps: Partial<Record<LocId, number>>;
  tolls: number;
  hero: Hero;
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
  stats: { slain: number; insisted: number };
}

export type Action =
  | { a: 'move'; to: LocId }
  | { a: 'search' } | { a: 'special' } | { a: 'objective' } | { a: 'end' }
  | { a: 'attack'; uid: number }
  | { a: 'play'; i: number } | { a: 'use'; card: CardId; at?: LocId } | { a: 'commit'; i: number }
  | { a: 'draw' } | { a: 'coin' } | { a: 'redraw' } | { a: 'shed'; card: CardId }
  | { a: 'choose'; i: number }
  | { a: 'insist' } | { a: 'accept' };

/** Todo lo que ocurre se narra como eventos; la escena los reproduce en orden. */
export type GameEvent =
  | { e: 'walk'; from: LocId; to: LocId }
  | { e: 'roll'; dice: Face[]; test: TestSpec; source: TestSource }
  | { e: 'reroll'; dice: Face[]; changed: number[] }
  | { e: 'result'; ok: boolean; hits: number; source: TestSource }
  | { e: 'noise'; at: LocId; n: number }
  | { e: 'hush' }
  | { e: 'hp' | 'luc' | 'eco' | 'actions'; n: number }
  | { e: 'ecosAt'; at: LocId; n: number }
  | { e: 'coins'; n: number } | { e: 'boost'; n: number }
  | { e: 'card'; id: CardId; found: boolean } | { e: 'discard'; id: CardId } | { e: 'reshuffle' } | { e: 'redraw' }
  | { e: 'played'; id: CardId } | { e: 'used'; id: CardId } | { e: 'commit'; id: CardId; dice: Face[]; added: number } | { e: 'soak'; id: CardId; dead: boolean }
  | { e: 'weakness'; id: CardId } | { e: 'shed'; id: CardId }
  | { e: 'spawn'; uid: number; type: CreatureId; at: LocId }
  | { e: 'creep'; uid: number; path: LocId[] }
  | { e: 'strike'; uid: number }
  | { e: 'hurt'; uid: number; n: number; dead: boolean }
  | { e: 'stun'; uid: number }
  | { e: 'encounter'; id: string }
  | { e: 'story'; text: string }
  | { e: 'night' } | { e: 'dawn'; round: number }
  | { e: 'tide'; n: number; tide: number }
  | { e: 'tideCard'; id: string }
  | { e: 'act'; act: 1 | 2 | 3 }
  | { e: 'lamp'; at: LocId; progress: number; lit: boolean }
  | { e: 'toll'; total: number; n: number }
  | { e: 'pulse' }
  | { e: 'over'; outcome: Outcome };
