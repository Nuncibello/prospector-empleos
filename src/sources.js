// Fuentes publicas de vacantes remotas. Las tres tienen API abierta y documentada.
// RemoteOK pide atribucion si se republica; aca es uso personal, no se publica nada.

const UA = { 'User-Agent': 'Mozilla/5.0 (busqueda personal)' };
const limpiar = (html) =>
  (html || '').replace(/<[^>]+>/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ').trim();

async function json(url, headers = {}) {
  const res = await fetch(url, { headers: { ...UA, ...headers }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

export async function remoteok() {
  const data = await json('https://remoteok.com/api');
  return data
    .filter((j) => j.id && j.position)
    .map((j) => ({
      id: `remoteok:${j.id}`,
      fuente: 'RemoteOK',
      titulo: j.position,
      empresa: j.company,
      ubicacion: j.location || 'Remote',
      categoria: (j.tags || [])[0] || '',
      tags: (j.tags || []).join(', '),
      salario: j.salary_min ? `${j.salary_min}-${j.salary_max} USD/año` : '',
      url: j.url || j.apply_url,
      descripcion: limpiar(j.description).slice(0, 4000),
      publicada: j.date || null,
    }));
}

export async function remotive() {
  const data = await json('https://remotive.com/api/remote-jobs?limit=400');
  return (data.jobs || []).map((j) => ({
    id: `remotive:${j.id}`,
    fuente: 'Remotive',
    titulo: j.title,
    empresa: j.company_name,
    ubicacion: j.candidate_required_location || 'Remote',
    categoria: j.category || '',
    tags: (j.tags || []).join(', '),
    salario: j.salary || '',
    url: j.url,
    descripcion: limpiar(j.description).slice(0, 4000),
    publicada: j.publication_date || null,
  }));
}

export async function himalayas() {
  const out = [];
  let cursor = null;
  for (let i = 0; i < 15; i++) {
    const url = `https://himalayas.app/jobs/api?limit=100${cursor ? `&cursor=${cursor}` : ''}`;
    const data = await json(url);
    const jobs = data.jobs || data.data || [];
    if (!jobs.length) break;
    for (const j of jobs) {
      out.push({
        id: `himalayas:${j.guid || j.applicationLink}`,
        fuente: 'Himalayas',
        titulo: j.title,
        empresa: j.companyName,
        ubicacion: (j.locationRestrictions || []).join(', ') || 'Worldwide',
        categoria: (j.parentCategories || j.categories || [])[0] || '',
        tags: (j.categories || []).join(', '),
        salario:
          j.minSalary
            ? `${j.minSalary}-${j.maxSalary || '?'} ${j.currency || 'USD'}/${j.salaryPeriod || 'año'}`
            : '',
        url: j.applicationLink,
        descripcion: limpiar(j.description).slice(0, 4000),
        publicada: j.pubDate || null,
      });
    }
    cursor = data.nextCursor;
    if (!cursor) break;
  }
  return out;
}


export async function arbeitnow() {
  const data = await json('https://www.arbeitnow.com/api/job-board-api');
  return (data.data || []).map((j) => ({
    id: `arbeitnow:${j.slug}`,
    fuente: 'Arbeitnow',
    titulo: j.title,
    empresa: j.company_name,
    ubicacion: j.remote ? `Remote · ${j.location || ''}` : j.location || '',
    categoria: (j.job_types || [])[0] || '',
    tags: (j.tags || []).join(', '),
    salario: '',
    url: j.url,
    descripcion: limpiar(j.description).slice(0, 4000),
    publicada: j.created_at ? new Date(j.created_at * 1000).toISOString() : null,
  }));
}

// Jobicy tiene filtro por region: latam es justo lo que necesitamos.
export async function jobicy() {
  const out = [];
  for (const q of ['?count=50&geo=latam', '?count=50&geo=anywhere', '?count=50']) {
    try {
      const data = await json(`https://jobicy.com/api/v2/remote-jobs${q}`);
      for (const j of data.jobs || []) {
        out.push({
          id: `jobicy:${j.id}`,
          fuente: 'Jobicy',
          titulo: j.jobTitle,
          empresa: j.companyName,
          ubicacion: j.jobGeo || 'Anywhere',
          categoria: (j.jobIndustry || [])[0] || '',
          tags: [].concat(j.jobIndustry || [], j.jobLevel || []).join(', '),
          salario: j.annualSalaryMin ? `${j.annualSalaryMin}-${j.annualSalaryMax} ${j.salaryCurrency || 'USD'}/ano` : '',
          url: j.url,
          descripcion: limpiar(j.jobDescription || j.jobExcerpt).slice(0, 4000),
          publicada: j.pubDate || null,
        });
      }
    } catch { /* si una consulta falla seguimos con las otras */ }
  }
  // Puede repetir entre consultas
  const vistos = new Set();
  return out.filter((j) => (vistos.has(j.id) ? false : vistos.add(j.id)));
}

export async function weworkremotely() {
  const res = await fetch('https://weworkremotely.com/remote-jobs.rss', {
    headers: UA, signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const xml = await res.text();
  const items = xml.split('<item>').slice(1);
  return items.map((it) => {
    const g = (tag) => {
      const m = it.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
      if (!m) return '';
      return m[1].replace(/^<!\[CDATA\[/, '').replace(/\]\]>$/, '').trim();
    };
    const titulo = g('title');
    const [empresa, puesto] = titulo.includes(':')
      ? [titulo.split(':')[0].trim(), titulo.split(':').slice(1).join(':').trim()]
      : ['', titulo];
    return {
      id: `wwr:${g('link').split('/').pop()}`,
      fuente: 'WeWorkRemotely',
      titulo: puesto || titulo,
      empresa,
      ubicacion: g('region') || 'Remote',
      categoria: g('category') || '',
      tags: '',
      salario: '',
      url: g('link'),
      descripcion: limpiar(g('description')).slice(0, 4000),
      publicada: g('pubDate') || null,
    };
  }).filter((j) => j.titulo && j.url);
}

export async function todas() {
  const fuentes = [
    ['RemoteOK', remoteok],
    ['Remotive', remotive],
    ['Himalayas', himalayas],
    ['Arbeitnow', arbeitnow],
    ['Jobicy', jobicy],
    ['WeWorkRemotely', weworkremotely],
  ];
  const out = [];
  for (const [nombre, fn] of fuentes) {
    try {
      const r = await fn();
      console.log(`  ${nombre.padEnd(12)} ${r.length} vacantes`);
      out.push(...r);
    } catch (err) {
      console.log(`  ${nombre.padEnd(12)} error: ${err.message}`);
    }
  }
  return out;
}
