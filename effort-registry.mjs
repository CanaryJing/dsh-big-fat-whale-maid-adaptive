import { createRequire } from 'node:module'
import { isAbsolute, join } from 'node:path'
import { filterGateDefinitions, setGateMode, rememberCatalog } from './tool-gate.mjs'

// DSH captures ToolStep before prompt assembly. Choose at lookup, not in the prompt.
export function mountEffortRegistry(ctx, policy) {
  const anchors = [process.argv[1], process.env.DSH_INSTALL_DIR && join(process.env.DSH_INSTALL_DIR, 'package.json')]
  let host
  for (const anchor of anchors) {
    if (!anchor || !isAbsolute(anchor)) continue
    const load = createRequire(anchor)
    try {
      if (ctx.tools instanceof load('@deepseek-ai/dsh-tools').ToolsService) { host = load; break }
    } catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error }
  }
  if (!host) throw new Error('effort-policy: cannot resolve the active DSH tools service')
  const { ToolEntries } = host('@deepseek-ai/dsh-tools/pipeline')
  const { PtcToolRegistry } = host('@deepseek-ai/dsh-tool-registry-ptc')
  const catalog = new ToolEntries('whale-maid scoped tool catalog')
  const list = scope => catalog.resolveAll(scope)
  function route(scope) {
    if (!scope?.session) return 'native'
    rememberCatalog(scope, list)
    const behavior = policy(scope)
    // Reentrant tools/change observers must not read ctx.tools during root lookup.
    setGateMode(behavior.unlock, { session: scope.session, silent: true })
    return behavior.presentation
  }
  const visible = {
    getAll(scope) { return filterGateDefinitions(scope, list(scope)) },
    get(name, scope) {
      const tool = catalog.get(name, scope)
      return tool && filterGateDefinitions(scope, [tool])[0]
    },
  }
  // Keep the official transport, SDK, step-bound identities and dispatch guards.
  class EffortRegistry extends PtcToolRegistry {
    constructor() {
      super(ctx, { name: 'run_code', host: 'bound' })
      super.include(visible)
    }
    register(tool) { return catalog.register(tool) }
    include(source) { return catalog.include(source) }
    get(name, scope) { return route(scope) === 'ptc' ? super.get(name) : visible.get(name, scope) }
    getAll(scope) { return route(scope) === 'ptc' ? super.getAll() : visible.getAll(scope) }
  }
  new EffortRegistry().mountRoot()
}
