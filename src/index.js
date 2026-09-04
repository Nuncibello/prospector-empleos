import { db, ahora } from './db.js';
import { todas } from './sources.js';
import { puntuar, etiqueta } from './score.js';
import { mensajeEmail, mensajeLinkedIn, remate } from './message.js';
import { tanda } from './tanda.js';
import { paginaContactos } from './contactos.js';

const [cmd, ...rest] = process.argv.slice(2);
const flag = (n, d) => {
  const i = rest.indexOf(`--${n}`);
  return i >= 0 ? (rest[i + 1] ?? true) : d;
};

const ayuda = `
prospector de empleos - apunta el motor a empleadores, no a clientes

  npm run buscar               baja vacantes de las 3 fuentes y las puntua
  npm run top                  las mejores para tu perfil
  npm run tanda                genera la tanda del dia lista para mandar (HTML)
  npm run contactos            a quien escribirle en LinkedIn, con la nota lista
  npm run mensaje -- --id X    el mensaje listo para esa vacante
  npm run estado               como viene la busqueda
  npm run marcar -- --id X --estado contactada

  node src/index.js top --min 50 --limit 20
  node src/index.js top --solo-espanol
`;

async function buscar() {
  console.log('Bajando vacantes...');
  const vs = await todas();
  console.log(`\n${vs.length} vacantes en bruto. Puntuando...\n`);

  const ins = db.prepare(`
    INSERT INTO vacantes (id, fuente, titulo, empresa, ubicacion, categoria, tags,
      salario, url, descripcion, publicada, vista_el, puntaje, razones, bandera_roja)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(id) DO UPDATE SET puntaje = excluded.puntaje, razones = excluded.razones,
      bandera_roja = excluded.bandera_roja
  `);

  let nuevas = 0;
  const dist = { 'APUNTAR YA': 0, buena: 0, tibia: 0, descartar: 0 };
  for (const v of vs) {
    const { puntaje, razones, rojas } = puntuar(v);
    dist[etiqueta(puntaje)]++;
    const existe = db.prepare('SELECT 1 FROM vacantes WHERE id = ?').get(v.id);
    if (!existe) nuevas++;
    ins.run(
      v.id, v.fuente, v.titulo, v.empresa ?? null, v.ubicacion ?? null,
      v.categoria ?? null, v.tags ?? null, v.salario ?? null, v.url ?? null,
      v.descripcion ?? null, v.publicada ?? null, ahora(),
      puntaje, JSON.stringify(razones), JSON.stringify(rojas),
    );
  }

  console.log(`${nuevas} vacantes nuevas de ${vs.length} procesadas\n`);
  for (const [k, n] of Object.entries(dist)) console.log(`  ${k.padEnd(12)} ${n}`);
  console.log(`\nMira las mejores con:  npm run top`);
}

function top() {
  const min = Number(flag('min', 40));
  const limit = Number(flag('limit', 15));
  const soloEspanol = !!flag('solo-espanol', false);

  let sql = `SELECT * FROM vacantes WHERE puntaje >= ? AND estado = 'nueva'`;
  if (soloEspanol) sql += ` AND razones LIKE '%espanol%'`;
  sql += ` ORDER BY puntaje DESC LIMIT ?`;

  const rows = db.prepare(sql).all(min, limit);
  if (!rows.length) {
    console.log(`Nada con puntaje >= ${min}. Proba bajando el minimo o corriendo npm run buscar.`);
    return;
  }

  console.log(`${rows.length} vacantes para vos (puntaje >= ${min}):\n`);
  for (const r of rows) {
    const razones = JSON.parse(r.razones || '[]');
    const rojas = JSON.parse(r.bandera_roja || '[]');
    console.log(`[${String(r.puntaje).padStart(3)}] ${etiqueta(r.puntaje).toUpperCase()}  ${r.titulo}`);
    console.log(`      ${r.empresa || 'sin empresa'} · ${r.ubicacion} · ${r.fuente}${r.salario ? ` · ${r.salario}` : ''}`);
    for (const x of razones) console.log(`      + ${x}`);
    for (const x of rojas) console.log(`      - ${x}`);
    console.log(`      ${r.url}`);
    console.log(`      id: ${r.id}`);
    console.log('');
  }
}

function mensaje() {
  const id = String(flag('id', ''));
  const row = id
    ? db.prepare('SELECT * FROM vacantes WHERE id = ?').get(id)
    : db.prepare(`SELECT * FROM vacantes WHERE estado='nueva' ORDER BY puntaje DESC LIMIT 1`).get();
  if (!row) return console.log('No encontre esa vacante.');

  console.log(`=== ${row.titulo} · ${row.empresa} ===`);
  console.log(`${row.url}\n`);
  console.log('--- CORREO ---\n');
  console.log(mensajeEmail(row));
  console.log('\n--- LINKEDIN (mensaje corto) ---\n');
  console.log(mensajeLinkedIn(row));
  console.log('\n--- REMATE opcional, para cuando responden ---\n');
  console.log(remate());
}

function estado() {
  const total = db.prepare('SELECT COUNT(*) c FROM vacantes').get().c;
  const porEstado = db.prepare('SELECT estado, COUNT(*) c FROM vacantes GROUP BY estado').all();
  const buenas = db.prepare('SELECT COUNT(*) c FROM vacantes WHERE puntaje >= 40').get().c;
  const espanol = db.prepare(`SELECT COUNT(*) c FROM vacantes WHERE razones LIKE '%espanol%'`).get().c;

  console.log(`=== BUSQUEDA DE TRABAJO ===`);
  console.log(`${total} vacantes en base · ${buenas} con encaje bueno · ${espanol} que necesitan espanol\n`);
  for (const e of porEstado) console.log(`  ${e.estado.padEnd(14)} ${e.c}`);

  const contactadas = db.prepare(`SELECT COUNT(*) c FROM vacantes WHERE contactada IS NOT NULL`).get().c;
  console.log(`\nContactadas: ${contactadas}`);
  if (contactadas < 10) {
    console.log(`El dato duro: aplicar en frio convierte 0,1% a 2%. Contacto directo al que decide,`);
    console.log(`entre 4 y 10 veces mas. Apunta a 10 por dia y el numero se hace solo.`);
  }
}

function marcar() {
  const id = String(flag('id', ''));
  const nuevo = String(flag('estado', 'contactada'));
  const nota = flag('nota', null);
  if (!id) return console.log('Falta --id');
  db.prepare(`UPDATE vacantes SET estado = ?, contactada = ?, nota = COALESCE(?, nota) WHERE id = ?`)
    .run(nuevo, nuevo === 'contactada' ? ahora() : null, nota, id);
  console.log(`${id} -> ${nuevo}`);
}

switch (cmd) {
  case 'buscar': await buscar(); break;
  case 'top': top(); break;
  case 'contactos': paginaContactos(); break;
  case 'tanda': tanda({ cantidad: Number(flag('cantidad', 10)), min: Number(flag('min', 45)) }); break;
  case 'mensaje': mensaje(); break;
  case 'estado': estado(); break;
  case 'marcar': marcar(); break;
  default: console.log(ayuda);
}
