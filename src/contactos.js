import { writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { db, ahora } from './db.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

db.exec(`
CREATE TABLE IF NOT EXISTS contactos (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre    TEXT NOT NULL,
  cargo     TEXT,
  empresa   TEXT NOT NULL,
  linkedin  TEXT,
  tipo      TEXT,
  vacante   TEXT,
  puntaje   INTEGER,
  estado    TEXT DEFAULT 'pendiente',
  contactado TEXT,
  nota      TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_contacto_uniq ON contactos(nombre, empresa);
`);

const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function guardar(lista) {
  const ins = db.prepare(`
    INSERT INTO contactos (nombre, cargo, empresa, linkedin, tipo, vacante, puntaje)
    VALUES (?,?,?,?,?,?,?)
    ON CONFLICT(nombre, empresa) DO UPDATE SET
      cargo = excluded.cargo, linkedin = excluded.linkedin,
      vacante = excluded.vacante, puntaje = excluded.puntaje
  `);
  for (const c of lista) {
    ins.run(c.nombre, c.cargo ?? null, c.empresa, c.linkedin ?? null,
      c.tipo ?? 'reclutador', c.vacante ?? null, c.puntaje ?? null);
  }
  return lista.length;
}

// LinkedIn corta la nota de conexion en 200 caracteres, no 300.
// Con ese margen no entra nada de relleno: saludo, que sos, donde estas y el link.
// Todo lo demas va en el mensaje largo, cuando aceptan.
const LIMITE = 200;

export function notaConexion(c) {
  const n = c.nombre.split(' ')[0];
  let t;
  if (c.tipo === 'marketplace') {
    t = `Hola ${n}, soy full stack de Argentina (React, Node, Python). Vi que conectan devs de LATAM con startups de EE.UU. y me interesa entrar al pool. GMT-3, full time. nuncibello.vercel.app`;
  } else if (c.tipo === 'jefe') {
    t = `Hola ${n}, vi la búsqueda en ${c.empresa}. Construyo y opero automatización comercial completa: 344 conversaciones desde ads con atribución propia. GMT-3. nuncibello.vercel.app`;
  } else {
    t = `Hola ${n}, soy full stack de Argentina: React, Node, Python, Postgres. 6 sitios y 4 apps propias en producción. Español nativo, GMT-3, full time. nuncibello.vercel.app`;
  }
  return t;
}

// Nadie manda una nota que el destinatario ve cortada al medio. Si algun texto
// se pasa, el generador lo canta en vez de dejarlo pasar.
export function verificar(c) {
  const t = notaConexion(c);
  return { texto: t, largo: t.length, entra: t.length <= LIMITE };
}

export function mensajeLargo(c) {
  const nombre = c.nombre.split(' ')[0];
  if (c.tipo === 'jefe') {
    return `Hola ${nombre}, gracias por conectar.

Te escribo por la búsqueda de ${c.vacante}.

Vengo de construir y operar el sistema comercial completo de un fabricante de iluminación LED en Argentina: CRM, motor de prospección automática, secuencias de correo y WhatsApp, un agente de WhatsApp con IA y campañas pagas con atribución de punta a punta.

Lo que produjo, medido sobre la base de producción:
· 3.625 empresas prospectadas de forma automática
· 1.558 contactadas con secuencias multicanal, 3.906 pasos ejecutados
· 344 conversaciones generadas desde publicidad a $1.888 cada una, 2,73% de CTR
· 4.407 eventos de embudo con atribución por canal

La diferencia con un perfil de marketing tradicional es que no diseño el proceso para que otro lo programe: lo escribo, lo despliego y lo opero. Español nativo, zona horaria GMT-3.

El sistema completo está acá: https://nuncibello.vercel.app

Quedo atento.
Bruno`;
  }
  return `Hola ${nombre}, gracias por conectar.

Me interesa la búsqueda de ${c.vacante}.

Soy desarrollador full stack: TypeScript, Next.js, React, Node, Python y PostgreSQL. Tengo en producción 6 sitios de clientes, un punto de venta multiempresa con aislamiento de datos, un sistema de turnos y una app de transporte urbano con datos en vivo sobre la API municipal.

Además vengo de construir y operar el sistema comercial completo de un fabricante de iluminación LED: 30 módulos de administración, 180 puntos de conexión y 21 automatizaciones diarias, con CRM, prospección automática y campañas con atribución.

Español nativo, inglés técnico de lectura y escritura, GMT-3, disponible full time.

Portfolio con el detalle de cada sistema: https://nuncibello.vercel.app
CV: https://nuncibello.vercel.app

Quedo atento.
Bruno Nuncibello`;
}

export function paginaContactos() {
  const rows = db
    .prepare(`SELECT * FROM contactos WHERE estado = 'pendiente' ORDER BY puntaje DESC, empresa`)
    .all();
  if (!rows.length) {
    console.log('No hay contactos cargados.');
    return null;
  }

  const porEmpresa = {};
  for (const r of rows) (porEmpresa[r.empresa] ||= []).push(r);

  let i = 0;
  const bloques = Object.entries(porEmpresa)
    .map(([empresa, cs]) => {
      const tarjetas = cs
        .map((c) => {
          const idc = i++;
          return `
    <div class="c">
      <div class="ch">
        <div>
          <strong>${esc(c.nombre)}</strong>
          <span class="tipo ${c.tipo}">${c.tipo === 'jefe' ? 'decide' : 'recluta'}</span>
          <p class="cargo">${esc(c.cargo || '')}</p>
        </div>
        ${c.linkedin ? `<a class="btn-li" href="${esc(c.linkedin)}" target="_blank" rel="noopener">Abrir perfil →</a>` : ''}
      </div>
      <details open>
        <summary>Nota de conexión (entra en los 300 caracteres de LinkedIn)</summary>
        <pre id="n${idc}">${esc(notaConexion(c))}</pre>
        <span class="cuenta">${notaConexion(c).length} caracteres</span>
        <button onclick="cop('n${idc}',this)">Copiar</button>
      </details>
      <details>
        <summary>Mensaje largo (para cuando acepten)</summary>
        <pre id="m${idc}">${esc(mensajeLargo(c))}</pre>
        <button onclick="cop('m${idc}',this)">Copiar</button>
      </details>
    </div>`;
        })
        .join('');
      return `<section class="emp">
    <h2>${esc(empresa)} <span class="p">${cs[0].puntaje ?? ''}</span></h2>
    <p class="vac">${esc(cs[0].vacante || '')}</p>
    ${tarjetas}
  </section>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Contactos para LinkedIn</title>
<style>
  :root { --bg:#faf9f7; --tinta:#1a1a1a; --gris:#6b6b6b; --linea:#e3e0da; --acento:#5F7195; --ok:#2d6a4f; }
  * { box-sizing:border-box }
  body { margin:0; background:var(--bg); color:var(--tinta); font:16px/1.6 -apple-system,Segoe UI,system-ui,sans-serif; padding:2rem 1rem }
  .wrap { max-width:820px; margin:0 auto }
  h1 { font-size:1.6rem; margin:0 0 .3rem }
  .sub { color:var(--gris); margin:0 0 1.5rem }
  .nota { background:#fff; border-left:3px solid var(--acento); padding:1rem 1.2rem; margin-bottom:2rem; font-size:.92rem }
  .emp { margin-bottom:2.2rem }
  .emp h2 { font-size:1.15rem; margin:0 0 .1rem; display:flex; align-items:center; gap:.6rem }
  .p { background:#d8f3dc; color:var(--ok); font-size:.8rem; padding:.1rem .5rem; border-radius:5px }
  .vac { color:var(--gris); font-size:.88rem; margin:0 0 .9rem }
  .c { background:#fff; border:1px solid var(--linea); border-radius:10px; padding:1rem 1.1rem; margin-bottom:.8rem }
  .ch { display:flex; justify-content:space-between; align-items:flex-start; gap:1rem; margin-bottom:.6rem }
  .cargo { color:var(--gris); font-size:.85rem; margin:.15rem 0 0 }
  .tipo { font-size:.7rem; text-transform:uppercase; letter-spacing:.04em; padding:.1rem .45rem; border-radius:4px; margin-left:.5rem; background:#eee; color:var(--gris) }
  .tipo.jefe { background:#e7ecf3; color:var(--acento) }
  .btn-li { background:var(--acento); color:#fff; text-decoration:none; padding:.4rem .8rem; border-radius:7px; font-size:.82rem; white-space:nowrap }
  details { border-top:1px solid var(--linea); padding-top:.5rem; margin-top:.5rem }
  summary { cursor:pointer; font-size:.86rem; color:var(--gris) }
  pre { white-space:pre-wrap; background:var(--bg); padding:.85rem; border-radius:8px; font:13px/1.55 ui-monospace,Menlo,Consolas,monospace; border:1px solid var(--linea); margin:.6rem 0 .4rem }
  .cuenta { font-size:.78rem; color:var(--gris); margin-right:.7rem }
  button { background:var(--tinta); color:var(--bg); border:0; padding:.45rem .9rem; border-radius:7px; cursor:pointer; font-size:.82rem }
  button:hover { background:var(--acento); color:#fff }
  @media (prefers-color-scheme:dark) {
    :root { --bg:#16151a; --tinta:#ececec; --gris:#9a978f; --linea:#2e2c33 }
    .c,.nota { background:#1d1c22 }
    .tipo { background:#2a2830 }
  }
</style></head><body><div class="wrap">
<h1>A quién escribirle</h1>
<p class="sub">${rows.length} personas en ${Object.keys(porEmpresa).length} empresas, de las vacantes con mejor encaje.</p>
<div class="nota">
  <strong>Cómo se usa:</strong> abrí el perfil, tocá Conectar, elegí "Añadir nota" y pegá la nota corta.
  LinkedIn corta a los 300 caracteres, por eso están medidas. El mensaje largo va recién cuando aceptan.
  <br><br>
  <strong>Un aviso honesto:</strong> estos nombres salieron de búsqueda pública y algunos pueden haber
  cambiado de puesto. Mirá el perfil antes de mandar: si ya no está en la empresa, saltealo.
  A los que dicen "recluta" les escribís por la vacante; a los que dicen "decide" les hablás del problema.
</div>
${bloques}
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
  const ruta = join(root, 'tandas', `contactos-${new Date().toISOString().slice(0, 10)}.html`);
  writeFileSync(ruta, html, 'utf8');
  console.log(`${rows.length} contactos en ${Object.keys(porEmpresa).length} empresas`);
  console.log(`Abrila: ${ruta}`);
  return ruta;
}
