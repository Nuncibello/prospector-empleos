import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, ahora } from './db.js';
import { etiqueta } from './score.js';
import { mensajeEmail, mensajeLinkedIn, remate } from './message.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Genera la tanda del dia como pagina para abrir en el navegador: cada vacante
// con su mensaje y un boton para copiarlo. De ahi al correo o a LinkedIn.
export function tanda({ cantidad = 10, min = 45, porEmpresa = 2 } = {}) {
  const candidatas = db
    .prepare(
      `SELECT * FROM vacantes WHERE estado = 'nueva' AND puntaje >= ?
       ORDER BY puntaje DESC LIMIT 200`,
    )
    .all(min);

  // Tope por empresa: mandarle siete mensajes al mismo empleador en un dia no
  // duplica las chances, las quema. Mejor diez empresas distintas.
  const cuenta = new Map();
  const rows = [];
  for (const r of candidatas) {
    const k = (r.empresa || r.fuente).toLowerCase();
    const n = cuenta.get(k) || 0;
    if (n >= porEmpresa) continue;
    cuenta.set(k, n + 1);
    rows.push(r);
    if (rows.length >= cantidad) break;
  }

  if (!rows.length) {
    console.log(`No hay vacantes nuevas con puntaje >= ${min}. Corré primero: npm run buscar`);
    return null;
  }

  const hoy = new Date().toLocaleDateString('es-AR', { day: 'numeric', month: 'long' });

  const tarjetas = rows
    .map((r, i) => {
      const razones = JSON.parse(r.razones || '[]');
      const rojas = JSON.parse(r.bandera_roja || '[]');
      const email = mensajeEmail(r);
      const li = mensajeLinkedIn(r);
      return `
<article class="v">
  <header>
    <span class="n">${i + 1}</span>
    <div>
      <h2>${esc(r.titulo)}</h2>
      <p class="meta">${esc(r.empresa || 'sin empresa')} · ${esc(r.ubicacion)} · ${esc(r.fuente)}${r.salario ? ` · <strong>${esc(r.salario)}</strong>` : ''}</p>
    </div>
    <span class="p ${etiqueta(r.puntaje).replace(/ /g, '-')}">${r.puntaje}</span>
  </header>
  <ul class="razones">
    ${razones.map((x) => `<li class="ok">${esc(x)}</li>`).join('')}
    ${rojas.map((x) => `<li class="no">${esc(x)}</li>`).join('')}
  </ul>
  <p><a href="${esc(r.url)}" target="_blank" rel="noopener">Ver la vacante y postularse →</a></p>
  <details>
    <summary>Correo (clic para desplegar)</summary>
    <pre id="e${i}">${esc(email)}</pre>
    <button onclick="cop('e${i}',this)">Copiar el correo</button>
  </details>
  <details>
    <summary>Mensaje corto de LinkedIn</summary>
    <pre id="l${i}">${esc(li)}</pre>
    <button onclick="cop('l${i}',this)">Copiar el mensaje</button>
  </details>
  <p class="id">${esc(r.id)}</p>
</article>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Tanda del ${hoy}</title>
<style>
  :root { --bg:#faf9f7; --tinta:#1a1a1a; --gris:#6b6b6b; --linea:#e3e0da; --ok:#2d6a4f; --no:#9b2226; --acento:#5F7195; }
  * { box-sizing:border-box }
  body { margin:0; background:var(--bg); color:var(--tinta); font:16px/1.6 -apple-system,Segoe UI,system-ui,sans-serif; padding:2rem 1rem; }
  .wrap { max-width:820px; margin:0 auto }
  h1 { font-size:1.6rem; margin:0 0 .3rem }
  .sub { color:var(--gris); margin:0 0 2rem }
  .v { background:#fff; border:1px solid var(--linea); border-radius:10px; padding:1.2rem; margin-bottom:1.2rem }
  .v header { display:flex; gap:.9rem; align-items:flex-start }
  .n { background:var(--tinta); color:var(--bg); width:26px; height:26px; border-radius:50%; display:grid; place-items:center; font-size:.8rem; flex:0 0 auto }
  .v h2 { font-size:1.05rem; margin:0 0 .2rem }
  .meta { color:var(--gris); font-size:.87rem; margin:0 }
  .p { margin-left:auto; font-weight:700; padding:.15rem .55rem; border-radius:6px; background:#eee; font-size:.9rem }
  .p.APUNTAR-YA { background:#d8f3dc; color:var(--ok) }
  .p.buena { background:#e7ecf3; color:var(--acento) }
  .razones { list-style:none; padding:0; margin:.8rem 0; font-size:.88rem }
  .razones li { padding-left:1.2rem; position:relative }
  .ok:before { content:"+"; position:absolute; left:0; color:var(--ok); font-weight:700 }
  .no:before { content:"−"; position:absolute; left:0; color:var(--no); font-weight:700 }
  a { color:var(--acento) }
  details { margin:.5rem 0; border-top:1px solid var(--linea); padding-top:.5rem }
  summary { cursor:pointer; font-size:.9rem; color:var(--gris) }
  pre { white-space:pre-wrap; background:var(--bg); padding:.9rem; border-radius:8px; font:13px/1.55 ui-monospace,Menlo,Consolas,monospace; border:1px solid var(--linea) }
  button { background:var(--tinta); color:#fff; border:0; padding:.5rem 1rem; border-radius:7px; cursor:pointer; font-size:.85rem }
  button:hover { background:var(--acento) }
  .id { font:11px ui-monospace,monospace; color:#b0aca4; margin:.5rem 0 0 }
  .nota { background:#fff; border-left:3px solid var(--acento); padding:1rem 1.2rem; margin-bottom:2rem; font-size:.92rem }
  @media (prefers-color-scheme:dark) {
    :root { --bg:#16151a; --tinta:#ececec; --gris:#9a978f; --linea:#2e2c33 }
    .v,.nota { background:#1d1c22 }
    .p { background:#2a2830 }
  }
</style></head><body><div class="wrap">
<h1>Tanda del ${hoy}</h1>
<p class="sub">${rows.length} vacantes, ordenadas por encaje con tu perfil.</p>
<div class="nota">
  <strong>El dato que ordena la prioridad:</strong> postularse en frío por el formulario convierte
  entre 0,1% y 2%. Escribirle directo a quien decide, entre 4 y 10 veces más. Por cada vacante de
  acá, buscá en LinkedIn a quien lidera el área y mandale el mensaje corto. El formulario es el
  plan B, no el plan.
</div>
${tarjetas}
<div class="nota">
  <strong>Para cuando respondan:</strong><br>${esc(remate())}
</div>
</div>
<script>
function cop(id, btn) {
  navigator.clipboard.writeText(document.getElementById(id).innerText).then(() => {
    const t = btn.textContent; btn.textContent = 'Copiado'; setTimeout(() => btn.textContent = t, 1400);
  });
}
</script>
</body></html>`;

  mkdirSync(join(root, 'tandas'), { recursive: true });
  const nombre = `tanda-${new Date().toISOString().slice(0, 10)}.html`;
  const ruta = join(root, 'tandas', nombre);
  writeFileSync(ruta, html, 'utf8');

  console.log(`Tanda lista: ${rows.length} vacantes`);
  for (const r of rows) {
    console.log(`  [${String(r.puntaje).padStart(3)}] ${r.titulo.slice(0, 52).padEnd(52)} ${r.empresa || ''}`);
  }
  console.log(`\nAbrila: ${ruta}`);
  return ruta;
}
