import test from 'node:test'
import assert from 'node:assert/strict'
import { sessionDirectory } from '../session-directory.mjs'
import { resolveEffort } from '../effort-policy.mjs'
test('working directory follows current worktree, rejecting local operations on remote hosts', () => {
  const session = {header:{cwd:'/initial'}}
  const service = {get:()=>'/工作 树',host:()=>undefined}
  const ctx = {get: name => name === 'workingDirectory' ? service : undefined}
  assert.equal(sessionDirectory(ctx,session),'/工作 树')
  service.get = () => '/initial'
  assert.equal(sessionDirectory(ctx,session),'/initial')
  service.host = () => ({id:'remote'})
  assert.throws(()=>sessionDirectory(ctx,session), /remote execution host/)
  assert.equal(sessionDirectory(ctx,session,false),'[remote execution host]')
})
test('model selection supersedes stale options and does not replay history',()=>{
  const agent = {model:{current:()=>({reasoningEffort:'max'})},options:{reasoningEffort:'low'},session:{snapshotEvents(){assert.fail('history replay')}}}
  assert.deepEqual(resolveEffort(agent), {effort:'max',source:'model'})
})
