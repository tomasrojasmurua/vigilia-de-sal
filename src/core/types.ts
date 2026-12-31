/** Contratos del juego. Este módulo no depende de render, audio ni interfaz. */

export type Attr = 'vigor' | 'ingenio' | 'temple';
/** Caras del dado de sal: luz = éxito, sal = nada, ojo = suma ruido y no se repite. */
export type Face = 'luz' | 'sal' | 'ojo';

export type LocId =
  | 'faro' | 'lecho' | 'muelle' | 'pulperia' | 'capilla'
  | 'estacion' | 'observatorio' | 'socavon' | 'salar';
export type HeroId = 'ines' | 'mateo' | 'elvira' | 'bautista';
export type CreatureId = 'salobre' | 'zancuda' | 'velo' | 'doblador';
export type ItemId =
  | 'farol' | 'barreta' | 'revolver' | 'dinamita' | 'tonico' | 'vendas' | 'cera'
  | 'caja' | 'amuleto' | 'botas' | 'diapason' | 'reloj' | 'carta';
export type Difficulty = 'calma' | 'vigilia' | 'naufragio';

/** Efectos declarativos: el contenido describe, el motor ejecuta. */
export type Effect =
  | { k: 'hp' | 'luc' | 'eco' | 'tide' | 'actions'; n: number }
  | { k: 'noise'; n: number; at?: LocId }
  | { k: 'ecosAt'; at: LocId; n: number }
  | { k: 'item'; id?: ItemId }
  | { k: 'spawn'; creature: CreatureId; at?: LocId }
  | { k: 'move'; to: LocId }
  | { k: 'hurtHere' | 'stunHere'; n: number }
  | { k: 'hush' };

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
  attrs: Record<Attr, number>; item: ItemId; power: string; line: string;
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
export interface ItemDef {
  id: ItemId; name: string; text: string;
  /** Dados extra permanentes para ciertas pruebas. */
  dice?: { on: TestKind[]; n: number };
  /** Ruido extra al usarse en un ataque. */
  attackNoise?: number;
  /** Reduce la lucidez que quitan las criaturas. */
  guardLuc?: number;
  /** Objeto de un solo uso. */
  use?: Effect[];
  /** El uso pide elegir un lugar del mapa. */
  aim?: boolean;
}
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
  id: HeroId; hp: number; luc: number; loc: LocId; items: ItemId[]; ecos: number; freeReroll: boolean;
}
export type Outcome = 'victoria' | 'cuerpo' | 'mente' | 'marea';

export interface GameState {
  v: 1;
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
  itemDeck: ItemId[];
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
  | { a: 'use'; item: ItemId; at?: LocId }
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
  | { e: 'item'; id: ItemId } | { e: 'itemUsed'; id: ItemId }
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
