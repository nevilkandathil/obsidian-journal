import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import * as schema from './schema'

const connectionString = process.env.DATABASE_URL!

// Prevent multiple connections during hot reload in development
const globalForDb = globalThis as unknown as { _pgClient: postgres.Sql | undefined }

const client = globalForDb._pgClient ?? postgres(connectionString)
if (process.env.NODE_ENV !== 'production') globalForDb._pgClient = client

export const db = drizzle(client, { schema })
