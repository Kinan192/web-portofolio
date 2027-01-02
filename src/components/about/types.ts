export type TimelineItem = { label: string; period: string | null; title: string; place: string; description: string | null; details: string | null; tags: string[] }
export type Skill = { name: string; detail: string | null }
export type Technology = { name: string; devicon: string | null }
export type CertificateItem = { slug: string; title: string; issuer: string; issuedYear: number; credentialUrl: string | null }
