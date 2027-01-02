// Pengaturan dari variabel lingkungan: `.env` di komputer sendiri, menu Environment di Dokploy.
const read = (name: string) => process.env[name]?.trim() ?? ''

export const env = {
  /** Alamat situs yang sebenarnya, misalnya https://rizki.example.com */
  get SITE_URL() { return read('SITE_URL').replace(/\/+$/, '') },
  get BETTER_AUTH_SECRET() { return read('BETTER_AUTH_SECRET') },
  get CLOUDINARY_CLOUD_NAME() { return read('CLOUDINARY_CLOUD_NAME') },
  get CLOUDINARY_API_KEY() { return read('CLOUDINARY_API_KEY') },
  get CLOUDINARY_API_SECRET() { return read('CLOUDINARY_API_SECRET') },
  /** Header berisi IP pengunjung, untuk membatasi percobaan login. Di balik Cloudflare Tunnel: cf-connecting-ip. */
  get CLIENT_IP_HEADER() { return read('CLIENT_IP_HEADER') || 'x-forwarded-for' },
}
