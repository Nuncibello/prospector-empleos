import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
mkdirSync(join(root, 'data'), { recursive: true });

export const db = new DatabaseSync(join(root, 'data', 'empleos.db'));

db.exec(`
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS vacantes (
  id           TEXT PRIMARY KEY,
  fuente       TEXT NOT NULL,
  titulo       TEXT NOT NULL,
  empresa      TEXT,
  ubicacion    TEXT,
  categoria    TEXT,
  tags         TEXT,
  salario      TEXT,
  url          TEXT,
  descripcion  TEXT,
  publicada    TEXT,
  vista_el     TEXT,
  puntaje      INTEGER,
  razones      TEXT,
  bandera_roja TEXT,
  estado       TEXT DEFAULT 'nueva',
  nota         TEXT,
  contactada   TEXT
);
CREATE INDEX IF NOT EXISTS idx_puntaje ON vacantes(puntaje DESC, estado);
CREATE INDEX IF NOT EXISTS idx_estado ON vacantes(estado);
`);

export const ahora = () => new Date().toISOString();
