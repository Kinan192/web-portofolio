/// <reference types="astro/client" />

declare namespace App {
  interface Locals {
    /** Email akun yang sedang login; hanya terisi di /admin dan /api/admin. */
    adminEmail?: string
  }
}
