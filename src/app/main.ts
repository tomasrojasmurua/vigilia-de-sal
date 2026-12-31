import '@fontsource/texturina/latin-500.css';
import '@fontsource/texturina/latin-600.css';
import '@fontsource/texturina/latin-700.css';
import '@fontsource/alegreya-sans/latin-500.css';
import '@fontsource/alegreya-sans/latin-700.css';
import '../ui/styles.css';
import { Game } from './game.ts';

const canvas = document.getElementById('view') as HTMLCanvasElement;
if (!document.createElement('canvas').getContext('webgl2')) {
  document.body.textContent = 'Este juego necesita WebGL 2. Actualiza el navegador.';
} else {
  const game = new Game(canvas);
  document.body.append(game.hud.root, game.screens.root);
  if (import.meta.env.DEV) Object.assign(window, { game });
  void game.boot();
  if (import.meta.env.PROD && 'serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
}
