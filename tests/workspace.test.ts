import { test } from 'node:test'
import assert from 'node:assert/strict'
import { plainWorkspace, workspaceDirectory, type WorkspaceLike, type WorkspaceRegistryService } from '../src/workspace.ts'

const UNC = '\\\\wsl.localhost\\Ubuntu-24.04\\home\\u\\proj'

function liveEntity(): WorkspaceLike {
  const record = { id: 'ws-1', title: 'proj', defaultEnvironmentId: 'env-1', createdAt: '2026-01-01T00:00:00Z' }
  // Like WorkspaceEntity: readable fields are getters on a live instance.
  return {
    get id() { return record.id },
    get title() { return record.title },
    get defaultEnvironmentId() { return record.defaultEnvironmentId },
    get createdAt() { return record.createdAt },
  }
}

test('plainWorkspace resolves the path through the default environment', () => {
  const seen: string[] = []
  const registry: WorkspaceRegistryService = {
    get: () => undefined,
    create: async () => liveEntity(),
    resolveByPath: async () => undefined,
    environments: {
      mainDirectory(id: string) {
        seen.push(id)
        return UNC
      },
    },
  }
  const out = plainWorkspace(liveEntity(), registry)
  assert.deepEqual(seen, ['env-1'])
  assert.deepEqual(out, { id: 'ws-1', path: UNC, title: 'proj', createdAt: '2026-01-01T00:00:00Z' })
})

test('a workspace without a resolvable environment has no directory', () => {
  const noStore: WorkspaceRegistryService = { get: () => undefined, create: async () => liveEntity(), resolveByPath: async () => undefined }
  assert.equal(workspaceDirectory(liveEntity(), noStore), undefined)
  assert.equal(workspaceDirectory({ id: 'x', title: 'x' }, { ...noStore, environments: { mainDirectory: () => UNC } }), undefined)
  const throwing: WorkspaceRegistryService = {
    ...noStore,
    environments: { mainDirectory: () => { throw new Error('gone') } },
  }
  assert.equal(workspaceDirectory(liveEntity(), throwing), undefined)
  assert.throws(() => plainWorkspace(liveEntity(), throwing), /ws-1.*no main environment directory/)
})
