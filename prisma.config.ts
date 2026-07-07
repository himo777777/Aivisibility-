import 'dotenv/config';
import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    // Applied manually via scripts/apply-schema.ts in offline environments.
    seed: 'npx tsx prisma/seed.ts',
  },
});
