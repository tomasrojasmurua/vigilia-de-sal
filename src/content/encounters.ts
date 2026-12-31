import type { Encounter } from '../core/types.ts';

/** Cuatro encuentros por lugar, y uno propio de cada investigador. Frases cortas: se leen de un vistazo en el teléfono. */
export const ENCOUNTERS: Encounter[] = [
  { id: 'faro1', loc: 'faro', text: 'La lente gira sola. En cada vuelta ilumina a la misma persona, un poco más cerca.', choices: [
    { label: 'Detener la lente', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'El bronce cede. Entre los engranajes hay un eco atrapado.', fail: [{ k: 'hp', n: -1 }], failText: 'El engranaje muerde primero.' },
    { label: 'Contar las vueltas', test: { attr: 'temple', diff: 2 }, win: [{ k: 'luc', n: 1 }], winText: 'A la séptima ya no hay nadie. Respiras.', fail: [{ k: 'luc', n: -1 }], failText: 'A la séptima está detrás del vidrio.' } ] },
  { id: 'faro2', loc: 'faro', text: 'El libro de guardia tiene una entrada con fecha de mañana.', choices: [
    { label: 'Leerla', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'tide', n: -1 }], winText: 'Anota la hora exacta del reflujo. Ganas un respiro.', fail: [{ k: 'luc', n: -1 }], failText: 'Solo dice que la leíste.' },
    { label: 'Arrancar la hoja', win: [{ k: 'noise', n: 1 }, { k: 'eco', n: 1 }], winText: 'El papel grita al rasgarse.' } ] },
  { id: 'faro3', loc: 'faro', text: 'Un casillero cerrado. Desde dentro, alguien toca con cortesía.', choices: [
    { label: 'Forzarlo', test: { attr: 'vigor', diff: 3 }, win: [{ k: 'card' }], winText: 'Estaba vacío salvo por algo útil.', fail: [{ k: 'noise', n: 2 }], failText: 'La cerradura resiste y el golpe baja por toda la escalera.' },
    { label: 'Devolver el toque', win: [{ k: 'luc', n: -1 }, { k: 'eco', n: 1 }], winText: 'Contesta con tu propio ritmo.' } ] },

  { id: 'lecho1', loc: 'lecho', text: 'Un bote encallado, remos adentro, sopa aún caliente en la olla.', choices: [
    { label: 'Registrar el bote', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'card' }], winText: 'Bajo la bancada hay algo envuelto en hule.', fail: [{ k: 'noise', n: 1 }], failText: 'La olla cae. El lecho entero la oye.' },
    { label: 'Comer', win: [{ k: 'hp', n: 2 }, { k: 'luc', n: -1 }], winText: 'Está buena. Sabe a una cocina que recuerdas.' } ] },
  { id: 'lecho2', loc: 'lecho', text: 'Cientos de peces yacen en el fango, ordenados por tamaño.', choices: [
    { label: 'Seguir la fila', test: { attr: 'temple', diff: 2 }, win: [{ k: 'eco', n: 2 }], winText: 'El último no es un pez. Guarda lo que oyó.', fail: [{ k: 'luc', n: -2 }], failText: 'Al final hay un hueco de tu tamaño.' },
    { label: 'Romper el orden', win: [{ k: 'noise', n: 2 }, { k: 'luc', n: 1 }], winText: 'Pateas la fila. Algo lejano se molesta.' } ] },
  { id: 'lecho3', loc: 'lecho', text: 'Un pozo de agua quieta, la única que quedó. No te refleja.', choices: [
    { label: 'Meter la mano', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Sacas un eco, frío como una llave.', fail: [{ k: 'hp', n: -1 }], failText: 'Algo del otro lado también metió la mano.' },
    { label: 'Taparlo con piedras', win: [{ k: 'tide', n: -1 }, { k: 'hp', n: -1 }], winText: 'Te rompes las uñas, pero el pozo se cierra.' } ] },

  { id: 'muelle1', loc: 'muelle', text: 'Los barcos cuelgan de sus amarras sobre el vacío. Uno se mece.', choices: [
    { label: 'Subir a bordo', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'card' }], winText: 'El camarote está intacto. Tomas lo que sirve.', fail: [{ k: 'hp', n: -1 }], failText: 'La cuerda recuerda que no hay mar.' },
    { label: 'Cortar la amarra', win: [{ k: 'noise', n: 3, at: 'lecho' }], winText: 'El casco se estrella abajo. Todo lo que escucha mira hacia allá.' } ] },
  { id: 'muelle2', loc: 'muelle', text: 'Un pescador remienda una red sin mirarla. La red tira de él.', choices: [
    { label: 'Ayudarlo a soltar', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'eco', n: 1 }, { k: 'hp', n: 1 }], winText: 'Te da las gracias y un eco que pescó anoche.', fail: [{ k: 'hp', n: -1 }], failText: 'La red elige. Te deja marcas.' },
    { label: 'Preguntarle qué oye', test: { attr: 'temple', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Te lo canta entero, sin respirar.', fail: [{ k: 'luc', n: -1 }], failText: 'Te lo canta entero. Ahora lo oyes tú.' } ] },
  { id: 'muelle3', loc: 'muelle', text: 'La bocina de niebla exhala sin que nadie la toque.', choices: [
    { label: 'Taponarla', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'hush' }], winText: 'El silencio cae sobre el puerto como una lona.', fail: [{ k: 'noise', n: 2 }], failText: 'Ahora suena más agudo.' },
    { label: 'Responderle', win: [{ k: 'noise', n: 1 }, { k: 'eco', n: 1 }], winText: 'Imitas la nota. Algo la guarda en ti.' } ] },

  { id: 'pulperia1', loc: 'pulperia', text: 'El pulpero atiende a oscuras. «Fiado no. Se paga con un recuerdo».', choices: [
    { label: 'Pagar', win: [{ k: 'luc', n: -1 }, { k: 'card' }], winText: 'Olvidas el nombre de una calle. Sales con las manos llenas.' },
    { label: 'Regatear', test: { attr: 'ingenio', diff: 3 }, win: [{ k: 'card' }], winText: 'Acepta un recuerdo que no era tuyo.', fail: [], failText: '«Cerrado», dice, y siempre lo estuvo.' } ] },
  { id: 'pulperia2', loc: 'pulperia', text: 'Los sacos de sal están tibios. Uno late.', choices: [
    { label: 'Abrirlo', test: { attr: 'temple', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Dentro, un caracol enorme repite una conversación.', fail: [{ k: 'luc', n: -1 }], failText: 'Dentro hay una oreja. Se cierra.' },
    { label: 'Apilar los demás encima', win: [{ k: 'hp', n: -1 }, { k: 'tide', n: -1 }], winText: 'Tarda en dejar de latir. Tu espalda también.' } ] },
  { id: 'pulperia3', loc: 'pulperia', text: 'Una niña cuenta frascos tras el mostrador. Va en el once mil.', choices: [
    { label: 'Contar con ella', test: { attr: 'temple', diff: 2 }, win: [{ k: 'luc', n: 2 }], winText: 'Terminan juntos. Sonríe y se va a casa.', fail: [{ k: 'luc', n: -1 }], failText: 'Pierdes la cuenta. Ella no.' },
    { label: 'Pedirle un frasco', win: [{ k: 'card', id: 'tonico' }, { k: 'noise', n: 1 }], winText: 'Te lo lanza. Otro cae y se quiebra.' } ] },

  { id: 'capilla1', loc: 'capilla', text: 'Los santos de sal miran hacia el piso.', choices: [
    { label: 'Mirar donde miran', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Una baldosa suelta, y debajo una frase.', fail: [{ k: 'luc', n: -1 }], failText: 'El piso les devuelve la mirada.' },
    { label: 'Volverlos al muro', win: [{ k: 'luc', n: 1 }, { k: 'noise', n: 1 }], winText: 'La sal chirría, pero descansas de sus caras.' } ] },
  { id: 'capilla2', loc: 'capilla', text: 'En el confesionario, una voz lista tus pecados antes que tú.', choices: [
    { label: 'Negarlos', test: { attr: 'temple', diff: 3 }, win: [{ k: 'eco', n: 2 }], winText: 'Titubea. Se le escapa más de lo que quería.', fail: [{ k: 'luc', n: -1 }], failText: 'Tenía testigos.' },
    { label: 'Aceptarlos', win: [{ k: 'luc', n: -1 }, { k: 'hp', n: 2 }], winText: 'Sales más ligero. Quizá demasiado.' } ] },
  { id: 'capilla3', loc: 'capilla', text: 'Del campanario vacío cuelga una cuerda tensa.', choices: [
    { label: 'Tirar', win: [{ k: 'noise', n: 3 }, { k: 'eco', n: 1 }], winText: 'No suena nada. Todos lo oyen.' },
    { label: 'Trepar', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'card', id: 'diapason' }], winText: 'Arriba, atado a la viga, un diapasón vibra solo.', fail: [{ k: 'hp', n: -1 }], failText: 'La cuerda se afloja a mitad de camino.' } ] },

  { id: 'estacion1', loc: 'estacion', text: 'Seis pasajeros esperan de espaldas a la vía.', choices: [
    { label: 'Esperar con ellos', test: { attr: 'temple', diff: 2 }, win: [{ k: 'actions', n: 1 }], winText: 'El tren no llega, pero el tiempo que esperaste te sobra.', fail: [{ k: 'luc', n: -1 }], failText: 'Ahora son siete.' },
    { label: 'Revisar su equipaje', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'card' }], winText: 'Nadie protesta. Nadie respira.', fail: [{ k: 'noise', n: 2 }], failText: 'Las seis maletas se abren a la vez.' } ] },
  { id: 'estacion2', loc: 'estacion', text: 'El telégrafo escribe solo. Es una pregunta, siempre la misma.', choices: [
    { label: 'Contestar «no»', test: { attr: 'temple', diff: 2 }, win: [{ k: 'tide', n: -1 }], winText: 'Hay una pausa larga. Muy larga.', fail: [{ k: 'luc', n: -1 }], failText: 'Pregunta si estás seguro.' },
    { label: 'Copiar el mensaje', win: [{ k: 'eco', n: 1 }, { k: 'noise', n: 1 }], winText: 'El aparato repica mientras escribes.' } ] },
  { id: 'estacion3', loc: 'estacion', text: 'Bajo el andén, alguien arrastra una silla.', choices: [
    { label: 'Bajar', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'eco', n: 1 }, { k: 'card', id: 'vendas' }], winText: 'Un refugio abandonado, con botiquín.', fail: [{ k: 'hp', n: -1 }, { k: 'noise', n: 1 }], failText: 'La silla te esperaba a ti.' },
    { label: 'No bajar', win: [], winText: 'La silla se detiene. Tú sigues.' } ] },

  { id: 'obs1', loc: 'observatorio', text: 'El telescopio apunta hacia abajo, a través del piso.', choices: [
    { label: 'Mirar', test: { attr: 'temple', diff: 3 }, win: [{ k: 'eco', n: 2 }], winText: 'Hay estrellas allá abajo. Las anotas todas.', fail: [{ k: 'luc', n: -2 }], failText: 'Una de las estrellas parpadea.' },
    { label: 'Girarlo al cielo', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'luc', n: 1 }], winText: 'Orión sigue donde lo dejaste.', fail: [{ k: 'noise', n: 1 }], failText: 'El riel gime por todo el cerro.' } ] },
  { id: 'obs2', loc: 'observatorio', text: 'Las placas fotográficas muestran el salar. En cada una hay una espiral mayor.', choices: [
    { label: 'Ordenarlas', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Es un oído. Se está abriendo.', fail: [{ k: 'luc', n: -1 }], failText: 'En la última estás tú, sosteniendo la placa.' },
    { label: 'Quebrarlas', win: [{ k: 'tide', n: -1 }, { k: 'noise', n: 2 }], winText: 'El vidrio cae y algo pierde la forma.' } ] },
  { id: 'obs3', loc: 'observatorio', text: 'El reloj de péndulo se detuvo. Su sombra no.', choices: [
    { label: 'Darle cuerda', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'actions', n: 1 }], winText: 'El minuto que faltaba es para ti.', fail: [{ k: 'tide', n: 1 }], failText: 'Avanza de golpe.' },
    { label: 'Llevarte el péndulo', win: [{ k: 'card', id: 'reloj' }, { k: 'luc', n: -1 }], winText: 'Pesa como un corazón.' } ] },

  { id: 'soc1', loc: 'socavon', text: 'Una vagoneta sube del fondo, sola, cargada de zapatos.', choices: [
    { label: 'Frenarla', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Un par aún camina. Lo escuchas.', fail: [{ k: 'hp', n: -1 }], failText: 'No frena. Tú sí.' },
    { label: 'Dejarla pasar', win: [{ k: 'noise', n: 2, at: 'estacion' }], winText: 'Rueda hasta la estación y allí se estrella.' } ] },
  { id: 'soc2', loc: 'socavon', text: 'Los mineros tapiaron una galería. Desde adentro.', choices: [
    { label: 'Abrir un hueco', test: { attr: 'vigor', diff: 3 }, win: [{ k: 'card' }, { k: 'eco', n: 1 }], winText: 'Dejaron herramientas, notas y ningún cuerpo.', fail: [{ k: 'noise', n: 2 }], failText: 'El muro aguanta. El ruido no.' },
    { label: 'Leer la tapia', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: '«No cantar», dice, y abajo la letra de la canción.', fail: [{ k: 'luc', n: -1 }], failText: 'Está escrita por el otro lado.' } ] },
  { id: 'soc3', loc: 'socavon', text: 'Una veta de sal late con luz propia.', choices: [
    { label: 'Extraer un trozo', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'card', id: 'amuleto' }], winText: 'Se anuda solo en tu palma.', fail: [{ k: 'hp', n: -1 }], failText: 'Corta hasta el hueso, sin dolor.' },
    { label: 'Apoyar la oreja', win: [{ k: 'eco', n: 1 }, { k: 'luc', n: -1 }], winText: 'Oyes tu propia oreja apoyada en la sal.' } ] },

  { id: 'salar1', loc: 'salar', text: 'Tus huellas llegan hasta aquí. Todavía no has caminado.', choices: [
    { label: 'Pisar sobre ellas', test: { attr: 'temple', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Calzan. Te llevan a un eco enterrado.', fail: [{ k: 'luc', n: -1 }], failText: 'Calzan mejor que tus botas.' },
    { label: 'Borrarlas', win: [{ k: 'hush' }], winText: 'El salar olvida que viniste.' } ] },
  { id: 'salar2', loc: 'salar', text: 'La costra es transparente aquí. Alguien camina debajo, pie con pie contigo.', choices: [
    { label: 'Detenerte', test: { attr: 'temple', diff: 2 }, win: [{ k: 'luc', n: 1 }], winText: 'Sigue de largo. No eras tú.', fail: [{ k: 'luc', n: -1 }], failText: 'Se detiene también, y levanta la vista.' },
    { label: 'Correr', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'actions', n: 1 }], winText: 'Lo dejas atrás. Por ahora.', fail: [{ k: 'noise', n: 2 }], failText: 'Cada paso retumba como un tambor.' } ] },
  { id: 'salar3', loc: 'salar', text: 'Un piano vertical, medio hundido en la sal.', choices: [
    { label: 'Tocar una nota', win: [{ k: 'noise', n: 2 }, { k: 'eco', n: 1 }], winText: 'La nota no termina. Baja.' },
    { label: 'Cerrar la tapa', test: { attr: 'temple', diff: 2 }, win: [{ k: 'luc', n: 1 }], winText: 'Alguien, adentro, agradece.', fail: [{ k: 'hp', n: -1 }], failText: 'La tapa se cierra antes, sobre tus dedos.' } ] },

  { id: 'faro4', loc: 'faro', text: 'Un barco hace señales desde donde había mar. Pide permiso para entrar.', choices: [
    { label: 'Negarlo con el haz', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'tide', n: -1 }], winText: 'La luz del barco parpadea y se va, ofendida.', fail: [{ k: 'noise', n: 2, at: 'muelle' }], failText: 'Entendió que sí. Oyes cadenas en el muelle.' },
    { label: 'Fingir que no lo viste', win: [{ k: 'coins', n: 1 }], winText: 'Buscas qué hacer con las manos. En el cajón hay una ficha.' } ] },
  { id: 'lecho4', loc: 'lecho', text: 'Una puerta de casa, de pie sobre el fango. Tiene correspondencia bajo el umbral.', choices: [
    { label: 'Abrir la puerta', test: { attr: 'temple', diff: 3 }, win: [{ k: 'eco', n: 2 }], winText: 'Del otro lado hay más lecho, y una voz que se había perdido.', fail: [{ k: 'luc', n: -1 }], failText: 'Del otro lado está tu casa. Cierras.' },
    { label: 'Llevarte las cartas', win: [{ k: 'draw', n: 1 }, { k: 'noise', n: 1 }], winText: 'Detrás de ti, la puerta golpea una vez.' } ] },
  { id: 'muelle4', loc: 'muelle', text: 'Una fila de baldes llenos. Es agua de mar. La única que queda.', choices: [
    { label: 'Volcarlos al lecho', test: { attr: 'vigor', diff: 3 }, win: [{ k: 'tide', n: -1 }, { k: 'coins', n: 1 }], winText: 'El fango bebe y se calma. En el último balde brillaba algo.', fail: [{ k: 'hp', n: -1 }], failText: 'Pesan como si estuvieran llenos de gente.' },
    { label: 'Mirarse en uno', win: [{ k: 'eco', n: 1 }, { k: 'luc', n: -1 }], winText: 'Tu reflejo termina una frase que no empezaste.' } ] },
  { id: 'pulperia4', loc: 'pulperia', text: 'El libro de fiados tiene una página con tu nombre. La deuda sube mientras lees.', choices: [
    { label: 'Corregir la suma', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'coins', n: 3 }], winText: 'Había un error a tu favor. Cobras.', fail: [{ k: 'coins', n: -2 }], failText: 'Había un error a tu favor. Ya no.' },
    { label: 'Quemar la página', win: [{ k: 'luc', n: 1 }, { k: 'noise', n: 1 }], winText: 'Arde con un quejido de contador.' } ] },
  { id: 'capilla4', loc: 'capilla', text: 'Doce velas encendidas. Alguien reservó la última fila para ti.', choices: [
    { label: 'Sentarte un momento', win: [{ k: 'luc', n: 2 }, { k: 'tide', n: 1 }], winText: 'Descansas. Cuando abres los ojos, las velas están a la mitad.' },
    { label: 'Llevarte las velas', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'draw', n: 2 }], winText: 'Nadie las cuenta. Sirven.', fail: [{ k: 'luc', n: -1 }], failText: 'Se apagan juntas, con un soplo cerca de tu oreja.' } ] },
  { id: 'estacion4', loc: 'estacion', text: 'El reloj del andén marca las horas hacia atrás. Funciona perfecto.', choices: [
    { label: 'Poner el tuyo a la par', test: { attr: 'temple', diff: 3 }, win: [{ k: 'actions', n: 2 }], winText: 'Durante un rato, el día te devuelve lo que gastaste.', fail: [{ k: 'actions', n: -1 }], failText: 'Olvidas algo que ibas a hacer. Ya lo habías hecho.' },
    { label: 'Pararlo de un golpe', win: [{ k: 'noise', n: 2 }, { k: 'coins', n: 2 }], winText: 'De la caja caen fichas de pasajeros que nunca subieron.' } ] },
  { id: 'obs4', loc: 'observatorio', text: 'Las notas del astrónomo terminan a mitad de palabra. La tinta sigue húmeda.', choices: [
    { label: 'Terminar la palabra', test: { attr: 'ingenio', diff: 3 }, win: [{ k: 'eco', n: 1 }, { k: 'draw', n: 1 }], winText: 'Era «escuchar». Lo demás se escribe solo.', fail: [{ k: 'luc', n: -1 }], failText: 'Era tu apellido.' },
    { label: 'Guardar las notas', win: [{ k: 'draw', n: 1 }], winText: 'Las lees luego, con más luz.' } ] },
  { id: 'soc4', loc: 'socavon', text: 'Una jaula de canario, abierta. El pájaro canta desde más abajo.', choices: [
    { label: 'Silbarle', test: { attr: 'temple', diff: 2 }, win: [{ k: 'luc', n: 2 }], winText: 'Sube, se posa en tu hombro y se duerme.', fail: [{ k: 'noise', n: 2 }], failText: 'Contesta. Contestan muchos.' },
    { label: 'Seguir el canto', win: [{ k: 'eco', n: 1 }, { k: 'hp', n: -1 }], winText: 'No había pájaro. Había un eco, y un techo bajo.' } ] },
  { id: 'salar4', loc: 'salar', text: 'Una mesa larga puesta para muchos. En cada plato, un puñado de sal.', choices: [
    { label: 'Leer los nombres', test: { attr: 'ingenio', diff: 3 }, win: [{ k: 'eco', n: 2 }], winText: 'Es la lista de quienes contestaron. Falta gente. Bien.', fail: [{ k: 'luc', n: -1 }], failText: 'La silla con tu nombre está corrida, lista.' },
    { label: 'Tirar del mantel', win: [{ k: 'noise', n: 2 }, { k: 'luc', n: 1 }], winText: 'El estrépito es horrible. También es un alivio.' } ] },

  { id: 'p-ines', loc: 'faro', hero: 'ines', text: 'La lámpara vieja, la que dejaste apagarse aquella noche, está encendida sobre la mesa.', choices: [
    { label: 'Pedir perdón a los del barco', test: { attr: 'temple', diff: 3 }, win: [{ k: 'bag', stone: 'mas' }, { k: 'luc', n: 1 }], winText: 'Nadie contesta. Es la primera noche en que eso te basta.', fail: [{ k: 'luc', n: -2 }], failText: 'Contestan. Son once, y cada uno dice su nombre.' },
    { label: 'Usar su aceite', win: [{ k: 'coins', n: 3 }], winText: 'La luz es luz. Llenas tu farol sin mirar la llama.' } ] },
  { id: 'p-mateo', loc: 'socavon', hero: 'mateo', text: 'Tu cuadrilla está sentada en la galería que se cerró hace nueve años. Te guardaron el puesto.', choices: [
    { label: 'Contarles cómo sigue todo', test: { attr: 'vigor', diff: 4 }, win: [{ k: 'bag', stone: 'mas' }, { k: 'hp', n: 2 }], winText: 'Se ríen de lo de siempre. Luego se levantan y despejan el paso.', fail: [{ k: 'hp', n: -2 }], failText: 'La voz se te quiebra, y con ella un puntal.' },
    { label: 'Dejarles tu tabaco', win: [{ k: 'draw', n: 2 }], winText: 'A cambio te dan las herramientas que ya no usan.' } ] },
  { id: 'p-elvira', loc: 'observatorio', hero: 'elvira', text: 'En el gramófono gira tu propia grabación del silencio. Al minuto doce, alguien respira.', choices: [
    { label: 'Escuchar hasta el final', test: { attr: 'ingenio', diff: 4 }, win: [{ k: 'bag', stone: 'mas' }, { k: 'eco', n: 1 }], winText: 'Era tu respiración. La mediste sin saberlo. Ahora sabes cuál no es la tuya.', fail: [{ k: 'luc', n: -2 }], failText: 'Al final dice tu nombre y la fecha de hoy.' },
    { label: 'Rayar el disco', win: [{ k: 'hush' }, { k: 'coins', n: 1 }], winText: 'Un salto, otro salto, y nada. Nada de verdad.' } ] },
  { id: 'p-bautista', loc: 'capilla', hero: 'bautista', text: 'La campana que te dejó sordo está en el suelo, intacta. Vibra. Lo sientes en los dientes.', choices: [
    { label: 'Apoyar las dos manos', test: { attr: 'temple', diff: 4 }, win: [{ k: 'bag', stone: 'mas' }, { k: 'luc', n: 1 }], winText: 'Se aquieta como un animal que te reconoce.', fail: [{ k: 'hp', n: -2 }], failText: 'El golpe te sienta en el suelo. No lo oyes, pero todos sí.' },
    { label: 'Desarmarla', win: [{ k: 'coins', n: 2 }, { k: 'draw', n: 1 }], winText: 'El bronce sirve para otra cosa. Siempre sirvió para otra cosa.' } ] },
];
