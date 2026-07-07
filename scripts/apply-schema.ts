/**
 * Applies prisma/init.sql to the SQLite database.
 *
 * This is the offline-friendly equivalent of `prisma db push` – the Prisma
 * schema engine requires a binary download from binaries.prisma.sh, which is
 * not always available. In environments with normal network access you can
 * use `npx prisma db push` instead; both produce the same schema.
 */
import 'dotenv/config';
import Database from 'better-sqlite3';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const url = process.env.DATABASE_URL ?? 'file:./prisma/dev.db';
const file = resolve(process.cwd(), url.replace(/^file:/, ''));
mkdirSync(dirname(file), { recursive: true });

const db = new Database(file);
db.pragma('journal_mode = WAL');
db.exec(readFileSync(resolve(process.cwd(), 'prisma/init.sql'), 'utf8'));
db.close();

console.log(`Schema applied to ${file}`);
