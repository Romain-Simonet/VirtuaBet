import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Charge server/.env quel que soit le dossier de lancement (racine ou server/).
// Doit être importé EN PREMIER, avant tout module qui lit process.env.
const here = dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: join(here, '.env') });
