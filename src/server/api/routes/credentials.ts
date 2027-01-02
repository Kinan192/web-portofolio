import { credentialSchema } from '@/lib/validation'
import { credentials } from '../../db/schema'
import { getAdminCredentials } from '../../queries/admin'
import { assertCategoryExists } from '../helpers'
import { resourceRoutes } from './resource'

// Sertifikat: kategori opsional, tetapi harus ada di tabel `categories`.
export default resourceRoutes({
  table: credentials,
  schema: credentialSchema,
  label: 'Sertifikat',
  scope: 'credentials',
  list: getAdminCredentials,
  slugFrom: 'title',
  paths: row => [`/certifications/${row.slug}`],
  timestamps: true,
  media: row => [row.imageMediaId as number | null],
  beforeSave: async data => {
    if (data.categoryId != null) await assertCategoryExists(Number(data.categoryId))
  },
})
