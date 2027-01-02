/// <reference types="astro/client" />

declare namespace Cloudflare {
  interface Env {
    DB: D1Database
    ASSETS: Fetcher
    SITE_URL: string
    CLOUDINARY_CLOUD_NAME: string
    CLOUDINARY_API_KEY: string
    CLOUDINARY_API_SECRET: string
    BETTER_AUTH_SECRET: string
  }
}
interface Env extends Cloudflare.Env {}

declare module 'cloudflare:workers' {
  export const env: Cloudflare.Env
}

declare namespace App {
  interface Locals {
    /** Email akun yang sedang login; hanya terisi di /admin dan /api/admin. */
    adminEmail?: string
  }
}
