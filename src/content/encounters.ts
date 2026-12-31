import type { Encounter } from '../core/types.ts';

/** Cuatro encuentros por lugar, y uno propio de cada investigador. Frases cortas: se leen de un vistazo en el teléfono. */
export const ENCOUNTERS: Encounter[] = [
  { id: 'faro1', loc: 'faro', text: 'En la escalera del faro hay un candado reventado y la huella de un zapato fino. Así no calzan los pescadores.', choices: [
    { label: 'Levantar la puerta caída', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Debajo quedó un cristal de sal. Guarda una voz.', fail: [{ k: 'hp', n: -1 }], failText: 'La puerta resbala y te cae en el hombro.' },
    { label: 'Escuchar si hay alguien', test: { attr: 'temple', diff: 2 }, win: [{ k: 'luc', n: 1 }], winText: 'Solo viento. Por una vez, solo viento.', fail: [{ k: 'luc', n: -1 }], failText: 'Alguien sube detrás de ti, peldaño por peldaño. Cuando giras, no hay nadie.' } ] },
  { id: 'faro2', loc: 'faro', text: 'El libro de guardia del faro termina hace tres noches. La última línea dice: «Orden de la gerencia: apagar».', choices: [
    { label: 'Estudiar las mareas anotadas', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'tide', n: -1 }], winText: 'Comparas treinta años de mareas. El mar tardará un poco más de lo que creías.', fail: [{ k: 'luc', n: -1 }], failText: 'Las cifras se mueven. Al final de la columna está tu nombre.' },
    { label: 'Arrancar la hoja', win: [{ k: 'noise', n: 1 }, { k: 'eco', n: 1 }], winText: 'Te llevas la prueba. El papel cruje, y el ruido baja por toda la torre.' } ] },
  { id: 'faro3', loc: 'faro', text: 'Un casillero cerrado con llave. Alguien golpea desde adentro y pide salir con la voz del ayudante del faro, que partió hace dos noches.', choices: [
    { label: 'Forzar la cerradura', test: { attr: 'vigor', diff: 3 }, win: [{ k: 'card' }], winText: 'No hay nadie. Solo las cosas del ayudante, y una te sirve.', fail: [{ k: 'noise', n: 2 }], failText: 'La cerradura aguanta. Los golpes de adentro se vuelven furiosos.' },
    { label: 'Preguntarle qué quiere', win: [{ k: 'luc', n: -1 }, { k: 'eco', n: 1 }], winText: 'Repite tus palabras, cada vez más parecida a ti. Entre ellas se le escapa una voz ajena.' } ] },

  { id: 'lecho1', loc: 'lecho', text: 'Un bote quedó varado donde había seis metros de agua. La sopa sigue caliente. Los pescadores acaban de irse a pie, hacia el Salar.', choices: [
    { label: 'Registrar el bote', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'card' }], winText: 'Bajo la bancada hay algo envuelto en hule.', fail: [{ k: 'noise', n: 1 }], failText: 'Vuelcas la olla. El golpe corre por todo el lecho vacío.' },
    { label: 'Comer y descansar', win: [{ k: 'hp', n: 2 }, { k: 'luc', n: -1 }], winText: 'Te hace bien. Comes frente a tres platos servidos para gente que no volverá.' } ] },
  { id: 'lecho2', loc: 'lecho', text: 'Zapatos. Cientos, en fila sobre el fango, apuntando al Salar. Los que oyen la voz se descalzan antes de bajar.', choices: [
    { label: 'Seguir la fila', test: { attr: 'temple', diff: 2 }, win: [{ k: 'eco', n: 2 }], winText: 'En el último par hay sal, y en la sal, dos voces.', fail: [{ k: 'luc', n: -2 }], failText: 'Al final de la fila hay un espacio vacío. Es de tu talla.' },
    { label: 'Patear la fila', win: [{ k: 'noise', n: 2 }, { k: 'luc', n: 1 }], winText: 'Los desparramas con rabia y te sientes mejor. Algo, lejos, te oyó.' } ] },
  { id: 'lecho3', loc: 'lecho', text: 'Un solo pozo conserva agua de mar. Sube y baja despacio, al ritmo de lo que respira bajo el Salar.', choices: [
    { label: 'Meter el brazo', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Del fondo sacas un cristal que todavía habla.', fail: [{ k: 'hp', n: -1 }], failText: 'Algo te toma de la muñeca. Te sueltas, pero no sin daño.' },
    { label: 'Taparlo con piedras', win: [{ k: 'tide', n: -1 }, { k: 'hp', n: -1 }], winText: 'Te destrozas las manos. El pozo deja de respirar, y el pueblo gana una noche.' } ] },

  { id: 'muelle1', loc: 'muelle', text: 'Los barcos cuelgan de sus amarras sobre el fondo seco. En uno, algo golpea el casco desde adentro.', choices: [
    { label: 'Subir a bordo', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'card' }], winText: 'Era un cabo suelto. En el armario del capitán encuentras algo útil.', fail: [{ k: 'hp', n: -1 }], failText: 'La amarra cede y caes contra el casco.' },
    { label: 'Cortar la amarra', win: [{ k: 'noise', n: 3, at: 'lecho' }], winText: 'El barco se estrella en el lecho. Todo lo que ronda por el puerto irá hacia allá.' } ] },
  { id: 'muelle2', loc: 'muelle', text: 'Un pescador viejo camina hacia el Salar arrastrando su red. Dice que su hermano lo llama. Su hermano se ahogó en 1909.', choices: [
    { label: 'Sujetarlo', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'eco', n: 1 }, { k: 'hp', n: 1 }], winText: 'Despierta en tus brazos. Te da su petaca y el cristal que llevaba apretado en la mano.', fail: [{ k: 'hp', n: -1 }], failText: 'Tiene la fuerza de los sonámbulos. Te arrastra tres metros antes de calmarse.' },
    { label: 'Preguntarle qué dice la voz', test: { attr: 'temple', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Te lo repite palabra por palabra, y entiendes algo nuevo.', fail: [{ k: 'luc', n: -1 }], failText: 'Te lo repite palabra por palabra. Ahora tú también la oyes.' } ] },
  { id: 'muelle3', loc: 'muelle', text: 'La bocina de niebla suena sola. Algo sopla desde el otro extremo y prueba notas, como quien aprende a hablar.', choices: [
    { label: 'Taparla con estopa', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'hush' }], winText: 'El puerto entero queda en silencio.', fail: [{ k: 'noise', n: 2 }], failText: 'Se te escapa un bramido que se oye en todo el pueblo.' },
    { label: 'Dejarla hablar', win: [{ k: 'noise', n: 1 }, { k: 'eco', n: 1 }], winText: 'Tarda, pero forma una frase completa. La anotas.' } ] },

  { id: 'pulperia1', loc: 'pulperia', text: 'El pulpero atiende con cera en los oídos y la puerta trancada. Escribe en un papel: «Dime quiénes se fueron y te doy lo que quieras».', choices: [
    { label: 'Decirle los nombres', win: [{ k: 'luc', n: -1 }, { k: 'card' }], winText: 'Cuesta decirlos en voz alta. Él los anota uno por uno y te paga con mercadería.' },
    { label: 'Pedirle que ayude al pueblo', test: { attr: 'ingenio', diff: 3 }, win: [{ k: 'card' }], winText: 'Escribe: «Por el pueblo, entonces». Y abre el estante de atrás.', fail: [], failText: 'Niega con la cabeza y baja la cortina.' } ] },
  { id: 'pulperia2', loc: 'pulperia', text: 'Estos sacos de sal vienen del Salar. Uno está tibio. Cuando acercas la mano, te saluda por tu nombre.', choices: [
    { label: 'Abrirlo', test: { attr: 'temple', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Dentro hay un cristal grande como un puño. Guarda una voz.', fail: [{ k: 'luc', n: -1 }], failText: 'Dentro solo hay sal. La voz ya está en la pieza contigo.' },
    { label: 'Enterrarlo bajo los demás', win: [{ k: 'hp', n: -1 }, { k: 'tide', n: -1 }], winText: 'Cargas sacos hasta que se calla. Con un oído menos, el Oyente tarda más.' } ] },
  { id: 'pulperia3', loc: 'pulperia', text: 'La hija del pulpero cuenta frascos en voz alta para no oír a su madre, que la llama desde la calle. Su madre bajó al Salar hace dos noches.', choices: [
    { label: 'Contar con ella', test: { attr: 'temple', diff: 2 }, win: [{ k: 'luc', n: 2 }], winText: 'Cuentan a dúo hasta que la calle se calla. A ti también te hace bien.', fail: [{ k: 'luc', n: -1 }], failText: 'Pierdes la cuenta, y en ese silencio la voz dice también tu nombre.' },
    { label: 'Pedirle un frasco', win: [{ k: 'card', id: 'tonico' }, { k: 'noise', n: 1 }], winText: 'Te lanza un tónico. Otro frasco cae y se quiebra.' } ] },

  { id: 'capilla1', loc: 'capilla', text: 'Los fundadores del puerto tallaron estos santos en sal y los pusieron mirando al piso. Nadie recuerda por qué.', choices: [
    { label: 'Buscar bajo el piso', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Vigilaban. Bajo una baldosa hay un cristal escondido.', fail: [{ k: 'luc', n: -1 }], failText: 'Levantas la baldosa. La oscuridad de abajo respira.' },
    { label: 'Girarlos hacia la pared', win: [{ k: 'luc', n: 1 }, { k: 'noise', n: 1 }], winText: 'La sal chirría, pero descansas de esas caras.' } ] },
  { id: 'capilla2', loc: 'capilla', text: 'Desde el confesionario te habla alguien a quien extrañas. Murió hace años. Igual espera que le contestes.', choices: [
    { label: 'No contestar', test: { attr: 'temple', diff: 3 }, win: [{ k: 'eco', n: 2 }], winText: 'Insiste, se enreda y empieza a mezclar voces ajenas. Sacas dos en limpio.', fail: [{ k: 'luc', n: -1 }], failText: 'Aprietas los dientes. La voz sigue hasta el final.' },
    { label: 'Contestar una sola palabra', win: [{ k: 'luc', n: -1 }, { k: 'hp', n: 2 }], winText: 'Dices «perdón». Te quita algo que no sabes nombrar, y dejas de sentir el cansancio.' } ] },
  { id: 'capilla3', loc: 'capilla', text: 'Al campanario le falta la campana: los fundadores la llevaron al Salar. La cuerda sigue colgando, tirante.', choices: [
    { label: 'Tirar de la cuerda', win: [{ k: 'noise', n: 3 }, { k: 'eco', n: 1 }], winText: 'Muy lejos, bajo la sal, suena un golpe. Todos lo oyen, y alguien contesta.' },
    { label: 'Trepar', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'card', id: 'diapason' }], winText: 'Arriba quedó el diapasón con que la afinaron.', fail: [{ k: 'hp', n: -1 }], failText: 'La cuerda se afloja a mitad de camino.' } ] },

  { id: 'estacion1', loc: 'estacion', text: 'Seis vecinos esperan el tren con cera en los oídos. El último salió hace dos días y nadie se atreve a decírselo.', choices: [
    { label: 'Acompañarlos un rato', test: { attr: 'temple', diff: 2 }, win: [{ k: 'actions', n: 1 }], winText: 'Te hacen un lugar en la banca. Te levantas con más ánimo para seguir.', fail: [{ k: 'luc', n: -1 }], failText: 'Uno se saca la cera para oírte. Sonríe, se levanta y se va hacia el Salar.' },
    { label: 'Buscar algo útil en su equipaje', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'card' }], winText: 'Te lo dan antes de que lo pidas. Ya no van a viajar.', fail: [{ k: 'noise', n: 2 }], failText: 'Se cae una maleta y el andén entero retumba.' } ] },
  { id: 'estacion2', loc: 'estacion', text: 'El telégrafo recibe un mensaje, aunque la línea está cortada hace tres noches. Repite: «¿QUIÉN QUEDA?»', choices: [
    { label: 'Contestar «nadie»', test: { attr: 'temple', diff: 2 }, win: [{ k: 'tide', n: -1 }], winText: 'El Oyente se queda esperando una voz que no llega. Ganas tiempo.', fail: [{ k: 'luc', n: -1 }], failText: 'Responde de inmediato: «QUEDAS TÚ».' },
    { label: 'Copiar los mensajes viejos', win: [{ k: 'eco', n: 1 }, { k: 'noise', n: 1 }], winText: 'Entre las preguntas hay una respuesta que alguien no debió dar. El aparato repica mientras escribes.' } ] },
  { id: 'estacion3', loc: 'estacion', text: 'Bajo el andén hay un refugio. Adentro alguien arrastra una silla. La tranca está puesta por fuera.', choices: [
    { label: 'Abrir y bajar', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'eco', n: 1 }, { k: 'card', id: 'vendas' }], winText: 'No hay nadie. Quedaron un botiquín y un cristal que habla.', fail: [{ k: 'hp', n: -1 }, { k: 'noise', n: 1 }], failText: 'La silla te golpea en la oscuridad. Nadie la sostenía.' },
    { label: 'Dejar la tranca puesta', win: [], winText: 'La silla se detiene. Quien cerró tenía sus razones.' } ] },

  { id: 'obs1', loc: 'observatorio', text: 'Vidal giró el telescopio hacia el piso. Por el lente se ve a través de la sal, hasta el fondo. En el fondo algo se mueve.', choices: [
    { label: 'Mirar', test: { attr: 'temple', diff: 3 }, win: [{ k: 'eco', n: 2 }], winText: 'Son los vecinos que bajaron, hablando todos a la vez. Distingues dos voces.', fail: [{ k: 'luc', n: -2 }], failText: 'Lo que está con ellos gira hacia ti, despacio, como si el lente también dejara pasar el sonido.' },
    { label: 'Devolverlo al cielo', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'luc', n: 1 }], winText: 'Las estrellas siguen en su lugar. Algo, al menos, sigue en su lugar.', fail: [{ k: 'noise', n: 1 }], failText: 'El riel oxidado chilla por todo el cerro.' } ] },
  { id: 'obs2', loc: 'observatorio', text: 'Vidal fotografió el Salar todas las noches de este año. Bajo la sal hay una espiral, y en cada placa es más grande.', choices: [
    { label: 'Ordenarlas por fecha', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Creció de golpe la semana en que murió Amalia, la hija del gerente Lamarca.', fail: [{ k: 'luc', n: -1 }], failText: 'En la última placa apareces tú, de espaldas, mirando las placas.' },
    { label: 'Quebrarlas', win: [{ k: 'tide', n: -1 }, { k: 'noise', n: 2 }], winText: 'Vidal sospechaba que mirarlo lo alimenta. Haces mucho ruido, pero ganas tiempo.' } ] },
  { id: 'obs3', loc: 'observatorio', text: 'Con este péndulo, Vidal medía la respiración de lo que duerme bajo el Salar. Se detuvo hace tres noches, cuando el mar se fue.', choices: [
    { label: 'Echarlo a andar', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'actions', n: 1 }], winText: 'Ahora sabes cuánto dura cada pausa, y puedes aprovecharla.', fail: [{ k: 'tide', n: 1 }], failText: 'Arranca de golpe. Abajo, algo toma el mismo compás y se apura.' },
    { label: 'Llevarte el reloj', win: [{ k: 'card', id: 'reloj' }, { k: 'luc', n: -1 }], winText: 'Sin su tictac, la pieza queda demasiado callada.' } ] },

  { id: 'soc1', loc: 'socavon', text: 'Una vagoneta sube sola desde el fondo. Trae los cascos de la cuadrilla que la Compañía dio por perdida hace nueve años.', choices: [
    { label: 'Frenarla', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Entre los cascos hay sal, y en la sal, una voz.', fail: [{ k: 'hp', n: -1 }], failText: 'No alcanzas a trabarla y te golpea al pasar.' },
    { label: 'Dejarla pasar', win: [{ k: 'noise', n: 2, at: 'estacion' }], winText: 'Rueda cuesta abajo y se estrella en la Estación.' } ] },
  { id: 'soc2', loc: 'socavon', text: 'La galería once está tapiada. La Compañía habló de un derrumbe, pero el muro es de ladrillo y lo levantaron desde afuera.', choices: [
    { label: 'Abrir un hueco', test: { attr: 'vigor', diff: 3 }, win: [{ k: 'card' }, { k: 'eco', n: 1 }], winText: 'Nunca hubo derrumbe. Quedan herramientas buenas y un cristal que habla.', fail: [{ k: 'noise', n: 2 }], failText: 'El muro aguanta, y los golpes bajan por toda la mina.' },
    { label: 'Leer lo rayado en el muro', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: '«No canten. Nos oye.» Copias también lo demás.', fail: [{ k: 'luc', n: -1 }], failText: 'Del otro lado, alguien lo lee contigo en voz alta.' } ] },
  { id: 'soc3', loc: 'socavon', text: 'Una veta de sal brilla en el techo. Los mineros antiguos hacían nudos con ella y se los colgaban al cuello para no oír voces.', choices: [
    { label: 'Cortar un trozo', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'card', id: 'amuleto' }], winText: 'Lo atas como hacían ellos. Las voces quedan más lejos.', fail: [{ k: 'hp', n: -1 }], failText: 'La veta se parte y te cae encima.' },
    { label: 'Acercar el oído', win: [{ k: 'eco', n: 1 }, { k: 'luc', n: -1 }], winText: 'Por la veta llega una conversación del fondo. Te cuesta dejar de escuchar.' } ] },

  { id: 'salar1', loc: 'salar', text: 'Las huellas de los vecinos terminan aquí, en mitad del Salar. No hay hoyo ni grieta. Entre ellas hay unas que calzan con tus botas.', choices: [
    { label: 'Seguirlas', test: { attr: 'temple', diff: 2 }, win: [{ k: 'eco', n: 1 }], winText: 'Te llevan a un cristal enterrado. Lo de abajo también imita los pasos.', fail: [{ k: 'luc', n: -1 }], failText: 'Caminas un buen trecho antes de notar que te estás descalzando.' },
    { label: 'Borrarlas todas', win: [{ k: 'hush' }], winText: 'Barres la sal con el abrigo. Nada podrá seguirte por el rastro.' } ] },
  { id: 'salar2', loc: 'salar', text: 'La sal es transparente aquí. Debajo camina gente del pueblo con los ojos cerrados. Una mujer se detiene justo bajo tus pies.', choices: [
    { label: 'Quedarte inmóvil', test: { attr: 'temple', diff: 2 }, win: [{ k: 'luc', n: 1 }], winText: 'La mujer sigue su camino. Vuelves a respirar.', fail: [{ k: 'luc', n: -1 }], failText: 'Levanta la cara y mueve los labios. Dice tu nombre.' },
    { label: 'Correr', test: { attr: 'vigor', diff: 2 }, win: [{ k: 'actions', n: 1 }], winText: 'Cruzas antes de que levante la cara.', fail: [{ k: 'noise', n: 2 }], failText: 'Cada paso retumba como un tambor.' } ] },
  { id: 'salar3', loc: 'salar', text: 'Un piano en medio del Salar. El gerente Lamarca lo dejó aquí para Amalia, su hija muerta. Las teclas bajan solas.', choices: [
    { label: 'Tocar la nota que falta', win: [{ k: 'noise', n: 2 }, { k: 'eco', n: 1 }], winText: 'El Salar repite la melodía completa. En la repetición hay una voz.' },
    { label: 'Cerrar la tapa', test: { attr: 'temple', diff: 2 }, win: [{ k: 'luc', n: 1 }], winText: 'Se hace silencio. Te parece que alguien lo agradece.', fail: [{ k: 'hp', n: -1 }], failText: 'La tapa cae antes, sobre tus dedos.' } ] },

  { id: 'faro4', loc: 'faro', text: 'Desde el faro se ve una línea blanca en el horizonte. Es el mar, detenido. A ratos avanza un poco, como si probara.', choices: [
    { label: 'Calcular cuánto falta', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'tide', n: -1 }], winText: 'Con un catalejo y paciencia, descubres que hay más tiempo del que creías.', fail: [{ k: 'noise', n: 2, at: 'muelle' }], failText: 'Mientras calculas, la línea avanza. En el muelle crujen las amarras.' },
    { label: 'Registrar la torre', win: [{ k: 'coins', n: 1 }], winText: 'En el abrigo del ayudante hay una ficha de la Compañía.' } ] },
  { id: 'lecho4', loc: 'lecho', text: 'Una puerta sin casa, de pie en el fango. Es de la parte del puerto que el mar se llevó en 1896. Alguien golpea del otro lado.', choices: [
    { label: 'Abrirla', test: { attr: 'temple', diff: 3 }, win: [{ k: 'eco', n: 2 }], winText: 'Nadie. En el umbral hay dos cristales de sal, uno sobre otro.', fail: [{ k: 'luc', n: -1 }], failText: 'Del otro lado está tu casa, con la mesa puesta. Cierras de un portazo.' },
    { label: 'Llevarte las cartas del buzón', win: [{ k: 'draw', n: 1 }, { k: 'noise', n: 1 }], winText: 'Son de gente que ya pasó por esto, y dan buenos consejos. Detrás de ti, la puerta golpea.' } ] },
  { id: 'muelle4', loc: 'muelle', text: 'Los pescadores guardaron baldes con agua de mar. Dicen que lo de abajo se adormece con el ruido de las olas.', choices: [
    { label: 'Volcarlos sobre el lecho', test: { attr: 'vigor', diff: 3 }, win: [{ k: 'tide', n: -1 }, { k: 'coins', n: 1 }], winText: 'Suena como una ola pequeña, y el suelo se aquieta. En el último balde brilla una ficha.', fail: [{ k: 'hp', n: -1 }], failText: 'Pesan demasiado. Te caes con el tercero.' },
    { label: 'Escuchar el fondo de uno', win: [{ k: 'eco', n: 1 }, { k: 'luc', n: -1 }], winText: 'Hay sal en el fondo, y una voz que te pide que la dejes ahí.' } ] },
  { id: 'pulperia4', loc: 'pulperia', text: 'En el libro de fiados, la Compañía le sigue cobrando a los muertos de la galería once. La página siguiente lleva tu nombre.', choices: [
    { label: 'Revisar la cuenta', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'coins', n: 3 }], winText: 'Te debían a ti. Cobras.', fail: [{ k: 'coins', n: -2 }], failText: 'La cuenta está bien hecha. Te toca pagar.' },
    { label: 'Quemar el libro', win: [{ k: 'luc', n: 1 }, { k: 'noise', n: 1 }], winText: 'Arde con ganas. Esta noche varias familias van a dormir mejor, y tú también.' } ] },
  { id: 'capilla4', loc: 'capilla', text: 'Doce velas encendidas, una por cada familia que perdió a alguien. La última fila de bancas está vacía.', choices: [
    { label: 'Sentarte a descansar', win: [{ k: 'luc', n: 2 }, { k: 'tide', n: 1 }], winText: 'Cierras los ojos un momento. Cuando los abres, las velas están a la mitad.' },
    { label: 'Buscar entre las ofrendas', test: { attr: 'ingenio', diff: 2 }, win: [{ k: 'draw', n: 2 }], winText: 'Encuentras cosas que te servirán. Prometes devolverlas.', fail: [{ k: 'luc', n: -1 }], failText: 'Las velas se apagan juntas, con un soplo cerca de tu oreja.' } ] },
  { id: 'estacion4', loc: 'estacion', text: 'El reloj del andén anda hacia atrás desde que el mar se fue. El jefe de estación dice que cuenta lo que le queda al pueblo.', choices: [
    { label: 'Organizar el día con ese reloj', test: { attr: 'temple', diff: 3 }, win: [{ k: 'actions', n: 2 }], winText: 'Dejas de correr. De pronto el día alcanza para más.', fail: [{ k: 'actions', n: -1 }], failText: 'Te quedas mirándolo. Cuando reaccionas, perdiste una hora.' },
    { label: 'Romperlo', win: [{ k: 'noise', n: 2 }, { k: 'coins', n: 2 }], winText: 'Estalla en el andén. De la caja caen fichas olvidadas.' } ] },
  { id: 'obs4', loc: 'observatorio', text: 'El último apunte de Vidal se corta a mitad de una frase: «Anoche me habló con la voz de mi». La tinta todavía está fresca.', choices: [
    { label: 'Buscar cómo termina', test: { attr: 'ingenio', diff: 3 }, win: [{ k: 'eco', n: 1 }, { k: 'draw', n: 1 }], winText: '«Madre», dice otra página. Vidal sabía a quién iba a oír, y dejó todo anotado.', fail: [{ k: 'luc', n: -1 }], failText: 'La frase sigue en la hoja siguiente, con tu letra.' },
    { label: 'Llevarte los apuntes', win: [{ k: 'draw', n: 1 }], winText: 'Los leerás luego, con más luz.' } ] },
  { id: 'soc4', loc: 'socavon', text: 'Una jaula de canario, abierta. El pájaro canta más abajo, en una galería donde ya no queda aire para un pájaro.', choices: [
    { label: 'Silbarle una vez', test: { attr: 'temple', diff: 2 }, win: [{ k: 'luc', n: 2 }], winText: 'Sube aleteando y se posa en tu hombro. Estaba vivo.', fail: [{ k: 'noise', n: 2 }], failText: 'Te contesta un canario. Después te contestan cien.' },
    { label: 'Bajar hacia el canto', win: [{ k: 'eco', n: 1 }, { k: 'hp', n: -1 }], winText: 'No había pájaro. Había un cristal que lo imitaba, y un techo muy bajo.' } ] },
  { id: 'salar4', loc: 'salar', text: 'Una mesa larga, puesta en mitad del Salar. Cada plato tiene un puñado de sal y el nombre de un vecino que falta.', choices: [
    { label: 'Leer los nombres', test: { attr: 'ingenio', diff: 3 }, win: [{ k: 'eco', n: 2 }], winText: 'Dos de los platos todavía hablan. Los escuchas hasta el final.', fail: [{ k: 'luc', n: -1 }], failText: 'La última silla está corrida, lista para ti.' },
    { label: 'Tirar del mantel', win: [{ k: 'noise', n: 2 }, { k: 'luc', n: 1 }], winText: 'El estrépito es horrible. También es un alivio.' } ] },

  { id: 'p-ines', loc: 'faro', hero: 'ines', text: 'Sobre la mesa arde la lámpara que se te apagó en 1911. Esa noche se perdió un barco con once personas. Once voces esperan que hables.', choices: [
    { label: 'Pedirles perdón', test: { attr: 'temple', diff: 3 }, win: [{ k: 'bag', stone: 'mas' }, { k: 'luc', n: 1 }], winText: 'Se van callando una por una. Es la primera noche en dieciséis años en que eso te basta.', fail: [{ k: 'luc', n: -2 }], failText: 'Te contestan las once, y cada una dice su nombre.' },
    { label: 'Usar su aceite', win: [{ k: 'coins', n: 3 }], winText: 'La luz es luz. Llenas tu farol sin mirar la llama.' } ] },
  { id: 'p-mateo', loc: 'socavon', hero: 'mateo', text: 'Tu cuadrilla está sentada en la galería once, blanca de sal. Hace nueve años la Compañía tapió el muro con ellos adentro. Te guardaron el puesto.', choices: [
    { label: 'Contarles cómo sigue todo', test: { attr: 'vigor', diff: 4 }, win: [{ k: 'bag', stone: 'mas' }, { k: 'hp', n: 2 }], winText: 'Se ríen de lo de siempre. Después se levantan y te despejan el paso.', fail: [{ k: 'hp', n: -2 }], failText: 'La voz se te quiebra, y con ella un puntal.' },
    { label: 'Dejarles tu tabaco', win: [{ k: 'draw', n: 2 }], winText: 'A cambio te dan las herramientas que ya no usan.' } ] },
  { id: 'p-elvira', loc: 'observatorio', hero: 'elvira', text: 'En el gramófono de Vidal gira la grabación que hiciste del silencio del desierto. Al minuto doce, alguien respira. Por eso te pidió que vinieras.', choices: [
    { label: 'Escuchar hasta el final', test: { attr: 'ingenio', diff: 4 }, win: [{ k: 'bag', stone: 'mas' }, { k: 'eco', n: 1 }], winText: 'Es el Oyente, dormido. Ahora conoces su respiración y puedes distinguirla de la tuya.', fail: [{ k: 'luc', n: -2 }], failText: 'Al final, la grabación dice tu nombre y la fecha de hoy.' },
    { label: 'Rayar el disco', win: [{ k: 'hush' }, { k: 'coins', n: 1 }], winText: 'Un salto, otro salto, y nada. Nada de verdad.' } ] },
  { id: 'p-bautista', loc: 'capilla', hero: 'bautista', text: 'Bajo el altar está el mazo con que tocaste la campana del Salar en 1896, la otra vez que despertó. Lo dormiste. Te costó el oído.', choices: [
    { label: 'Volver a tomarlo', test: { attr: 'temple', diff: 4 }, win: [{ k: 'bag', stone: 'mas' }, { k: 'luc', n: 1 }], winText: 'Tus manos recuerdan el ritmo. Cinco golpes, como cinco olas.', fail: [{ k: 'hp', n: -2 }], failText: 'El golpe de entonces te sienta en el suelo. No lo oyes, pero todos sí.' },
    { label: 'Desarmarlo', win: [{ k: 'coins', n: 2 }, { k: 'draw', n: 1 }], winText: 'El bronce sirve para otras cosas, y necesitas otras cosas.' } ] },
];
