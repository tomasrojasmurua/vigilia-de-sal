import type { Diary } from '../core/diary.ts';
import type { Difficulty, GameState, HeroId } from '../core/types.ts';
import type { Quality } from '../render/stage.ts';

/** Guardado local. Si el navegador lo bloquea, el juego sigue funcionando sin guardar. */
const read = <T>(k: string): T | null => { try { const v = localStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; } };
const write = (k: string, v: unknown) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };

export interface Prefs { muted: boolean; quality: Quality | null; hints: string[]; hero?: HeroId; diff?: Difficulty }
export const storage = {
  game(): GameState | null { const s = read<GameState>('vigilia.partida'); return s?.v === 7 && !s.over ? s : null; },
  saveGame(s: GameState | null) { write('vigilia.partida', s); },
  /** Progreso de cada investigador entre partidas. */
  diary(): Diary { return read<Diary>('vigilia.diario') ?? {}; },
  saveDiary(d: Diary) { write('vigilia.diario', d); },
  prefs(): Prefs { return { muted: false, quality: null, hints: [], ...read<Partial<Prefs>>('vigilia.ajustes') }; },
  savePrefs(p: Prefs) { write('vigilia.ajustes', p); },
};
