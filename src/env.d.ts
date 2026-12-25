/// <reference types="astro/client" />

declare namespace Cloudflare {
  interface Env {
    DB: D1Database
    ASSETS: Fetcher
    SITE_URL: string
    CLOUDINARY_CLOUD_NAME: string
    CLOUDINARY_API_KEY: string
    CLOUDINARY_API_SECRET: string
    ADMIN_PASSWORD_HASH: string
    SESSION_SECRET: string
  }
}
interface Env extends Cloudflare.Env {}

declare module 'cloudflare:workers' {
  export const env: Cloudflare.Env
}
