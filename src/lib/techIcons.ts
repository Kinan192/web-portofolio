// Logo untuk nama tools (Skills, kartu, detail). Dipakai bila nama itu belum punya logo di menu Teknologi.
// Nilainya path Devicon (`python/python-original.svg`) atau id Iconify (`logos:tableau-icon`).
const ICONS: Record<string, string> = {
  python: 'python/python-original.svg',
  numpy: 'numpy/numpy-original.svg',
  pandas: 'pandas/pandas-original.svg',
  'scikit-learn': 'scikitlearn/scikitlearn-original.svg',
  pytorch: 'pytorch/pytorch-original.svg',
  tensorflow: 'tensorflow/tensorflow-original.svg',
  postgres: 'postgresql/postgresql-original.svg',
  postgresql: 'postgresql/postgresql-original.svg',
  mysql: 'mysql/mysql-original.svg',
  mongodb: 'mongodb/mongodb-original.svg',
  gcp: 'googlecloud/googlecloud-original.svg',
  'google cloud': 'googlecloud/googlecloud-original.svg',
  bigquery: 'googlecloud/googlecloud-original.svg',
  azure: 'azure/azure-original.svg',
  docker: 'docker/docker-original.svg',
  tf2: 'tensorflow/tensorflow-original.svg',
  git: 'git/git-original.svg',
  jupyter: 'jupyter/jupyter-original.svg',
  fastapi: 'fastapi/fastapi-original.svg',
  'next.js': 'nextjs/nextjs-original.svg',
  react: 'react/react-original.svg',
  typescript: 'typescript/typescript-original.svg',
  javascript: 'javascript/javascript-original.svg',
  'tailwind css': 'tailwindcss/tailwindcss-original.svg',
  laravel: 'laravel/laravel-original.svg',
  php: 'php/php-original.svg',
  figma: 'figma/figma-original.svg',
  aws: 'amazonwebservices/amazonwebservices-original.svg',
  streamlit: 'streamlit/streamlit-original.svg',
  sklearn: 'scikitlearn/scikitlearn-original.svg',
  keras: 'devicon:keras',
  opencv: 'devicon:opencv',
  'hugging face': 'devicon:huggingface',
  matplotlib: 'devicon:matplotlib',
  r: 'devicon:r',
  'apache airflow': 'devicon:apacheairflow',
  airflow: 'devicon:apacheairflow',
  'apache spark': 'devicon:apachespark',
  spark: 'devicon:apachespark',
  'apache kafka': 'devicon:apachekafka',
  kafka: 'devicon:apachekafka',
  'power bi': 'logos:microsoft-power-bi',
  tableau: 'logos:tableau-icon',
  excel: 'vscode-icons:file-type-excel',
  'microsoft excel': 'vscode-icons:file-type-excel',
  sqlite: 'devicon:sqlite',
  mariadb: 'devicon:mariadb',
  redis: 'devicon:redis',
  supabase: 'devicon:supabase',
  proxmox: 'devicon:proxmox',
  'proxmox ve': 'devicon:proxmox',
  dokploy: 'logos:dokploy',
  traefik: 'devicon:traefikproxy',
  cloudflare: 'devicon:cloudflare',
  'cloudflare tunnel': 'devicon:cloudflare',
  cloudinary: 'logos:cloudinary-icon',
  tailscale: 'devicon:tailscale',
  ubuntu: 'devicon:ubuntu',
  linux: 'devicon:linux',
  nginx: 'devicon:nginx',
  kubernetes: 'devicon:kubernetes',
  n8n: 'devicon:n8n',
  github: 'devicon:github',
  'github actions': 'devicon:githubactions',
  'node.js': 'devicon:nodejs',
  astro: 'devicon:astro',
  'vue.js': 'devicon:vuejs',
  flask: 'devicon:flask',
  django: 'logos:django-icon',
  express: 'devicon:express',
  html: 'devicon:html5',
  css: 'devicon:css3',
  bootstrap: 'devicon:bootstrap',
  java: 'devicon:java',
  kotlin: 'devicon:kotlin',
  flutter: 'devicon:flutter',
  dart: 'devicon:dart',
  go: 'devicon:go',
  'c++': 'devicon:cplusplus',
  'c#': 'devicon:csharp',
  bash: 'devicon:bash',
  postman: 'devicon:postman',
  'vs code': 'devicon:vscode',
  'visual studio code': 'devicon:vscode',
}

export const iconUrl = (icon: string) => icon.includes(':')
  ? `https://api.iconify.design/${icon.replace(':', '/')}.svg`
  : `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${icon}`

export type Tool = { name: string; icon: string | null }

/** Logo bawaan untuk nama yang dikenal. */
export const knownIcon = (name: string): string | undefined => ICONS[name.trim().toLowerCase()]

/** Nama tools → logo: dari `devicon` di CMS, lalu daftar di atas. */
export function toTool(name: string, devicon?: string | null): Tool {
  const path = devicon || knownIcon(name)
  return { name, icon: path ? iconUrl(path) : null }
}

/** "NumPy, SciPy" → daftar tools beserta logonya (bila dikenal). */
export function parseTools(detail: string | null, technologies: { name: string; devicon: string | null }[]) {
  const known = new Map(technologies.map(item => [item.name.toLowerCase(), item.devicon]))
  return (detail ?? '').split(',').map(name => name.trim()).filter(Boolean).map(name => toTool(name, known.get(name.toLowerCase())))
}
