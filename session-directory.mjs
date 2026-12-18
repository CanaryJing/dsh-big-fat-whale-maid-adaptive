// Header.cwd does not change when entering or leaving a worktree.
export function sessionDirectory(ctx, session, localOnly = true) {
  if (!session) return undefined
  const service = ctx.get?.('workingDirectory')
  if (typeof service?.get !== 'function') return session.header?.cwd
  if (service.host?.(session)) {
    if (localOnly) throw new Error('Local preset tool cannot target a remote execution host')
    return '[remote execution host]'
  }
  return service.get(session)
}
