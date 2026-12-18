/**
 * Pure state validation and durable JSON storage for workspace categories.
 *
 * The browser sends its complete category document; this module owns the
 * schema, duplicate checks, bounds, and atomic file replacement so the Host
 * half of the bundle stays small and the rules can be tested without DSH.
 */
import {
  mkdirSync, readFileSync, renameSync, rmSync, writeFileSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join, resolve } from 'node:path'

export const STATE_VERSION = 1
export const MAX_CATEGORY_NAME = 40
export const MAX_CATEGORIES = 100
export const MAX_WORKSPACES = 5000
export const MAX_STATE_BYTES = 1024 * 1024

/** A failure with a stable code that the Client maps to localized copy. */
export class WorkspaceGroupsError extends Error {
  /**
   * @param {'invalid-state' | 'name-conflict' | 'corrupt-state' | 'storage-failed'} code
   * @param {string} message
   * @param {Record<string, unknown>} [details]
   */
  constructor(code, message, details) {
    super(message)
    this.name = 'WorkspaceGroupsError'
    this.code = code
    if (details !== undefined) this.details = details
  }
}

/** @returns {{ version: 1, categories: [], uncategorizedCollapsed: false, collapsedWorkspaces: [] }} */
export function emptyState() {
  return {
    version: STATE_VERSION,
    categories: [],
    uncategorizedCollapsed: false,
    collapsedWorkspaces: [],
  }
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function invalid(message) {
  return new WorkspaceGroupsError('invalid-state', message)
}

/**
 * Validate and normalize one complete category document.
 * @param {unknown} input
 * @returns {{ version: 1, categories: Array<{ id: string, name: string, workspaceIds: string[], collapsed: boolean }>, uncategorizedCollapsed: boolean, collapsedWorkspaces: string[] }}
 */
export function sanitizeState(input) {
  if (!isRecord(input)) throw invalid('State must be a JSON object')
  if (input.version !== STATE_VERSION) throw invalid(`Unsupported state version: ${String(input.version)}`)
  if (!Array.isArray(input.categories)) throw invalid('State.categories must be an array')
  if (input.categories.length > MAX_CATEGORIES) throw invalid(`At most ${MAX_CATEGORIES} categories are supported`)
  if (input.uncategorizedCollapsed !== undefined && typeof input.uncategorizedCollapsed !== 'boolean') {
    throw invalid('State.uncategorizedCollapsed must be a boolean')
  }
  if (input.collapsedWorkspaces !== undefined && !Array.isArray(input.collapsedWorkspaces)) {
    throw invalid('State.collapsedWorkspaces must be an array')
  }
  if (Array.isArray(input.collapsedWorkspaces) && input.collapsedWorkspaces.length > MAX_WORKSPACES) {
    throw invalid(`At most ${MAX_WORKSPACES} collapsed workspaces are supported`)
  }

  const categories = []
  const categoryIds = new Set()
  const names = new Set()
  const assigned = new Set()
  let totalAssignments = 0

  for (const raw of input.categories) {
    if (!isRecord(raw)) throw invalid('Each category must be an object')
    if (typeof raw.id !== 'string' || raw.id.length === 0 || raw.id.length > 80) {
      throw invalid('Each category id must be a non-empty string of at most 80 characters')
    }
    if (categoryIds.has(raw.id)) throw invalid(`Duplicate category id: ${raw.id}`)
    categoryIds.add(raw.id)

    if (typeof raw.name !== 'string') throw invalid('Each category name must be a string')
    const name = raw.name.trim()
    if (name.length === 0) throw invalid('Category names cannot be empty')
    if (Array.from(name).length > MAX_CATEGORY_NAME) {
      throw invalid(`Category names cannot exceed ${MAX_CATEGORY_NAME} characters`)
    }
    if (/[\u0000-\u001f\u007f]/.test(name)) throw invalid('Category names cannot contain control characters')
    const nameKey = name.toLowerCase()
    if (names.has(nameKey)) {
      throw new WorkspaceGroupsError('name-conflict', `A category named "${name}" already exists`, { name })
    }
    names.add(nameKey)

    if (!Array.isArray(raw.workspaceIds)) throw invalid('Each category workspaceIds must be an array')
    if (raw.collapsed !== undefined && typeof raw.collapsed !== 'boolean') {
      throw invalid('Each category collapsed flag must be a boolean')
    }
    const workspaceIds = []
    for (const workspaceId of raw.workspaceIds) {
      if (typeof workspaceId !== 'string' || workspaceId.length === 0 || workspaceId.length > 200) {
        throw invalid('Each workspace id must be a non-empty string of at most 200 characters')
      }
      if (assigned.has(workspaceId)) {
        throw invalid(`Workspace ${workspaceId} is assigned to more than one category position`)
      }
      assigned.add(workspaceId)
      workspaceIds.push(workspaceId)
      totalAssignments += 1
      if (totalAssignments > MAX_WORKSPACES) {
        throw invalid(`At most ${MAX_WORKSPACES} workspace assignments are supported`)
      }
    }
    categories.push({ id: raw.id, name, workspaceIds, collapsed: raw.collapsed === true })
  }

  const collapsedWorkspaces = []
  const seenCollapsed = new Set()
  for (const workspaceId of input.collapsedWorkspaces ?? []) {
    if (typeof workspaceId !== 'string' || workspaceId.length === 0 || workspaceId.length > 200) {
      throw invalid('Each collapsed workspace id must be a non-empty string of at most 200 characters')
    }
    if (seenCollapsed.has(workspaceId)) continue
    seenCollapsed.add(workspaceId)
    collapsedWorkspaces.push(workspaceId)
  }

  return {
    version: STATE_VERSION,
    categories,
    uncategorizedCollapsed: input.uncategorizedCollapsed === true,
    collapsedWorkspaces,
  }
}

/**
 * Locate the plugin's state file beneath the active DSH home.
 * @param {NodeJS.ProcessEnv} env
 * @returns {string}
 */
export function resolveStateFile(env = process.env) {
  const configured = typeof env.DSH_HOME === 'string' && env.DSH_HOME.trim() !== ''
    ? env.DSH_HOME
    : join(homedir(), '.dsh')
  return join(resolve(configured), 'storages', 'workspace-groups.json')
}

/**
 * Read the state file. A missing file is an empty state; a malformed or
 * schema-invalid file is renamed beside the original before starting empty so
 * the next save does not silently destroy it.
 * @param {string} file
 * @param {{ warn?: (message: string) => void } | undefined} logger
 */
export function loadStateFile(file, logger) {
  let text
  try {
    text = readFileSync(file, 'utf8')
  } catch (error) {
    if (error !== null && typeof error === 'object' && error.code === 'ENOENT') return emptyState()
    logger?.warn?.(`[workspace-groups] could not read ${file}: ${String(error?.message ?? error)}; starting with an empty state`)
    return emptyState()
  }

  try {
    return sanitizeState(JSON.parse(text))
  } catch (error) {
    const backup = `${file}.corrupt-${Date.now()}`
    try {
      renameSync(file, backup)
      logger?.warn?.(`[workspace-groups] invalid state file moved to ${backup}: ${String(error?.message ?? error)}`)
    } catch (backupError) {
      logger?.warn?.(`[workspace-groups] invalid state file ${file}: ${String(error?.message ?? error)}; backup failed: ${String(backupError?.message ?? backupError)}`)
    }
    return emptyState()
  }
}

/**
 * Validate, then atomically replace the state file. A write failure leaves the
 * caller's in-memory state untouched and raises `storage-failed`.
 * @param {string} file
 * @param {unknown} state
 * @param {{ warn?: (message: string) => void } | undefined} logger
 */
export function saveStateFile(file, state, logger) {
  const normalized = sanitizeState(state)
  const temporary = `${file}.${process.pid}.${Date.now()}.tmp`
  try {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(temporary, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8')
    renameSync(temporary, file)
  } catch (error) {
    try {
      rmSync(temporary, { force: true })
    } catch {
      // Best-effort cleanup of the temporary file.
    }
    logger?.warn?.(`[workspace-groups] could not save ${file}: ${String(error?.message ?? error)}`)
    throw new WorkspaceGroupsError('storage-failed', `Could not write the category file: ${String(error?.message ?? error)}`)
  }
  return normalized
}
