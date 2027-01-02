import type { Tool } from '@/lib/techIcons'

/** Logo teknologi yang bertumpuk, sisanya diringkas jadi "+3". */
export function ToolStack({ tools, limit = 3 }: { tools: Tool[]; limit?: number }) {
  if (!tools.length) return <span className="tool-stack-empty">Belum diisi</span>
  const shown = tools.slice(0, limit)
  return (
    <span className="tool-stack" title={tools.map(tool => tool.name).join(', ')}>
      {shown.map(tool => <span key={tool.name}>{tool.icon ? <img src={tool.icon} alt={tool.name} width="16" height="16" loading="lazy" /> : <b aria-label={tool.name}>{tool.name.charAt(0)}</b>}</span>)}
      {tools.length > limit && <small>+{tools.length - limit}</small>}
    </span>
  )
}
