/**
 * Host half of the Workspace Categories bundle.
 *
 * Two authenticated POST routes under the shared connection carrier read and
 * replace the category document. The Client half of this same bundle calls
 * them over relative `fetch()` requests; the carrier owns Host/Origin checks
 * and browser-session authentication before these handlers run.
 */
import {
  MAX_STATE_BYTES, WorkspaceGroupsError, loadStateFile, resolveStateFile, saveStateFile,
} from './groups-core.js'

export const name = 'workspace-groups'
export const inject = ['connection']
export const ROUTE_PREFIX = '/api/dsh-workspace-groups/'

function jsonResponse(payload) {
  return Response.json(payload, { headers: { 'cache-control': 'no-store' } })
}

function failure(code, message, details = undefined) {
  return jsonResponse({
    ok: false,
    error: {
      code,
      message,
      ...(details === undefined ? {} : { details }),
    },
  })
}

async function readObjectBody(request) {
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (Number.isFinite(declared) && declared > MAX_STATE_BYTES) {
    throw new WorkspaceGroupsError('invalid-state', 'State payload is too large')
  }
  let text
  try {
    text = await request.text()
  } catch (error) {
    throw new WorkspaceGroupsError('invalid-state', `Could not read request body: ${String(error?.message ?? error)}`)
  }
  if (text.length > MAX_STATE_BYTES) {
    throw new WorkspaceGroupsError('invalid-state', 'State payload is too large')
  }
  let body
  try {
    body = JSON.parse(text)
  } catch {
    throw new WorkspaceGroupsError('invalid-state', 'Request body is not valid JSON')
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new WorkspaceGroupsError('invalid-state', 'Request body must be a JSON object')
  }
  return body
}

/**
 * Register the two category routes and load the durable document.
 * @param ctx - Cordis plugin context.
 */
export function apply(ctx) {
  const logger = ctx.logger ?? console
  const file = resolveStateFile()
  let state = loadStateFile(file, logger)

  const register = (action, handler) => ctx.effect(() => ctx.connection.fetch.register({
    path: `${ROUTE_PREFIX}${action}`,
    methods: ['POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      try {
        return await handler(request)
      } catch (error) {
        if (error instanceof WorkspaceGroupsError) {
          return failure(error.code, error.message, error.details)
        }
        logger.warn?.(`[workspace-groups] ${action} failed: ${String(error?.stack ?? error)}`)
        return failure('INTERNAL', error?.message ? String(error.message) : 'Unexpected workspace-groups error')
      }
    },
  }), `workspace-groups: ${action} route`)

  register('state', async (request) => {
    await request.text().catch(() => '')
    return jsonResponse({ ok: true, value: state })
  })

  register('save', async (request) => {
    const body = await readObjectBody(request)
    const next = saveStateFile(file, body, logger)
    state = next
    return jsonResponse({ ok: true, value: state })
  })
}
