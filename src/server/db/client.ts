import { createClient } from '@libsql/client'
import { drizzle } from 'drizzle-orm/libsql'
import { databaseUrl } from '../../../scripts/lib/database.mjs'
import * as schema from './schema'

const connect = () => drizzle(createClient({ url: databaseUrl() }), { schema })
let instance: ReturnType<typeof connect> | undefined

/** Database SQLite satu file (`DATABASE_PATH`), dibuka sekali untuk seluruh aplikasi. */
export const getDb = () => instance ??= connect()
export type Db = ReturnType<typeof getDb>
