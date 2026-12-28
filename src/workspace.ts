/**
 * Workspace registry slice for DSH 0.4+.
 *
 * Since 0.4 a `WorkspaceEntity` has no `path`: the directory lives on the
 * workspace's default environment, and `workspaceRegistry.environments`
 * resolves it with `mainDirectory(environmentId)`. The fields are getters on a
 * live entity, so every read here happens on this side of the wire.
 *
 * @module dsh-wsl/workspace
 */

/** A live `WorkspaceEntity`, as far as this plugin reads it. */
export interface WorkspaceLike {
  readonly id: unknown
  readonly title: unknown
  readonly defaultEnvironmentId?: unknown
  readonly createdAt?: unknown
  readonly updatedAt?: unknown
}

/** The plain, serializable workspace shape the browser client consumes. */
export interface PlainWorkspace {
  id: string
  path: string
  title: string
  createdAt?: string
  updatedAt?: string
}

/** The environment store published on `workspaceRegistry`. */
export interface WorkspaceEnvironments {
  mainDirectory(environmentId: string): string
}

/** The slice of `workspaceRegistry` the create route and the default-preset
 * wrapper consume. */
export interface WorkspaceRegistryService {
  create(path: string, title?: string): Promise<WorkspaceLike>
  resolveByPath(path: string): Promise<WorkspaceLike | undefined>
  get(id: string): WorkspaceLike | undefined
  readonly environments?: WorkspaceEnvironments
}

/** The workspace's main directory, or undefined when the host cannot name it. */
export function workspaceDirectory(
  workspace: WorkspaceLike | undefined,
  registry: WorkspaceRegistryService | undefined,
): string | undefined {
  if (workspace === undefined || registry?.environments === undefined) return undefined
  const environmentId = workspace.defaultEnvironmentId
  if (typeof environmentId !== 'string' && typeof environmentId !== 'number') return undefined
  try {
    const directory = registry.environments.mainDirectory(String(environmentId))
    return typeof directory === 'string' && directory !== '' ? directory : undefined
  } catch {
    // An unresolvable environment is "no directory": the create route reports it
    // and the preset wrapper treats the workspace as non-WSL.
    return undefined
  }
}

/** Read every field off the live entity into a plain object. */
export function plainWorkspace(workspace: WorkspaceLike, registry: WorkspaceRegistryService): PlainWorkspace {
  const path = workspaceDirectory(workspace, registry)
  if (path === undefined) throw new Error(`workspace "${String(workspace.id)}" has no main environment directory`)
  return {
    id: String(workspace.id),
    path,
    title: String(workspace.title),
    ...(typeof workspace.createdAt === 'string' ? { createdAt: workspace.createdAt } : {}),
    ...(typeof workspace.updatedAt === 'string' ? { updatedAt: workspace.updatedAt } : {}),
  }
}
