-- Required PostgreSQL extensions (see docs/DATABASE_SCHEMA.md).
-- citext: case-insensitive emails/slugs; btree_gist: booking exclusion constraints;
-- vector: pgvector embeddings (Slice 8). Availability on Neon to verify (OD-13).
CREATE EXTENSION IF NOT EXISTS "citext";
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS "btree_gist";
--> statement-breakpoint
CREATE EXTENSION IF NOT EXISTS "vector";
