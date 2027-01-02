// Logo devicon untuk nama tools (Skills, kartu, detail). Dipakai bila nama itu belum punya logo di menu Teknologi.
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
}

export const deviconUrl = (path: string) => `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${path}`

export type Tool = { name: string; icon: string | null }

/** Path logo bawaan untuk nama yang dikenal. */
export const knownIcon = (name: string): string | undefined => ICONS[name.trim().toLowerCase()]

/** Nama tools → logo: dari `devicon` di CMS, lalu daftar di atas. */
export function toTool(name: string, devicon?: string | null): Tool {
  const path = devicon ?? knownIcon(name)
  return { name, icon: path ? deviconUrl(path) : null }
}

/** "NumPy, SciPy" → daftar tools beserta logonya (bila dikenal). */
export function parseTools(detail: string | null, technologies: { name: string; devicon: string | null }[]) {
  const known = new Map(technologies.map(item => [item.name.toLowerCase(), item.devicon]))
  return (detail ?? '').split(',').map(name => name.trim()).filter(Boolean).map(name => toTool(name, known.get(name.toLowerCase())))
}
