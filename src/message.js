// Arma el mensaje para cada vacante. No es una plantilla con el nombre cambiado:
// engancha con lo que la vacante pide y elige las métricas que aplican.
//
// Las cifras son las verificadas del CRM y Meta Ads, abril a agosto de 2026.
// El texto va con tildes y ortografía cuidada: es lo primero que ve un empleador.

const PORTFOLIO = 'https://nuncibello.vercel.app';

// Cada métrica en dos formas: viñeta descriptiva y frase en primera persona.
const METRICAS = {
  prospeccion: {
    bullet: '3.625 empresas prospectadas de forma automática, con puntaje de encaje y enriquecimiento del decisor',
    frase: 'prospecté 3.625 empresas de forma automática',
  },
  outreach: {
    bullet: '1.558 empresas contactadas en secuencias multicanal de correo y WhatsApp, con 3.906 pasos ejecutados',
    frase: 'contacté 1.558 empresas con secuencias multicanal',
  },
  ads: {
    bullet: '344 conversaciones generadas desde publicidad a $1.888 cada una, con 2,73% de CTR sobre $743.594 administrados',
    frase: 'generé 344 conversaciones desde publicidad a $1.888 cada una',
  },
  atribucion: {
    bullet: '4.407 eventos de embudo registrados por canal, con atribución de punta a punta',
    frase: 'monté la atribución completa del embudo, con 4.407 eventos registrados',
  },
  producto: {
    bullet: '6 sitios de clientes en producción, un punto de venta multiempresa, un sistema de turnos y una app de transporte con datos en vivo',
    frase: 'puse en producción 6 sitios de clientes, un punto de venta multiempresa y una app de transporte con datos en vivo',
  },
};

function elegirMetricas(v) {
  const t = `${v.titulo} ${v.tags} ${v.descripcion}`.toLowerCase();
  const out = [];
  if (/prospect|lead gen|outbound|pipeline|sdr|list build/.test(t)) out.push(METRICAS.prospeccion);
  if (/crm|sequence|outreach|email|whatsapp|lifecycle|nurtur/.test(t)) out.push(METRICAS.outreach);
  if (/ads|paid|meta|facebook|campaign|acquisition|performance/.test(t)) out.push(METRICAS.ads);
  if (/attribution|analytics|report|dashboard|data|funnel/.test(t)) out.push(METRICAS.atribucion);
  if (/develop|engineer|full stack|react|next|node|python|frontend|backend/.test(t))
    out.push(METRICAS.producto);
  if (!out.length) out.push(METRICAS.prospeccion, METRICAS.ads);
  return out.slice(0, 3);
}

function gancho(v) {
  const t = `${v.titulo} ${v.descripcion}`.toLowerCase();
  if (/spanish|bilingual|hispanic|latino|latam/.test(t)) {
    return 'Vi que el puesto trabaja con el mercado hispanohablante. Soy argentino, español nativo, y vengo operando canales comerciales en español de punta a punta.';
  }
  if (/revenue operations|revops|sales operations|marketing operations|lifecycle/.test(t)) {
    return 'Vi la búsqueda y va justo con lo que vengo haciendo: construir y operar la máquina comercial completa, no solo una parte.';
  }
  if (/automation|integration|no-code|zapier|make/.test(t)) {
    return `Vi la búsqueda de ${v.titulo}. Vengo automatizando procesos comerciales completos, del scraping al reporte, en producción.`;
  }
  return `Vi la búsqueda de ${v.titulo} y encaja con lo que vengo construyendo.`;
}

export function mensajeEmail(v) {
  const ms = elegirMetricas(v);
  return `Asunto: ${v.titulo} · sistema comercial completo, con números de producción

Hola,

${gancho(v)}

En los últimos cuatro meses construí y operé el sistema comercial completo de un fabricante nacional de iluminación LED en Argentina: tienda mayorista y minorista, CRM, motor de prospección automática, secuencias de correo y WhatsApp, un agente de WhatsApp con IA y campañas pagas con atribución.

Lo que produjo, medido sobre la base de producción:

${ms.map((m) => `· ${m.bullet}`).join('\n')}

Armé una página con el detalle de cada etapa del sistema: ${PORTFOLIO}

Lo que aporto a ${v.empresa || 'ustedes'} es que no necesito un equipo técnico detrás. Diseño, programo, despliego y opero. Si hoy el proceso comercial depende de que alguien se acuerde de hacer el seguimiento, eso se automatiza en semanas.

Quedo atento.

Bruno Nuncibello
nuncibello1990@gmail.com · +54 9 223 668-0026
linkedin.com/in/nuncibellobruno · ${PORTFOLIO}`;
}

export function mensajeLinkedIn(v) {
  const ms = elegirMetricas(v);
  return `Hola, vi que en ${v.empresa || 'la empresa'} están buscando ${v.titulo}. Construyo y opero máquinas de ventas B2B: prospección automática, secuencias multicanal, WhatsApp con IA y atribución. En mi último proyecto ${ms[0].frase}. Acá está el sistema completo: ${PORTFOLIO}. Siguen tomando postulaciones?`;
}

// El remate que casi nadie puede usar: contarles cómo llegaste.
export function remate() {
  return 'Si les interesa: a esta búsqueda llegué con un prospector que escribí yo, que baja vacantes de seis fuentes, las puntúa contra mi perfil y arma el mensaje. El método con el que los contacté es el mismo producto que estoy ofreciendo.';
}
