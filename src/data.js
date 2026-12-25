'use strict';
const VERSION = '__VERSION__';
// ---------- Familias, mares y rumbos ----------
const FAM = {
  sol:    { name: 'Sol',    dir: [0, 1],  dirName: 'sur',   color: '#ffc93c', dark: '#b9791a', opp: 'bruma' },
  lluvia: { name: 'Lluvia', dir: [-1, 0], dirName: 'oeste', color: '#4aa8e0', dark: '#225f94', opp: 'fuego' },
  fuego:  { name: 'Fuego',  dir: [1, 0],  dirName: 'este',  color: '#ef5b3c', dark: '#98291f', opp: 'lluvia' },
  bruma:  { name: 'Bruma',  dir: [0, -1], dirName: 'norte', color: '#a88be0', dark: '#5d438f', opp: 'sol' },
};
const SEAS = {
  calma:  { name: 'Mar de Calma',  desc: 'Aguas tranquilas. Todo crece a su ritmo y los precios son los de siempre.', water: ['#2a7f9e', '#3596b0', '#7fd0d2'] },
  sol:    { name: 'Mar del Sol',   desc: 'Nunca llueve. Lo del Sol crece el doble; lo de Bruma, la mitad.', water: ['#1f93b5', '#2fb0c4', '#a6ecdc'] },
  lluvia: { name: 'Mar de Lluvia', desc: 'Llueve cada día: no hace falta regar. Lo de Lluvia crece el doble; lo de Fuego, la mitad.', water: ['#2f5f86', '#3b7299', '#86b5cf'] },
  fuego:  { name: 'Mar de Fuego',  desc: 'Calima y ceniza caliente. Lo de Fuego crece el doble; lo de Lluvia, la mitad.', water: ['#3b5f78', '#51708a', '#e8b48a'] },
  bruma:  { name: 'Mar de Bruma',  desc: 'Niebla y luces raras. Lo de Bruma crece el doble; lo del Sol, la mitad.', water: ['#3f6a80', '#527f93', '#c2dce0'] },
};
const MAPN = 9;
function seaAt(x, y) {
  const dx = x - 4, dy = y - 4, ax = Math.abs(dx), ay = Math.abs(dy);
  if (Math.max(ax, ay) <= 1 || ax === ay) return 'calma';
  if (ax > ay) return dx > 0 ? 'fuego' : 'lluvia';
  return dy > 0 ? 'sol' : 'bruma';
}
// ---------- Cultivos ----------
// need: noches regadas hasta madurar · re: noches hasta volver a dar · w: cuánto tira de la isla
const CROPS = {
  papa:     { name: 'Papa',              fam: 'fuego',  need: 3, price: 26,  seed: 12,  w: 1,   e: 8,  shape: 'root' },
  pimienta: { name: 'Pimienta picona',   fam: 'fuego',  need: 5, re: 2, price: 26, seed: 45, w: 1.5, e: 6,  shape: 'bush' },
  uva:      { name: 'Uva malvasía',      fam: 'fuego',  need: 7, re: 3, price: 68, seed: 120, w: 2.2, e: 14, shape: 'vine' },
  millo:    { name: 'Millo',             fam: 'sol',    need: 3, price: 25,  seed: 11,  w: 1,   e: 9,  shape: 'stalk' },
  tomate:   { name: 'Tomate',            fam: 'sol',    need: 5, re: 2, price: 24, seed: 40, w: 1.5, e: 9,  shape: 'bush' },
  platano:  { name: 'Plátano',           fam: 'sol',    need: 7, re: 3, price: 62, seed: 110, w: 2.2, e: 18, shape: 'palm' },
  sandia:   { name: 'Sandía',            fam: 'sol',    need: 6, price: 165, seed: 65,  w: 2,   e: 30, shape: 'ground' },
  berros:   { name: 'Berros',            fam: 'lluvia', need: 2, price: 17,  seed: 8,   w: 1,   e: 6,  shape: 'leaf' },
  name:     { name: 'Ñame',              fam: 'lluvia', need: 5, price: 88,  seed: 36,  w: 1.6, e: 16, shape: 'bigleaf' },
  calabaza: { name: 'Calabaza',          fam: 'lluvia', need: 7, price: 190, seed: 72,  w: 2.2, e: 26, shape: 'ground' },
  seta:     { name: 'Seta azul',         fam: 'bruma',  need: 2, price: 17,  seed: 8,   w: 1,   e: 6,  shape: 'mush' },
  te:       { name: 'Té de niebla',      fam: 'bruma',  need: 4, re: 2, price: 25, seed: 40, w: 1.5, e: 7,  shape: 'leafbush' },
  luna:     { name: 'Flor de luna',      fam: 'bruma',  need: 6, price: 160, seed: 62,  w: 2,   e: 12, shape: 'flower' },
  violeta:  { name: 'Violeta del Teide', fam: 'bruma',  need: 8, price: 260, seed: 98,  w: 2.4, e: 10, shape: 'flower' },
};
// ---------- Objetos ----------
const ITEMS = {
  hierba:  { name: 'Hierba',            price: 3,   kind: 'otros' },
  madera:  { name: 'Madera',            price: 6,   kind: 'otros' },
  piedra:  { name: 'Piedra',            price: 6,   kind: 'otros' },
  huevo:   { name: 'Huevo',             price: 34,  kind: 'comida', e: 14, animal: 1 },
  leche:   { name: 'Leche de cabra',    price: 62,  kind: 'comida', e: 20, animal: 1 },
  lapa:    { name: 'Lapa',              price: 16,  kind: 'comida', e: 10 },
  concha:  { name: 'Concha',            price: 24,  kind: 'otros' },
  mora:    { name: 'Mora silvestre',    price: 14,  kind: 'comida', e: 12 },
  laurel:  { name: 'Hoja de laurel',    price: 18,  kind: 'otros' },
  coral:   { name: 'Coral',             price: 48,  kind: 'otros' },
  ambar:   { name: 'Ámbar',             price: 70,  kind: 'otros' },
  obsid:   { name: 'Obsidiana',         price: 55,  kind: 'otros' },
  perla:   { name: 'Perla de Jasconia', price: 220, kind: 'otros' },
};
const FISH = {
  sardina:  { name: 'Sardina',         price: 12,  diff: 1, seas: ['calma', 'sol', 'lluvia', 'fuego', 'bruma'], c: ['#8fb8cf', '#e6f1f5'] },
  caballa:  { name: 'Caballa',         price: 17,  diff: 1, seas: ['calma', 'lluvia', 'bruma'], c: ['#4d8fae', '#cfe5ea'] },
  vieja:    { name: 'Vieja colorada',  price: 30,  diff: 2, seas: ['calma', 'sol'], c: ['#d65545', '#f7c27a'] },
  sama:     { name: 'Sama',            price: 42,  diff: 2, seas: ['calma', 'fuego'], c: ['#e58a8a', '#fbe3dc'] },
  dorado:   { name: 'Dorado',          price: 56,  diff: 3, seas: ['sol'], c: ['#e5b930', '#5fb873'] },
  volador:  { name: 'Pez volador',     price: 37,  diff: 3, seas: ['sol'], c: ['#5a7fd6', '#d7e6ff'] },
  cherne:   { name: 'Cherne',          price: 53,  diff: 2, seas: ['lluvia'], c: ['#7b6a5a', '#cbb79d'] },
  morena:   { name: 'Morena',          price: 63,  diff: 3, seas: ['lluvia'], c: ['#5b4a2c', '#e0c25a'] },
  brasa:    { name: 'Pez brasa',       price: 69,  diff: 3, seas: ['fuego'], c: ['#e2492f', '#ffd166'] },
  piedra_p: { name: 'Pez piedra',      price: 46,  diff: 2, seas: ['fuego'], c: ['#6d5a63', '#a88b8b'] },
  farol:    { name: 'Pez farol',       price: 71,  diff: 3, seas: ['bruma'], c: ['#3c4f86', '#9ff3e0'] },
  fantasma: { name: 'Pez fantasma',    price: 60,  diff: 2, seas: ['bruma'], c: ['#b9d2e0', '#f5fbff'] },
  atun:     { name: 'Atún rey',        price: 130, diff: 4, seas: ['calma', 'sol', 'lluvia', 'fuego', 'bruma'], rare: 1, c: ['#2d4f8a', '#dfe9f2'] },
};
for (const k in FISH) ITEMS[k] = { ...FISH[k], kind: 'pez', e: 12 };
for (const k in CROPS) {
  ITEMS[k] = { ...CROPS[k], kind: 'cosecha', crop: k };
  ITEMS['s_' + k] = { name: 'Semillas: ' + CROPS[k].name, price: Math.floor(CROPS[k].seed / 3), kind: 'semilla', crop: k, fam: CROPS[k].fam };
}
// ---------- Cocina ----------
const RECIPES = {
  gofio:    { name: 'Gofio amasado',       need: { millo: 2 },                        price: 66,  e: 40, start: 1 },
  mojo:     { name: 'Papas con mojo',      need: { papa: 2, pimienta: 1 },            price: 104, e: 65, start: 1 },
  caldo:    { name: 'Caldo de pescado',    need: { pez: 2, papa: 1 },                 price: 125, e: 75 },
  potaje:   { name: 'Potaje de berros',    need: { berros: 2, papa: 1, name: 1 },     price: 190, e: 90 },
  queso:    { name: 'Queso ahumado',       need: { leche: 2 },                        price: 185, e: 45 },
  malvasia: { name: 'Vino malvasía',       need: { uva: 3 },                          price: 310, e: 25 },
  bizcocho: { name: 'Bizcocho del sur',    need: { platano: 1, huevo: 2, millo: 1 },  price: 215, e: 95 },
  tisana:   { name: 'Tisana de bruma',     need: { te: 2, luna: 1 },                  price: 285, e: 110 },
};
for (const k in RECIPES) ITEMS[k] = { name: RECIPES[k].name, price: RECIPES[k].price, kind: 'plato', e: RECIPES[k].e };
// ---------- Caracolas y lugares ----------
const PLACES = {
  roque: { sea: 'calma', x: 5, y: 4, name: 'Roque Dormido', need: { papa: 6 },
    text: 'Un roque enorme ronca en mitad del mar. En la grieta que tiene por boca brilla una caracola. Huele el aire: tiene hambre de papas.',
    done: 'El roque mastica, suspira y deja caer la Caracola de Calma en tus manos. Jasconia levanta la cabeza: la ha oído.',
    power: 'Silbo: cada 3 días puedes silbarle a Jasconia el rumbo de la noche, plantes lo que plantes.' },
  barco: { sea: 'bruma', x: 4, y: 0, name: 'Barco Fantasma', need: { tomate: 8, millo: 5 },
    text: 'Una carabela transparente flota entre la niebla. Su tripulación lleva siglos sin ver el sol. Piden algo que sepa a mediodía: tomates y millo.',
    done: 'Los marineros comen, se les pone color en la cara y se despiden con el sombrero. En la cubierta vacía queda la Caracola de Bruma.',
    power: 'Raíz de bruma: si Jasconia se sumerge, los cultivos de la orilla aguantan.' },
  playa: { sea: 'sol', x: 4, y: 8, name: 'Playa del Mediodía', need: { te: 6, seta: 8 },
    text: 'Una playa donde siempre son las doce. Los cangrejos llevan sombrilla y no duermen desde hace años. Sueñan con té de niebla y setas azules.',
    done: 'Los cangrejos se toman el té, cierran las sombrillas y se quedan fritos. El más viejo te deja la Caracola del Sol antes de roncar.',
    power: 'Día largo: el tiempo pasa más despacio y cada jornada te cunde más.' },
  catarata: { sea: 'lluvia', x: 0, y: 4, name: 'Catarata al Revés', need: { pimienta: 8, papa: 6 },
    text: 'El agua sube del mar al cielo. Detrás vive una familia de ranas gigantes que no entra en calor. Piden pimienta picona y papas.',
    done: 'Las ranas se ponen coloradas, croan de gusto y la catarata se para un segundo. Dentro estaba la Caracola de Lluvia.',
    power: 'Nube amiga: una vez cada 3 días puedes hacer llover sobre toda la granja.' },
  dragon: { sea: 'fuego', x: 8, y: 4, name: 'Boca del Dragón', need: { name: 4, berros: 10 },
    text: 'Un cráter a ras de agua con muy mal aliento. El volcán tiene la garganta seca y pide algo fresco: ñames y berros.',
    done: 'El volcán traga, carraspea y se disculpa. De la última tos sale rodando, tibia, la Caracola de Fuego.',
    power: 'Suelo templado: cada noche, algunas plantas crecen el doble.' },
};
const FINALE = { x: 6, y: 6, name: 'Costa de Tenerife', need: { mojo: 1, potaje: 1, bizcocho: 1, tisana: 1 } };
const SHELL_NAMES = { calma: 'Caracola de Calma', sol: 'Caracola del Sol', lluvia: 'Caracola de Lluvia', fuego: 'Caracola de Fuego', bruma: 'Caracola de Bruma' };
// ---------- Mejoras del taller ----------
const UPGRADES = {
  regadera: { name: 'Regadera', lv: [{ cost: 350, madera: 6, piedra: 4, d: 'Riega 3 casillas en línea' }, { cost: 1900, madera: 15, piedra: 15, d: 'Riega 3×3' }] },
  azada:    { name: 'Azada',    lv: [{ cost: 300, madera: 8, piedra: 4, d: 'Ara 3 casillas en línea' }, { cost: 1500, madera: 15, piedra: 12, d: 'Ara 3×3' }] },
  zurron:   { name: 'Zurrón de semillas', lv: [{ cost: 300, madera: 4, piedra: 0, d: 'Siembra 3 casillas en línea' }, { cost: 1100, madera: 10, piedra: 0, d: 'Siembra 3×3' }] },
  cana:     { name: 'Caña',     lv: [{ cost: 450, madera: 10, piedra: 2, d: 'Pescar es más fácil' }, { cost: 2200, madera: 15, piedra: 8, d: 'Mucho más fácil y pican antes' }] },
  hacha:    { name: 'Hacha y pico', lv: [{ cost: 400, madera: 8, piedra: 10, d: 'La mitad de golpes' }] },
  acequia:  { name: 'Acequia',  lv: [{ cost: 4200, madera: 10, piedra: 35, d: 'Los bancales de arriba se riegan solos' }, { cost: 9000, madera: 20, piedra: 45, d: 'También los de la orilla' }] },
  botas:    { name: 'Botas',    lv: [{ cost: 500, madera: 0, piedra: 0, d: 'Caminas más rápido' }, { cost: 2800, madera: 0, piedra: 0, d: 'Casi vuelas' }] },
  cama:     { name: 'Cama buena', lv: [{ cost: 900, madera: 20, piedra: 0, d: '+30 de energía máxima' }, { cost: 3500, madera: 30, piedra: 0, d: '+30 más' }] },
};
// ---------- Vecinos ----------
const NPCS = {
  nauzet: { name: 'Don Nauzet', role: 'farero', love: ['tisana', 'luna', 'caldo'], like: ['papa', 'te', 'laurel', 'sardina', 'caballa'],
    path: [[6, 9, 24], [10, 20, 25], [14, 20, 15], [19, 9, 24]],
    hi: 'Yo vigilo el horizonte desde antes de que tú nacieras. Y mira que se mueve, el condenado.',
    lines: [['El faro no avisa a los barcos. Avisa a la isla.', 'Las papas tiran al este, las setas al norte. La tierra tiene sus manías.', 'Si no sabes qué plantar, mira la carta. Si no sabes mirar la carta, pregúntame.', 'Una planta grande tira más que una semilla. Tiene más ganas de llegar.'],
      ['De joven quise irme. Remé tres días en línea recta y llegué al mismo muelle.', 'Jasconia ronca en do. Los días buenos, en sol.', 'Cuando dos rumbos opuestos tiran igual, la isla se queda quieta. Aprovecha para pescar.'],
      ['Contigo aquí duermo mejor. No se lo digas a Candelaria.', 'Hay noches en que apago el faro solo para ver las estrellas. Ella también mira.']],
    ev: ['Te voy a contar una cosa. Hace cuarenta años, Jasconia pasó tan cerca de Tenerife que vi a mi hermana tendiendo la ropa. Le silbé. Me saludó sin saber a quién. Y luego la isla se hundió en la niebla, como siempre.', 'Encontré las cartas de mi abuelo. Dice que Jasconia no huye de nadie: es que se perdió. Alguien le quitó el canto, y sin canto no sabe volver. Cinco caracolas, cinco notas. Y tú vas y las estás juntando.'],
    req: [
      { need: { seta: 4 }, t: 'Para el candil necesito setas azules, de las que brillan. Cuatro me apañan el mes.', ok: 'Mira cómo alumbran. Toma, unas perras y semillas de algo que tira fuerte al norte.', money: 120, items: { s_te: 5 } },
      { need: { caldo: 1 }, t: 'El médico, que soy yo, me ha recetado caldo de pescado.', ok: 'Esto resucita a un muerto. Y yo solo estaba cansado.', money: 260 },
      { need: { obsid: 1, ambar: 1 }, t: 'La lente del faro está ciega. Con una obsidiana y un trozo de ámbar la arreglo.', ok: 'Ahora sí. Esta noche nos van a ver hasta en La Gomera.', money: 420 },
      { need: { tisana: 1 }, t: 'Hay una tisana que hacía mi madre, de té de niebla y flor de luna. Daría lo que fuera.', ok: 'Es igual. Es exactamente igual. Perdona, se me ha metido salitre en el ojo.', money: 700, items: { perla: 1 } },
    ] },
  cande: { name: 'Candelaria', role: 'dueña de la venta', love: ['malvasia', 'violeta', 'queso'], like: ['tomate', 'uva', 'huevo', 'mora', 'platano'],
    path: [[6, 17, 23], [13, 21, 25], [15, 17, 23], [21, 16, 24]],
    hi: '¡Bienvenida la gente nueva! Yo vendo, compro y me entero de todo. En ese orden, más o menos.',
    lines: [['Lo que allí sobra, aquí falta. Ese es todo el secreto del negocio.', 'En el Mar de Bruma pagan los tomates a precio de oro. No ven el sol ni en pintura.', 'Las semillas buenas solo las traen los barcos de cada mar. Yo tengo las de diario.', 'Guarda cosecha para el siguiente mar. Vender en el sitio equivocado es tirar perras.'],
      ['El Yeray me debe tres meses de café. Yo no digo nada. Pero lo digo.', 'Apunto las ventas en una libreta y los cotilleos en otra. La segunda es más gorda.', 'Ayer soñé que teníamos carretera. ¿Tú sabes lo que es una rotonda? Qué maravilla.'],
      ['Si algún día anclamos, pongo una terraza. Con sombrillas. Y tú, café gratis.', 'Te he visto hablar con Jasconia. Yo le hablo cuando cierro. Escucha mejor que muchos.']],
    ev: ['¿Sabes por qué abrí la venta? Mi madre vendía a los barcos y siempre preguntaba lo mismo: "¿ustedes vienen o van?". Nadie supo contestar. Yo tampoco, todavía.', 'He echado cuentas. Si nos quedamos junto a Tenerife, me hago rica. Si seguimos navegando, no. Y llevo tres noches sin saber qué prefiero. Las cuentas no sirven para todo, mira tú.'],
    req: [
      { need: { millo: 5 }, t: 'Se me acabó el gofio y tengo a la isla de mal humor. ¿Me traes cinco de millo?', ok: '¡Salvaste el desayuno de todo el mundo!', money: 170, items: { s_tomate: 5 } },
      { need: { huevo: 4 }, t: 'Quiero hacer quesadillas y las gallinas de Guacimara están en huelga. ¿Cuatro huevos?', ok: 'Con esto hago para todos. Bueno, para mí y para probar.', money: 240, recipe: 'bizcocho' },
      { need: { sandia: 2 }, t: 'Una clienta de un velero quiere sandías. Dos, y bien gordas. Paga por adelantado.', ok: '¡Vaya bichos! La señora se va a tener que ir a remo del peso.', money: 560 },
      { need: { malvasia: 1 }, t: 'Este año cumplo los que cumplo. Me gustaría brindar con malvasía de la de verdad.', ok: 'Por la isla, por ti y por las cuentas claras.', money: 800, items: { s_violeta: 4 } },
    ] },
  yeray: { name: 'Yeray', role: 'carpintero y herrero', love: ['mojo', 'obsid', 'gofio'], like: ['papa', 'madera', 'piedra', 'sama', 'pimienta'],
    path: [[6, 25, 23], [12, 22, 26], [14, 25, 23], [20, 18, 25]],
    hi: '¡Buenas! Si se rompe, lo arreglo. Si no se rompe, también, y ahí es cuando se rompe.',
    lines: [['Tráeme madera y piedra y te dejo la regadera que ni la conoces.', 'La acequia es mi sueño. Agua sola, sin cargarla. ¿Tú te imaginas?', 'En la montaña salen piedras nuevas cada pocos días. Son escamas viejas, dice Idaira.'],
      ['Le debo café a Candelaria. No me mires así, ya lo sabe toda la isla.', 'Clavo cada tabla con cuidado. Imagínate un clavo en la espalda. Pues eso.', 'He inventado un martillo silencioso. No clava, pero qué paz.'],
      ['Estoy haciendo un barco. No para irme. Para poder decir que me quedé queriendo.', 'Contigo la isla suena distinto. Más llena.']],
    ev: ['Ven, que te enseño una cosa. Es una barca. Llevo seis años con ella. Cada vez que la acabo, le encuentro un fallo. Candelaria dice que el fallo soy yo, que no me quiero ir.', 'He terminado la barca. Le he puesto "Por si acaso". Y mira, al verla acabada se me quitaron las ganas de irme. La uso para echar la siesta.'],
    req: [
      { need: { madera: 8 }, t: 'Me he quedado sin madera a media silla. ¿Ocho troncos?', ok: 'De lujo. Toma, y siéntate en ella. Con cuidado.', money: 150, items: { s_pimienta: 5 } },
      { need: { mojo: 2 }, t: 'Trabajo mejor con papas con mojo. Dos platos. Uno para mí y otro para luego.', ok: 'Pica. Pica un montón. Me encanta.', money: 330 },
      { need: { piedra: 15 }, t: 'Voy a arreglar el muro del muelle antes de que se nos vaya al agua. Quince piedras.', ok: 'Ese muro aguanta ya hasta un estornudo de Jasconia.', money: 380 },
      { need: { coral: 2, obsid: 1 }, t: 'A la barca le falta el mascarón. Lo quiero de coral, con ojos de obsidiana.', ok: 'Se parece un poco a Candelaria. No le digas nada.', money: 650 },
    ] },
  guaci: { name: 'Guacimara', role: 'pastora', love: ['queso', 'bizcocho', 'sandia'], like: ['millo', 'leche', 'calabaza', 'mora', 'hierba'],
    path: [[6, 32, 28], [9, 28, 28], [13, 24, 27], [17, 32, 28]],
    hi: 'Hola. Las cabras ya sabían que venías. A mí me lo han dicho hoy.',
    lines: [['Una cabra contenta da leche buena. Una cabra triste se come tu sombrero.', 'La hierba que arrancas por ahí vale para el comedero. No la tires.', 'Acaricia a los animales cada día. Ellos llevan la cuenta.'],
      ['Mi abuela silbaba y venían las cabras. Yo silbo y viene Airam. Algo hago mal.', 'Una cabra se subió ayer al volcán. Estaba calentito. No quería bajar.', 'De noche se oye el corazón de Jasconia desde el corral. Va lento. Da gusto.'],
      ['Le he puesto tu nombre a un baifo. Es el más cabezota.', 'Si te cansas, siéntate con las cabras. Funciona siempre.']],
    ev: ['Cuando mi abuela murió, Jasconia no se movió en siete días. Ni una braza. Plantáramos lo que plantáramos. Desde entonces sé que nos conoce a todos por el paso.', 'Aprendí el silbo entero, ¿sabes? El de mi abuela. Ayer lo probé en la cabeza de Jasconia y me contestó. Bajito. Le faltaban notas, pero me contestó.'],
    req: [
      { need: { hierba: 8 }, t: 'Las cabras me han mirado raro. ¿Me traes ocho de hierba antes de que se organicen?', ok: 'Crisis superada. Quédate con esta gallina, que te sigue desde hace rato.', money: 60, animal: 'gallina' },
      { need: { calabaza: 2 }, t: 'Una cabra solo duerme si hay una calabaza cerca. No preguntes. Dos, por si acaso.', ok: 'Ya ronca. Eres un sol.', money: 480 },
      { need: { leche: 3 }, t: 'Quiero enseñarte a hacer queso, pero necesito tres de leche de tus cabras.', ok: 'Se ahúma despacio, con laurel y paciencia. Ya sabes hacerlo.', money: 260, recipe: 'queso' },
      { need: { bizcocho: 1 }, t: 'Es el cumpleaños de la cabra mayor. Sí, celebro los cumpleaños de las cabras.', ok: 'Ha soplado la vela. Bueno, se la ha comido.', money: 620 },
    ] },
  airam: { name: 'Airam', role: 'pescador', love: ['caldo', 'atun', 'malvasia'], like: ['vieja', 'sama', 'dorado', 'cherne', 'papa', 'lapa'],
    path: [[6, 21, 49], [12, 17, 44], [16, 21, 52], [21, 23, 46]],
    hi: '¡Chacho, por fin alguien con quien hablar! Los peces escuchan, pero no aportan.',
    lines: [['En cada mar pican cosas distintas. Yo tengo una lista. Está vacía, pero la tengo.', 'Cuando pique, toca rápido. Y luego, con calma, que no se te escape la barra.', 'El atún rey anda por todos los mares. Yo lo he visto. Él a mí también.'],
      ['Le caigo bien a Guacimara. Me lo ha dicho una cabra.', 'Si ves botellas flotando, ábrelas. Alguien las manda, y no sabemos quién.', 'Un día pesqué una bota. Me quedaba bien. La estoy usando.'],
      ['No me iría de aquí ni con el muelle ardiendo. Que ya ha pasado.', 'Te guardo el sitio bueno del muelle. No se lo guardo a nadie.']],
    ev: ['Yo llegué en una patera de juguete, como quien dice. Una barquita que se soltó con un chiquillo dentro. Jasconia sacó la cabeza y me subió a la playa. No me acuerdo de casi nada. Solo de su ojo, enorme, mirándome.', '¿Sabes las botellas? Las escribía yo de pequeño, para mi familia de tierra. Y resulta que las que tú encuentras no son mías. Son las respuestas. Han tardado treinta años, pero son las respuestas.'],
    req: [
      { need: { pez: 3 }, t: '¿Tienes caña? Pues demuestra algo. Tráeme tres peces, los que sean.', ok: '¡Eso es! Te enseño mi caldo. Es lo único que sé cocinar.', money: 130, recipe: 'caldo' },
      { need: { lapa: 4 }, t: 'Tengo antojo de lapas a la plancha. Mira por la playa, que salen con la marea.', ok: 'Con mojo verde. Uf. Ven a cenar cuando quieras.', money: 200 },
      { need: { vieja: 1, sama: 1 }, t: 'Una apuesta con Yeray: vieja y sama el mismo día. Yo no puedo. Tú a lo mejor sí.', ok: '¡Le gané! Bueno, le ganaste. Mitad y mitad.', money: 420 },
      { need: { atun: 1 }, t: 'El atún rey. Tráemelo y no vuelvo a pedirte nada en la vida. Es mentira, pero tráemelo.', ok: 'Es... más pequeño de lo que recordaba. No, espera. Es que yo era pequeño.', money: 950 },
    ] },
  idaira: { name: 'Idaira', role: 'curandera', love: ['violeta', 'tisana', 'potaje'], like: ['seta', 'te', 'laurel', 'berros', 'coral', 'ambar'],
    path: [[6, 29, 20], [11, 27, 23], [15, 22, 14], [18, 29, 20]],
    hi: 'Pisa con cariño, que estás pisando a alguien.',
    lines: [['Si aras demasiado, a Jasconia le pica. Si le pica mucho, se moja. Y con ella, todos.', 'Cada día le apetece una cosa. Mírala a los ojos y lo sabrás. O mira el bocadillo que le sale.', 'Cuando está contenta, la tierra se calienta y todo crece más.'],
      ['El laurel del bosque es más viejo que el faro. Y tiene mejor conversación que Nauzet.', 'Los árboles son como pelo. Cortar un poco, bien. Raparla, no.', 'Te noto cansancio en los hombros. Come algo. Potaje, a poder ser.'],
      ['Llevo toda la vida cuidando de Jasconia. Es la primera vez que siento que somos dos.', 'Sueña contigo, ¿sabes? Se le mueven las aletas.']],
    ev: ['La primera curandera de la isla apuntó esto: "No la gobernamos. La acompañamos". Llevo años pensando que hablaba del miedo. Ahora creo que hablaba de cariño.', 'Cuando tenga las cinco notas, podrá elegir. Volver a casa o seguir. Y te preguntará a ti, porque eres quien se las ha devuelto. No le digas lo que quiere oír. Dile la verdad.'],
    req: [
      { need: { berros: 5 }, t: 'Media isla con tos. Tráeme cinco de berros y lo arreglo con un potaje.', ok: 'Se cuece a fuego lento, con papa y ñame. Te enseño, por si falto.', money: 110, recipe: 'potaje', items: { s_name: 4 } },
      { need: { laurel: 3 }, t: 'Necesito hojas de laurel del bosque. Tres. Pídele permiso al árbol, aunque sea bajito.', ok: 'Dice que de nada. El árbol, digo.', money: 160, items: { s_luna: 3 } },
      { need: { luna: 1, te: 3 }, t: 'Se acerca la noche buena para la tisana. Una flor de luna y tres de té de niebla.', ok: 'Dos de té, una de luna, agua sin hervir. Ahora ya la sabes hacer tú.', money: 380, recipe: 'tisana' },
      { need: { violeta: 1 }, t: 'Hay una herida vieja en el caparazón, bajo el volcán. Solo la cierra la violeta del Teide.', ok: 'Mira. ¿Notas el suelo? Está más blando. Le has quitado un dolor de cien años.', money: 700, mood: 30 },
    ] },
};
// ---------- Barcos que visitan cada mar ----------
const TRADERS = {
  sol:    { name: 'Capitán Bonanza', role: 'trae cosas del sur', seeds: ['tomate', 'platano', 'sandia'], extra: { coral: 90 }, say: '¡Aquí nunca se pone el sol y nunca cierro! Llévate plátano, que tira de una isla que da gusto.' },
  lluvia: { name: 'Señora Chaparrón', role: 'trae cosas del oeste', seeds: ['name', 'calabaza'], extra: { laurel: 35 }, say: 'Cúbrete, cúbrete. Tengo ñames con las raíces como sogas. Y paraguas no, que vuelan.' },
  fuego:  { name: 'Hermanas Ceniza', role: 'traen cosas del este', seeds: ['pimienta', 'uva'], extra: { obsid: 110 }, say: 'Cuidado con la lona, quema. Una cepa de malvasía plantada en ceniza dura toda la vida.' },
  bruma:  { name: 'El Farolero', role: 'trae cosas del norte', seeds: ['te', 'luna', 'violeta'], extra: { ambar: 140 }, say: 'No te acerques al borde. No es por ti, es por lo que hay debajo. ¿Semillas de luna?' },
};
const BASIC_SEEDS = ['papa', 'millo', 'berros', 'seta'];
const MID_SEEDS = ['pimienta', 'tomate', 'name', 'te'];
const TOP_SEEDS = ['uva', 'platano', 'calabaza', 'luna'];
// ---------- Botellas y sucesos ----------
const BOTTLES = [
  '"Airam, hijo: hoy salimos otra vez a buscarte. Tu madre ha dejado la luz del patio encendida."',
  '"Dicen que hay una isla que aparece los días claros. Le he puesto un plato en la mesa, por si traen hambre."',
  '"Un fraile de Irlanda contaba que desembarcó en una isla, hizo fuego y la isla se quejó. Le pidió perdón. Haz tú lo mismo."',
  '"La octava isla no está perdida. Los perdidos somos nosotros, que siempre la buscamos en el mismo sitio."',
  '"Hoy la vi. Desde el Teide, al atardecer. Tenía humo de cocina. Alguien vive allí. Ojalá sean felices."',
  '"Airam: encontramos tu carta. Pones que hay una tortuga grande como un pueblo. Tu hermana se lo creyó. Yo también."',
  '"Si esto le llega a la tortuga: gracias por cuidarlo. No hace falta que lo devuelvas. Con que lo traigas de visita nos vale."',
  '"Hemos puesto un banco en el acantilado, mirando al oeste. Es grande. Caben los de allí y los de aquí."',
];
const EVENTS = [
  { id: 'atunes', t: 'Un banco de peces rodea la isla: hoy pican mucho antes.' },
  { id: 'delfines', t: 'Unos delfines escoltan a Jasconia. Está encantada.', mood: 8 },
  { id: 'naufragio', t: 'La marea ha dejado los restos de un naufragio en la playa.', items: { madera: 6, piedra: 4 } },
  { id: 'ambar', t: 'Has encontrado un trozo de ámbar en la puerta de casa.', items: { ambar: 1 } },
  { id: 'gaviota', t: 'Una gaviota ha soltado un paquete de semillas.', seeds: 4 },
  { id: 'coral', t: 'Jasconia ha rozado un arrecife: hay coral en la orilla.', items: { coral: 1 } },
];
