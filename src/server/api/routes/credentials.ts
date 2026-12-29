import { credentialSchema } from '@/lib/validation'
import { credentials } from '../../db/schema'
import { assertCategoryExists } from '../helpers'
import { resourceRoutes } from './resource'

// CRUD sertifikat memakai pola resource yang sama, ditambah cek kategori (opsional).
export default resourceRoutes({
  table: credentials,
  schema: credentialSchema,
  label: 'Kredensial',
  scope: 'credentials',
  itemPath: row => `/certifications/${row.slug}`,
  timestamps: true,
  check: async data => {
    if (data.categoryId != null) await assertCategoryExists(Number(data.categoryId))
  },
})
