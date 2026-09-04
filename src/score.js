// Puntaje de encaje para el perfil de Bruno.
//
// La logica no es "que vacante es mejor" sino "cual me da mas chances a MI":
// espanol nativo, ingles basico, GMT-3, full stack que ademas opera el sistema
// comercial. Una vacante buenisima que pide ingles nativo y solo contrata en
// Estados Unidos vale cero.

const tiene = (txt, palabras) => palabras.some((p) => txt.includes(p));
const contar = (txt, palabras) => palabras.filter((p) => txt.includes(p)).length;

// El activo diferencial: empresas que necesitan espanol.
const ESPANOL = [
  'spanish', 'bilingual', 'espanol', 'español', 'hispanic', 'latino', 'latinx',
  'latam', 'latin america', 'south america', 'mexico', 'argentina', 'colombia',
  'habla hispana', 'spanish-speaking', 'spanish speaking',
];

// Zonas donde SI puede trabajar.
const ZONA_OK = [
  'latam', 'latin america', 'south america', 'americas', 'worldwide', 'anywhere',
  'global', 'argentina', 'remote', 'emea/latam', 'north and south america',
  'gmt-3', 'utc-3', 'est', 'cst', 'pst', 'brazil', 'mexico', 'chile', 'colombia',
];

// Zonas que lo dejan afuera.
const ZONA_NO = [
  'us only', 'usa only', 'united states only', 'must be located in the us',
  'us-based only', 'eu only', 'europe only', 'uk only', 'canada only',
  'australia only', 'india only', 'philippines only', 'must reside in',
  'authorized to work in the united states', 'work authorization',
];

const ROL_ALTO = [
  'revenue operations', 'revops', 'sales operations', 'sales ops',
  'marketing automation', 'demand generation', 'growth engineer',
  'growth operations', 'business operations', 'automation specialist',
  'crm manager', 'lifecycle marketing', 'marketing operations',
];

const ROL_MEDIO = [
  'full stack', 'fullstack', 'full-stack', 'software engineer', 'web developer',
  'frontend', 'front-end', 'backend', 'back-end', 'product engineer',
  'solutions engineer', 'implementation', 'integration engineer',
  'technical account', 'sales engineer', 'no-code', 'nocode', 'automation',
];

const ROL_BAJO = [
  'sdr', 'bdr', 'account executive', 'customer success', 'support',
  'community manager', 'social media', 'content writer', 'copywriter',
];

const STACK = [
  'next.js', 'nextjs', 'react', 'node.js', 'nodejs', 'typescript', 'javascript',
  'python', 'postgresql', 'postgres', 'supabase', 'tailwind', 'sqlite',
  'vercel', 'hubspot', 'whatsapp', 'meta ads', 'facebook ads', 'twilio',
  'zapier', 'make.com', 'n8n', 'airtable', 'stripe',
];

const INGLES_DURO = [
  'native english', 'native-level english', 'english native',
  'fluent english required', 'excellent english', 'perfect english',
  'c2 english', 'native speaker',
];

const SENIOR_DURO = [
  '8+ years', '9+ years', '10+ years', '10 years of experience',
  'staff engineer', 'principal engineer', 'director of', 'vp of', 'head of',
];

const DESCARTE = [
  'on-site', 'onsite only', 'hybrid', 'in-office', 'relocation required',
  'security clearance', 'must commute',
];

export function puntuar(v) {
  const txt = `${v.titulo} ${v.empresa} ${v.ubicacion} ${v.tags} ${v.categoria} ${v.descripcion}`.toLowerCase();
  const zona = `${v.ubicacion}`.toLowerCase();
  const titulo = `${v.titulo}`.toLowerCase();

  let p = 0;
  const razones = [];
  const rojas = [];

  // 1. Puede trabajar desde Argentina? Sin esto no hay nada que hablar.
  if (tiene(zona, ZONA_NO) || tiene(txt.slice(0, 1200), ZONA_NO)) {
    rojas.push('restringe la contratacion a otro pais');
    p -= 45;
  } else if (tiene(zona, ZONA_OK)) {
    p += 20;
    razones.push('acepta LATAM o es global');
  }

  // 2. El activo: necesitan espanol
  const nEsp = contar(txt, ESPANOL);
  if (nEsp >= 2) {
    p += 35;
    razones.push('el puesto necesita espanol (tu mayor ventaja)');
  } else if (nEsp === 1) {
    p += 18;
    razones.push('menciona mercado hispano');
  }

  // 3. Encaje de rol
  if (tiene(titulo, ROL_ALTO)) {
    p += 25;
    razones.push('rol exacto: opera el sistema comercial');
  } else if (tiene(txt, ROL_ALTO)) {
    p += 14;
    razones.push('el puesto incluye tareas de RevOps');
  }
  if (tiene(titulo, ROL_MEDIO)) {
    p += 18;
    razones.push('rol tecnico que sabes hacer');
  }
  if (tiene(titulo, ROL_BAJO)) {
    p -= 8;
    rojas.push('perfil mas junior o de pura ejecucion');
  }

  // 4. Stack coincidente
  const nStack = contar(txt, STACK);
  if (nStack) {
    p += Math.min(nStack * 3, 18);
    razones.push(`${nStack} tecnologias que ya usas`);
  }

  // 5. Ingles
  if (tiene(txt, INGLES_DURO)) {
    p -= 22;
    rojas.push('pide ingles nativo o fluido');
  }

  // 6. Seniority fuera de alcance
  if (tiene(txt, SENIOR_DURO)) {
    p -= 12;
    rojas.push('pide seniority alta');
  }

  // 7. Presencial disfrazado de remoto
  if (tiene(txt, DESCARTE)) {
    p -= 30;
    rojas.push('no es remoto de verdad');
  }

  // 8. Salario visible: se agradece y suele indicar seriedad
  if (v.salario) {
    p += 5;
    razones.push('publica el salario');
  }

  return {
    puntaje: Math.round(p),
    razones,
    rojas,
  };
}

export const etiqueta = (p) =>
  p >= 60 ? 'APUNTAR YA' : p >= 40 ? 'buena' : p >= 20 ? 'tibia' : 'descartar';
