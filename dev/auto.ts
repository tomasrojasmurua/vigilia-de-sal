/** Juega noches enteras a través de la dirección real (cámara, animación, textos), sin dibujar. */
import { bot } from '../tools/bot.ts';
import { newGame } from '../src/core/engine.ts';
import type { Game } from '../src/app/game.ts';
import type { HeroId } from '../src/core/types.ts';
export async function auto(game: Game, seeds: number[], heroes: HeroId[]) {
  const g = game as unknown as { begin(s: unknown, i: boolean): Promise<void> } & Game, st = game.stage as unknown as { renderer: { render(): void; compileAsync(): void }; stop(): void };
  st.renderer.render = () => {}; st.stop();
  Object.defineProperty(game.stage.tw, 'rate', { get: () => 40, set: () => {} });
  const pump = setInterval(() => { for (let i = 0; i < 6; i++) game.stage.frame(0.05); (document.querySelector('.panel.note.show,.panel.cardshow.show,.scene.show') as HTMLElement | null)?.click(); }, 0);
  game.hud.guard = 0; const out: string[] = [];
  for (let n = 0; n < seeds.length; n++) {
    await g.begin(newGame(heroes[n % heroes.length]!, 'calma', seeds[n]!), false);
    let steps = 0;
    while (game.state && !game.state.over && steps++ < 600) {
      const s = game.state, before = JSON.stringify(s); await game.act(bot(s));
      if (JSON.stringify(game.state) === before) throw new Error('la acción no avanzó: ' + JSON.stringify(bot(s)));
      if (!game.state!.over) {
        if (game.stage.creatures.size !== game.state!.creatures.length) throw new Error('escena y estado no coinciden');
        for (const c of game.state!.creatures) if (game.stage.creatures.get(c.uid)?.loc !== c.loc) throw new Error('criatura fuera de lugar');
      }
    }
    out.push(`${heroes[n % heroes.length]}: ${game.state?.over} en ${game.state?.round} rondas, acto ${game.state?.act}, ${steps} pasos`);
  }
  clearInterval(pump);
  return out;
}
