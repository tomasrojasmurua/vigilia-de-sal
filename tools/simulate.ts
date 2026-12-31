/** Juega miles de noches para medir el equilibrio. Uso: npm run simulate [partidas] */
import { newGame } from '../src/core/engine.ts';
import { HERO_IDS } from '../src/content/heroes.ts';
import type { Difficulty } from '../src/core/types.ts';
import { play } from './bot.ts';

const N = Number(process.argv[2] ?? 500);
for (const d of ['calma', 'vigilia', 'naufragio'] as Difficulty[]) {
  for (const h of HERO_IDS) {
    const tally: Record<string, number> = {};
    let rounds = 0;
    for (let i = 0; i < N; i++) {
      const s = play(newGame(h, d, i * 7919 + 13));
      tally[s.over ?? 'sin final'] = (tally[s.over ?? 'sin final'] ?? 0) + 1;
      rounds += s.round;
    }
    console.log(d.padEnd(10), h.padEnd(9), 'gana', `${Math.round(100 * (tally.victoria ?? 0) / N)}%`.padEnd(5), 'rondas', (rounds / N).toFixed(1), JSON.stringify(tally));
  }
}
