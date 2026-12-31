# Vigilia de Sal

Juego de tablero digital de horror cósmico, en 3D y para un jugador. Se juega en el navegador, con el teléfono en horizontal.

Puerto Ánimas, 1927. El mar se retiró anoche y no volvió. Mundo, personajes, criaturas, textos, reglas, arte y sonido son originales.

## Cómo se juega

1. Reúne 4 ecos y descífralos en el Observatorio.
2. Enciende el Faro, la Capilla y el Socavón.
3. Tañe la campana del Salar antes de que la marea se complete.

Las criaturas van hacia el ruido. Atacar hace ruido, la piedra del Ojo hace ruido, y tú puedes hacerlo en otra parte a propósito.

Cada investigador tiene un mazo de 20 cartas y dos debilidades. Los **apoyos** se quedan en juego, los **sucesos** se usan una vez, las **pericias** se comprometen en las pruebas, y las **debilidades** actúan solas al robarlas.

- **Pruebas:** sacas una piedra de la bolsa, se suma a tu valor y debes igualar la dificultad. Antes puedes comprometer cartas con el símbolo de la prueba; cada símbolo suma 1. La bolsa cambia durante la noche: cada luz echa una piedra buena y cada etapa de la marea, una mala.
- **Criaturas:** la que está en tu lugar te traba. Todo lo que no sea atacar o zafarte te cuesta un golpe, y si te vas te sigue.
- **Enemigos con nombre:** Vidal, Ulloa, los de La Constanza y la falsa Amalia. Cada investigador conoce a uno. Se vencen a golpes o se resuelven sin pelear, que da más experiencia.
- **Marea:** sube cada noche y cambia el pueblo al cruzar dos marcas. Cada noche trae una carta: criaturas, sucesos del pueblo o adversidades que hay que superar.
- **Acto final:** el Oyente anuncia de día lo que hará de noche, y cambia cuando la campana va por la mitad.
- **Ronda:** día, criaturas, encuentro, marea y amanecer. La etapa se ve siempre arriba, cada aviso dice su causa (`src/app/narrator.ts`) y el cuaderno guarda lo que pasó.
- **Decisiones:** la historia pregunta tres veces. Cambian el final y quedan guardadas para el siguiente escenario.
- **Entre partidas:** la experiencia mejora cartas, el mazo se puede cambiar, y caer deja cicatrices. Se guarda en el navegador (`src/core/diary.ts`).

## Desarrollo

```
npm install
npm run dev        # servidor local, también visible desde el teléfono en la misma red
npm test           # reglas
npm run build      # versión final en dist/
npm run simulate   # miles de partidas automáticas para medir el equilibrio
npm run bake       # vuelve a esculpir modelos y mundo (solo si cambias tools/)
```

## Estructura

| Carpeta | Qué hace |
| --- | --- |
| `src/content` | Investigadores, cartas y mazos, criaturas, lugares, encuentros y escenario. Solo datos. |
| `src/core` | Motor de reglas puro: `dispatch(estado, acción) → { estado, eventos }`. Sin gráficos. |
| `src/app` | `director.ts` convierte eventos en cámara, animación y sonido. `game.ts` une todo. |
| `src/render` | Escena, materiales, posproceso, bolsa, animación. |
| `src/audio` | Música y efectos sintetizados en vivo. |
| `src/ui` | Interfaz sobre la escena. `card.ts` compone las cartas y `art.ts` dibuja sus ilustraciones y reversos. |
| `tools` | Esculturas y mundo como código, que se hornean a `src/assets`. |
| `dev` | Visores, capturas y partidas automáticas en el navegador. |

## Historia

El mundo, los personajes y la cronología están en [`docs/mundo.md`](docs/mundo.md) (cuenta toda la trama). Los textos de la historia están en `src/content/story.ts`.

## Añadir contenido

- **Carta:** su id en `CardId`, una entrada en `src/content/cards.ts`, su ilustración en `src/ui/art.ts` y una copia en algún mazo.
- **Encuentro o carta de marea:** una entrada más en `src/content`. Los efectos disponibles están en `Effect` (`src/core/types.ts`).
- **Secreto:** una entrada en `src/content/secrets.ts`. Se reparten al azar, uno por lugar.
- **Criatura:** datos en `creatures.ts`, escultura en `tools/sculpt/creatures.ts`, movimiento en `src/render/animate.ts`, voz en `src/audio/audio.ts`.
- **Enemigo con nombre:** además, su entrada en `src/content/named.ts` con sus dos desenlaces.
- **Lugar:** datos en `locations.ts`, posición en `layout.ts`, edificio en `tools/world/places.ts`, y luego `npm run bake`.
- **Escenario:** hoy hay uno, en `scenario.ts`. Los tres actos están escritos en el motor; un segundo escenario pedirá volverlos configurables.

## Rendimiento

Unas 20 llamadas de dibujo y 200.000 triángulos por cuadro. Todas las luces fijas salen de una textura, las sombras se recalculan solo si algo se mueve, y la resolución baja sola si el teléfono no alcanza. Hay tres niveles de gráficos en el menú.
