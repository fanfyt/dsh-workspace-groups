/* global window */
/**
 * Browser half of the Workspace Categories bundle.
 *
 * The module replaces `sidebar.workspaces` at a lower shadowing priority than
 * the shipped Workspace browser (single slots render the lowest priority). It keeps the host's workspace and session
 * services as the authorities for Workspaces, Sessions, permissions, and
 * Workspace mutations, and adds one durable category document on top. Session
 * context menus still come from the shipped ui-workspace contributions through
 * the shared context-menu factory; category and Workspace-row actions are
 * rendered inline because the shipped Workspace dialogs live inside the
 * browser component this module shadows.
 */
window.__ModuleLoader__.load({
  id: '@fanfyt/dsh-workspace-groups',
  factory(require) {
    const React = require('react')
    const { useEffect, useMemo, useRef, useState } = React
    const h = React.createElement

    const NS = 'workspaceGroups'
    const API_BASE = 'api/dsh-workspace-groups/'
    const UNCAT = '__uncategorized__'
    const MAX_CATEGORY_NAME = 40
    const MAX_CATEGORIES = 100
    const REQUEST_TIMEOUT_MS = 15000
    const EMPTY_STATE = {
      version: 1,
      categories: [],
      uncategorizedCollapsed: false,
      collapsedWorkspaces: [],
    }

    const ZH = {
      'section.workspaces': '工作区',
      'category.new': '新建分类',
      'category.namePlaceholder': '分类名称',
      'category.nameAria': '分类名称',
      'category.rename': '重命名分类',
      'category.renameAria': '重命名分类 {name}',
      'category.delete': '删除分类',
      'category.deleteAria': '删除分类 {name}',
      'category.count': '{n} 个工作区',
      'category.empty': '拖动工作区到此分类',
      'category.deleteConfirm': '删除分类「{name}」？其中 {n} 个工作区将移到「未分类」。',
      'category.deleteConfirmEmpty': '删除分类「{name}」？',
      'group.uncategorized': '未分类',
      'group.uncategorizedEmpty': '拖动工作区到此，可移到未分类',
      'group.other': '其他会话',
      'group.archived': '已归档',
      'workspace.add': '添加工作区',
      'workspace.addBusy': '正在选择目录…',
      'workspace.defaultName': '默认工作区',
      'workspace.newSession': '新建会话',
      'workspace.newSessionAria': '在 {name} 中新建会话',
      'workspace.menuAria': '工作区操作：{name}',
      'workspace.rename': '重命名工作区',
      'workspace.delete': '删除工作区',
      'workspace.moveTo': '移动到分类',
      'workspace.namePlaceholder': '工作区名称',
      'workspace.nameAria': '工作区名称',
      'workspace.deleteConfirm': '删除工作区「{name}」的登记？目录和会话都会保留，会话将移到「其他会话」。',
      'workspace.count': '{n} 个会话',
      'workspace.dragHint': '拖动下方工作区到分类中，即可归类。',
      'empty.title': '还没有工作区',
      'empty.hint': '添加一个工作区，然后创建分类来整理它们。',
      'empty.add': '添加工作区',
      'session.new': '新会话',
      'session.untitled': '未命名',
      'session.menuAria': '会话操作：{name}',
      'session.archivedBadge': '已归档',
      'session.archivedBlocked': '已归档的会话不能直接打开；请在会话菜单中取消归档。',
      'status.waiting': '等待你的操作',
      'status.running': '正在运行',
      'status.completed': '已完成，尚未查看',
      'status.loading': '正在加载…',
      'time.now': '刚刚',
      'time.min': '{n} 分钟',
      'time.hour': '{n} 小时',
      'time.day': '{n} 天',
      'action.cancel': '取消',
      'action.save': '保存',
      'action.create': '创建',
      'notice.dismiss': '关闭提示',
      'notice.retry': '重试',
      'notice.loadFailed': '分类加载失败：{message}',
      'notice.saveFailed': '分类保存失败，已恢复之前的状态：{message}',
      'notice.addWorkspaceFailed': '添加工作区失败：{message}',
      'notice.openFailed': '打开会话失败：{message}',
      'error.nameEmpty': '请输入分类名称。',
      'error.nameTooLong': '分类名称不能超过 {max} 个字符。',
      'error.nameDuplicate': '已有同名分类「{name}」。',
      'error.nameControl': '分类名称不能包含控制字符。',
      'error.categoryLimit': '最多只能创建 {max} 个分类。',
      'error.timeout': '请求超时，请重试。',
      'error.workspaceNameEmpty': '请输入工作区名称。',
      'error.badState': '分类数据无效，请检查输入。',
      'error.storageFailed': '无法写入本地分类文件：{message}',
      'error.network': '无法连接到 DSH Host。',
      'error.unknown': '发生未知错误。',
    }

    const EN = {
      'section.workspaces': 'Workspaces',
      'category.new': 'New category',
      'category.namePlaceholder': 'Category name',
      'category.nameAria': 'Category name',
      'category.rename': 'Rename category',
      'category.renameAria': 'Rename category {name}',
      'category.delete': 'Delete category',
      'category.deleteAria': 'Delete category {name}',
      'category.count': '{n} workspaces',
      'category.empty': 'Drag workspaces into this category',
      'category.deleteConfirm': 'Delete category "{name}"? Its {n} workspaces will move to Uncategorized.',
      'category.deleteConfirmEmpty': 'Delete category "{name}"?',
      'group.uncategorized': 'Uncategorized',
      'group.uncategorizedEmpty': 'Drag workspaces here to unassign them',
      'group.other': 'Other sessions',
      'group.archived': 'Archived',
      'workspace.add': 'Add workspace',
      'workspace.addBusy': 'Choosing a folder…',
      'workspace.defaultName': 'Default workspace',
      'workspace.newSession': 'New session',
      'workspace.newSessionAria': 'New session in {name}',
      'workspace.menuAria': 'Workspace actions: {name}',
      'workspace.rename': 'Rename workspace',
      'workspace.delete': 'Delete workspace',
      'workspace.moveTo': 'Move to category',
      'workspace.namePlaceholder': 'Workspace name',
      'workspace.nameAria': 'Workspace name',
      'workspace.deleteConfirm': 'Delete the registration for "{name}"? Its folder and sessions are kept; its sessions move to Other sessions.',
      'workspace.count': '{n} sessions',
      'workspace.dragHint': 'Drag a workspace below into a category to organize it.',
      'empty.title': 'No workspaces yet',
      'empty.hint': 'Add a workspace, then create categories to organize them.',
      'empty.add': 'Add workspace',
      'session.new': 'New session',
      'session.untitled': 'Untitled',
      'session.menuAria': 'Session actions: {name}',
      'session.archivedBadge': 'Archived',
      'session.archivedBlocked': 'Archived sessions cannot be opened directly. Unarchive one from its session menu.',
      'status.waiting': 'Waiting for you',
      'status.running': 'Running',
      'status.completed': 'Finished, not viewed',
      'status.loading': 'Loading…',
      'time.now': 'now',
      'time.min': '{n}min',
      'time.hour': '{n}h',
      'time.day': '{n}d',
      'action.cancel': 'Cancel',
      'action.save': 'Save',
      'action.create': 'Create',
      'notice.dismiss': 'Dismiss',
      'notice.retry': 'Retry',
      'notice.loadFailed': 'Could not load categories: {message}',
      'notice.saveFailed': 'Could not save categories; the previous state was restored: {message}',
      'notice.addWorkspaceFailed': 'Could not add workspace: {message}',
      'notice.openFailed': 'Could not open session: {message}',
      'error.nameEmpty': 'Enter a category name.',
      'error.nameTooLong': 'Category names can be at most {max} characters.',
      'error.nameDuplicate': 'A category named "{name}" already exists.',
      'error.nameControl': 'Category names cannot contain control characters.',
      'error.categoryLimit': 'You can create at most {max} categories.',
      'error.timeout': 'The request timed out. Try again.',
      'error.workspaceNameEmpty': 'Enter a workspace name.',
      'error.badState': 'The category data is invalid. Check the input.',
      'error.storageFailed': 'Could not write the local category file: {message}',
      'error.network': 'Could not reach the DSH Host.',
      'error.unknown': 'An unexpected error occurred.',
    }

    // ---------------------------------------------------------------------
    // Icons: local paths copied for this plugin, all drawn in currentColor so
    // they follow the host theme. No Client package is required at runtime.
    // ---------------------------------------------------------------------

    function svgIcon(size, className, children) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        className,
        'aria-hidden': true,
        focusable: false,
      }, children)
    }

    function IconChevron({ open, size = 12 }) {
      return svgIcon(size, undefined, h('path', { d: open ? 'M4 6.2 8 10.2l4-4' : 'M6.2 4 10.2 8l-4 4' }))
    }

    function IconLayers({ size = 16, className }) {
      return svgIcon(size, className, [
        h('path', { key: 'a', d: 'M8 2.4 13.5 5.1 8 7.8 2.5 5.1 8 2.4Z' }),
        h('path', { key: 'b', d: 'm2.5 8 5.5 2.7L13.5 8' }),
        h('path', { key: 'c', d: 'm2.5 10.9 5.5 2.7 5.5-2.7' }),
      ])
    }

    function IconFolder({ size = 15, open = false, className }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        className,
        'aria-hidden': true,
        focusable: false,
      }, h('path', {
        d: 'M2 6.1V4.5C2 3.67 2.67 3 3.5 3h2.5c.44 0 .86.18 1.17.5L8.3 4.6h4.2C13.33 4.6 14 5.27 14 6.1v5.4c0 .83-.67 1.5-1.5 1.5h-9C2.67 13 2 12.33 2 11.5V6.1Z',
        fill: open ? 'currentColor' : 'none',
        fillOpacity: open ? 0.16 : 0,
      }))
    }

    function IconFolderPlus({ size = 16, className }) {
      return svgIcon(size, className, [
        h('path', { key: 'a', d: 'M2 6.1V4.5C2 3.67 2.67 3 3.5 3h2.5c.44 0 .86.18 1.17.5L8.3 4.6h4.2C13.33 4.6 14 5.27 14 6.1v5.4c0 .83-.67 1.5-1.5 1.5h-9C2.67 13 2 12.33 2 11.5V6.1Z' }),
        h('path', { key: 'b', d: 'M8 7.2v3.8M6.1 9.1h3.8' }),
      ])
    }

    function IconNewCategory({ size = 16, className }) {
      return svgIcon(size, className, [
        h('path', { key: 'a', d: 'M2.5 4.2h7M2.5 8h4.4M2.5 11.8h3.4' }),
        h('path', { key: 'b', d: 'M11.8 6.2v5.4M9.1 8.9h5.4' }),
      ])
    }

    function IconPlus({ size = 14, className }) {
      return svgIcon(size, className, h('path', { d: 'M8 3.4v9.2M3.4 8h9.2' }))
    }

    function IconPencil({ size = 14, className }) {
      return svgIcon(size, className, [
        h('path', { key: 'a', d: 'M9.7 3.1a1.35 1.35 0 0 1 1.9 1.9l-6.5 6.5-2.6.7.7-2.6 6.5-6.5Z' }),
        h('path', { key: 'b', d: 'm8.7 4.1 3.2 3.2' }),
      ])
    }

    function IconTrash({ size = 14, className }) {
      return svgIcon(size, className, [
        h('path', { key: 'a', d: 'M2.8 4.6h10.4M6 4.6V3.4c0-.44.36-.8.8-.8h2.4c.44 0 .8.36.8.8v1.2' }),
        h('path', { key: 'b', d: 'M4.2 4.6 4.8 12c.04.6.54 1.05 1.14 1.05h4.12c.6 0 1.1-.45 1.14-1.05l.6-7.4' }),
        h('path', { key: 'c', d: 'M6.6 7.2v3.1M9.4 7.2v3.1' }),
      ])
    }

    function IconMore({ size = 16, className }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'currentColor',
        className,
        'aria-hidden': true,
        focusable: false,
      }, [
        h('circle', { key: 'a', cx: 3.4, cy: 8, r: 1.05 }),
        h('circle', { key: 'b', cx: 8, cy: 8, r: 1.05 }),
        h('circle', { key: 'c', cx: 12.6, cy: 8, r: 1.05 }),
      ])
    }

    function IconTray({ size = 15, className }) {
      return svgIcon(size, className, [
        h('path', { key: 'a', d: 'M2.6 8.8V4.3c0-.72.58-1.3 1.3-1.3h8.2c.72 0 1.3.58 1.3 1.3v4.5' }),
        h('path', { key: 'b', d: 'M2.1 8.8h3.2l.75 1.5h3.9l.75-1.5h3.2v2.9c0 .72-.58 1.3-1.3 1.3H3.4c-.72 0-1.3-.58-1.3-1.3V8.8Z' }),
      ])
    }

    function IconArchive({ size = 15, className }) {
      return svgIcon(size, className, [
        h('path', { key: 'a', d: 'M2.2 5.4h11.6v6.7c0 .72-.58 1.3-1.3 1.3H3.5c-.72 0-1.3-.58-1.3-1.3V5.4Z' }),
        h('path', { key: 'b', d: 'M1.8 5.4V4c0-.66.54-1.2 1.2-1.2h10c.66 0 1.2.54 1.2 1.2v1.4H1.8ZM6 8.2h4' }),
      ])
    }

    function IconChat({ size = 15, className }) {
      return svgIcon(size, className, h('path', {
        d: 'M2.4 4.2c0-.94.76-1.7 1.7-1.7h7.8c.94 0 1.7.76 1.7 1.7v5.1c0 .94-.76 1.7-1.7 1.7H8.1l-3 2.2c-.3.22-.7.01-.7-.36V11H4.1c-.94 0-1.7-.76-1.7-1.7V4.2Z',
      }))
    }

    function IconClose({ size = 12, className }) {
      return svgIcon(size, className, h('path', { d: 'M4 4l8 8M12 4l-8 8' }))
    }

    function IconSpinner({ size = 16, className }) {
      return svgIcon(size, className, h('path', { d: 'M8 2.2a5.8 5.8 0 1 0 5.8 5.8' }))
    }

    // ---------------------------------------------------------------------
    // Pure helpers shared by the view and the state transitions.
    // ---------------------------------------------------------------------

    function cx() {
      return Array.prototype.slice.call(arguments).filter(Boolean).join(' ')
    }

    function safeArray(value) {
      return Array.isArray(value) ? value : []
    }

    function basename(path) {
      if (typeof path !== 'string') return ''
      const parts = path.split(/[\\/]+/).filter(Boolean)
      return parts.length > 0 ? parts[parts.length - 1] : path
    }

    function workspaceDisplayLabel(workspace, defaultName) {
      const title = typeof workspace.title === 'string' ? workspace.title.trim() : ''
      if (title === 'default-workspace') return defaultName
      if (title !== '') return title
      return basename(workspace.path) || defaultName
    }

    function charLength(value) {
      return Array.from(value).length
    }

    function validateCategoryName(raw, categories, ignoreId, t) {
      const name = typeof raw === 'string' ? raw.trim() : ''
      if (name === '') return { error: t('error.nameEmpty') }
      if (charLength(name) > MAX_CATEGORY_NAME) return { error: t('error.nameTooLong', { max: MAX_CATEGORY_NAME }) }
      if (/[\u0000-\u001f\u007f]/.test(name)) return { error: t('error.nameControl') }
      const key = name.toLowerCase()
      if (categories.some(category => category.id !== ignoreId && category.name.trim().toLowerCase() === key)) {
        return { error: t('error.nameDuplicate', { name }) }
      }
      return { name }
    }

    function newCategoryId() {
      const crypto = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined
      const unique = crypto && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
      return `cat-${unique}`
    }

    function compactTime(updatedAt, now, t) {
      if (typeof updatedAt !== 'number' || !Number.isFinite(updatedAt)) return ''
      const diff = Math.max(0, now - updatedAt)
      if (diff < 60000) return t('time.now')
      const minutes = Math.floor(diff / 60000)
      if (minutes < 60) return t('time.min', { n: minutes })
      const hours = Math.floor(minutes / 60)
      if (hours < 24) return t('time.hour', { n: hours })
      const days = Math.floor(hours / 24)
      if (days < 30) return t('time.day', { n: days })
      return ''
    }

    function sortRows(rows, mainBlankId, pinnedRank) {
      return rows.slice().sort((left, right) => {
        if (left.id === mainBlankId) return -1
        if (right.id === mainBlankId) return 1
        if (left.pinned !== right.pinned) return left.pinned ? -1 : 1
        if (left.pinned && right.pinned) {
          const leftRank = pinnedRank.has(left.id) ? pinnedRank.get(left.id) : Number.MAX_SAFE_INTEGER
          const rightRank = pinnedRank.has(right.id) ? pinnedRank.get(right.id) : Number.MAX_SAFE_INTEGER
          if (leftRank !== rightRank) return leftRank - rightRank
        }
        if (left.updatedAt !== right.updatedAt) return right.updatedAt - left.updatedAt
        return left.id < right.id ? -1 : 1
      })
    }

    function setsEqual(left, right) {
      if (left.size !== right.size) return false
      for (const value of left) if (!right.has(value)) return false
      return true
    }

    function normalizeData(value) {
      if (!value || typeof value !== 'object') return EMPTY_STATE
      const categories = safeArray(value.categories)
        .filter(category => category && typeof category.id === 'string' && typeof category.name === 'string')
        .map(category => ({
          id: category.id,
          name: category.name,
          workspaceIds: safeArray(category.workspaceIds).filter(workspaceId => typeof workspaceId === 'string'),
          collapsed: category.collapsed === true,
        }))
      return {
        version: 1,
        categories,
        uncategorizedCollapsed: value.uncategorizedCollapsed === true,
        collapsedWorkspaces: safeArray(value.collapsedWorkspaces).filter(workspaceId => typeof workspaceId === 'string'),
      }
    }

    /**
     * Keep only assignments to known workspaces, drop duplicates, and return
     * persisted-shape category objects.
     */
    function normalizeCategoryMembers(categories, workspaceIds) {
      const valid = new Set(workspaceIds)
      const seen = new Set()
      return categories.map((category) => {
        const ids = []
        for (const workspaceId of category.workspaceIds) {
          if (!valid.has(workspaceId) || seen.has(workspaceId)) continue
          seen.add(workspaceId)
          ids.push(workspaceId)
        }
        return {
          id: category.id,
          name: category.name,
          workspaceIds: ids,
          collapsed: category.collapsed === true,
        }
      })
    }

    /**
     * Insert a dragged workspace into a category (or remove it from every
     * category when dropped on Uncategorized). Returns null for a no-op.
     */
    function moveWorkspaceState(current, workspaceIds, sourceId, targetId, overWorkspaceId, half) {
      const base = normalizeCategoryMembers(current.categories, workspaceIds)
      const beforeSignature = JSON.stringify(base)
      const next = base.map(category => ({
        ...category,
        workspaceIds: category.workspaceIds.filter(id => id !== sourceId),
      }))
      let uncategorizedCollapsed = current.uncategorizedCollapsed === true
      if (targetId === UNCAT) {
        uncategorizedCollapsed = false
      } else {
        const target = next.find(category => category.id === targetId)
        if (!target) return null
        let index = target.workspaceIds.length
        if (overWorkspaceId !== null && overWorkspaceId !== undefined) {
          const at = target.workspaceIds.indexOf(overWorkspaceId)
          if (at !== -1) index = at + (half === 'after' ? 1 : 0)
        }
        target.workspaceIds.splice(index, 0, sourceId)
        target.collapsed = false
      }
      const uncategorizedUnchanged = uncategorizedCollapsed === (current.uncategorizedCollapsed === true)
      if (JSON.stringify(next) === beforeSignature && uncategorizedUnchanged) return null
      return { ...current, categories: next, uncategorizedCollapsed }
    }

    class ApiError extends Error {
      constructor(code, message, details) {
        super(message || 'Request failed')
        this.name = 'ApiError'
        this.code = code || 'unknown'
        if (details !== undefined) this.details = details
      }
    }

    async function apiRequest(action, body, timeoutMs = REQUEST_TIMEOUT_MS) {
      const controller = new AbortController()
      const timer = setTimeout(() => { controller.abort() }, timeoutMs)
      try {
        let response
        try {
          response = await fetch(`${API_BASE}${action}`, {
            method: 'POST',
            cache: 'no-store',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body === undefined ? {} : body),
            signal: controller.signal,
          })
        } catch (error) {
          if (controller.signal.aborted) throw new ApiError('timeout', 'Request timed out')
          throw new ApiError('network', error && error.message ? error.message : 'Network request failed')
        }
        let payload
        try {
          payload = await response.json()
        } catch {
          if (controller.signal.aborted) throw new ApiError('timeout', 'Request timed out')
          throw new ApiError('bad-response', `HTTP ${response.status}`)
        }
        if (!payload || payload.ok !== true) {
          const detail = payload && payload.error ? payload.error : {}
          throw new ApiError(detail.code, detail.message, detail.details)
        }
        return payload.value
      } finally {
        clearTimeout(timer)
      }
    }

    function logFailure(scope, error) {
      const detail = error && typeof error.message === 'string' && error.message !== ''
        ? error.message
        : String(error)
      if (typeof console !== 'undefined' && typeof console.warn === 'function') {
        console.warn(`[workspace-groups] ${scope}: ${detail}`)
      }
    }

    function describeError(error, t) {
      const code = error && typeof error === 'object' ? error.code : undefined
      switch (code) {
        case 'name-conflict':
          return t('error.nameDuplicate', { name: error.details && error.details.name ? error.details.name : '' })
        case 'invalid-state':
          return t('error.badState')
        case 'storage-failed':
          return t('error.storageFailed', { message: error.message || '' })
        case 'network':
          return t('error.network')
        case 'timeout':
          return t('error.timeout')
        default:
          break
      }
      if (error instanceof Error && error.message) return error.message
      if (error && typeof error.message === 'string' && error.message) return error.message
      return t('error.unknown')
    }

    // ---------------------------------------------------------------------
    // Row components. They are declared at factory scope so a render does not
    // remount the row or its inline forms.
    // ---------------------------------------------------------------------

    function SessionRow({ row, selected, now, onOpen, t, renderFactorySlot, useContextMenu, useContextMenuTarget }) {
      const label = row.blank ? t('session.new') : (row.title || t('session.untitled'))
      const menuTarget = row.blank ? null : {
        kind: 'session',
        value: { sessionId: row.id, displayTitle: row.title },
      }
      const menu = typeof useContextMenu === 'function' ? useContextMenu() : null
      const triggerProps = menu !== null && menuTarget !== null && typeof menu.getTriggerProps === 'function'
        ? menu.getTriggerProps(menuTarget)
        : {}
      const menuOpen = typeof useContextMenuTarget === 'function'
        ? useContextMenuTarget(target => target !== null && target !== undefined
          && target.kind === 'session' && target.value.sessionId === row.id)
        : false

      let dotKind = null
      let statusLabel
      if (!row.archived) {
        if (row.pending !== undefined) {
          dotKind = 'warn'
          statusLabel = t('status.waiting')
        } else if (row.running) {
          dotKind = 'running'
          statusLabel = t('status.running')
        } else if (row.completed) {
          dotKind = 'done'
          statusLabel = t('status.completed')
        }
      }
      const time = row.blank || row.archived ? '' : compactTime(row.updatedAt, now, t)
      const menuButton = menuTarget !== null && typeof renderFactorySlot === 'function'
        ? h('span', { className: 'wgc-rowActions' },
          renderFactorySlot('contextMenu.button', {
            target: menuTarget,
            label: t('session.menuAria', { name: label }),
            className: 'wgc-iconBtn wgc-contextBtn',
          }))
        : null

      return h('div', {
        className: cx(
          'wgc-row', 'wgc-sessionRow',
          selected && 'wgc-selected',
          row.archived && 'wgc-archived',
          row.blank && 'wgc-blankRow',
          menuOpen && 'wgc-rowMenuOpen',
        ),
        ...triggerProps,
        // The context-menu trigger supplies tabIndex: 0 for its own wrapper.
        // The real opening control is the inner button, so keep one focus stop
        // and let Shift+F10 / the ContextMenu key bubble to these handlers.
        tabIndex: undefined,
      },
      h('button', {
        type: 'button',
        className: 'wgc-rowMain',
        onClick: () => { onOpen(row) },
        title: label,
        'aria-current': selected ? 'true' : undefined,
      },
      h('span', { className: 'wgc-dotCell' },
        dotKind !== null
          ? h('span', {
            className: `wgc-dot wgc-dot-${dotKind}`,
            role: 'img',
            'aria-label': statusLabel,
            title: statusLabel,
          })
          : null),
      h('span', { className: 'wgc-sessionTitle' }, label),
      row.archived
        ? h('span', { className: 'wgc-archivedBadge' }, t('session.archivedBadge'))
        : null,
      time !== '' ? h('span', { className: 'wgc-time' }, time) : null),
      menuButton)
    }

    function WorkspaceBlock({
      workspace, label, rows, expanded, selectedId, now, t,
      dragEnabled, dragMarker, isDragging,
      onToggle, onStartSession, onOpenRow,
      onWorkspaceDragStart, onWorkspaceDragEnd,
      onWorkspaceDragOver, onWorkspaceDrop, onWorkspaceDeleted,
      moveOptions, onMoveToSection,
      renameWorkspace, deleteWorkspace,
      renderFactorySlot, useContextMenu, useContextMenuTarget, useWorkspaceAccess,
    }) {
      const canCreate = typeof useWorkspaceAccess === 'function'
        ? useWorkspaceAccess(workspace.workspaceId, 'session/create')
        : true
      const canRename = typeof useWorkspaceAccess === 'function'
        ? useWorkspaceAccess(workspace.workspaceId, 'workspace/rename')
        : true
      const canDelete = typeof useWorkspaceAccess === 'function'
        ? useWorkspaceAccess(workspace.workspaceId, 'workspace/delete')
        : true
      const [menuOpen, setMenuOpen] = useState(false)
      const [mode, setMode] = useState('idle')
      const [draft, setDraft] = useState('')
      const [pending, setPending] = useState(false)
      const [error, setError] = useState(null)
      const blockRef = useRef(null)
      const moreRef = useRef(null)
      const menuRef = useRef(null)
      const composingRef = useRef(false)

      useEffect(() => {
        if (!menuOpen) return undefined
        const menu = menuRef.current
        if (menu !== null) {
          const first = menu.querySelector('[role="menuitem"]:not(:disabled)')
          if (first && typeof first.focus === 'function') first.focus()
        }
        const onPointerDown = (event) => {
          if (blockRef.current !== null && event.target instanceof Node && !blockRef.current.contains(event.target)) {
            setMenuOpen(false)
          }
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        return () => { document.removeEventListener('pointerdown', onPointerDown, true) }
      }, [menuOpen])

      function cancelForm() {
        if (pending) return
        composingRef.current = false
        setMode('idle')
        setError(null)
      }

      function beginRename() {
        if (pending) return
        setMenuOpen(false)
        composingRef.current = false
        // Seed with what the row shows, like the shipped dialog. Confirming the
        // localized name of an automatically titled Workspace pins that name.
        setDraft(label)
        setError(null)
        setMode('rename')
      }

      function beginDelete() {
        if (pending) return
        setMenuOpen(false)
        setError(null)
        setMode('delete')
      }

      async function submitRename(event) {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        if (pending || composingRef.current) return
        const title = draft.trim()
        if (title === '') {
          setError(t('error.workspaceNameEmpty'))
          return
        }
        if (title === workspace.title) {
          setMode('idle')
          setError(null)
          return
        }
        setPending(true)
        setError(null)
        try {
          await renameWorkspace(workspace.workspaceId, title)
          // The Host stream updates the label asynchronously; leaving the
          // input after Host acceptance avoids a second click.
          composingRef.current = false
          setPending(false)
          setMode('idle')
        } catch (reason) {
          logFailure('rename workspace failed', reason)
          setPending(false)
          setError(describeError(reason, t))
        }
      }

      async function confirmDelete() {
        if (pending) return
        setPending(true)
        setError(null)
        try {
          await deleteWorkspace(workspace.workspaceId)
          onWorkspaceDeleted(workspace.workspaceId)
          setPending(false)
          setMode('idle')
        } catch (reason) {
          logFailure('delete workspace failed', reason)
          setPending(false)
          setError(describeError(reason, t))
        }
      }

      const moveChoices = Array.isArray(moveOptions) ? moveOptions : []
      const hasMenu = canRename || canDelete || moveChoices.length > 0
      const rowActions = canCreate || hasMenu
        ? h('span', { className: 'wgc-rowActions' },
          canCreate
            ? h('button', {
              type: 'button',
              className: 'wgc-iconBtn',
              title: t('workspace.newSession'),
              'aria-label': t('workspace.newSessionAria', { name: label }),
              onClick: () => {
                setMenuOpen(false)
                onStartSession(workspace.workspaceId)
              },
            }, h(IconPlus, { size: 14 }))
            : null,
          hasMenu
            ? h('button', {
              ref: moreRef,
              type: 'button',
              className: 'wgc-iconBtn',
              title: t('workspace.menuAria', { name: label }),
              'aria-label': t('workspace.menuAria', { name: label }),
              'aria-haspopup': 'menu',
              'aria-expanded': menuOpen,
              disabled: pending || mode !== 'idle',
              onClick: () => { setMenuOpen(open => !open) },
            }, h(IconMore, { size: 16 }))
            : null)
        : null

      const actionMenu = menuOpen && hasMenu
        ? h('div', {
          ref: menuRef,
          className: 'wgc-inlineMenu',
          role: 'menu',
          'aria-label': t('workspace.menuAria', { name: label }),
          onBlur: (event) => {
            const next = event.relatedTarget
            if (next === null || !(next instanceof Node) || menuRef.current === null
              || !menuRef.current.contains(next)) setMenuOpen(false)
          },
          onKeyDown: (event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              setMenuOpen(false)
              if (moreRef.current !== null) moreRef.current.focus()
              return
            }
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp'
              && event.key !== 'Home' && event.key !== 'End') return
            const menu = menuRef.current
            if (menu === null) return
            const items = Array.from(menu.querySelectorAll('[role="menuitem"]:not(:disabled)'))
            if (items.length === 0) return
            event.preventDefault()
            const currentIndex = items.indexOf(document.activeElement)
            let nextIndex
            if (event.key === 'Home') nextIndex = 0
            else if (event.key === 'End') nextIndex = items.length - 1
            else if (event.key === 'ArrowDown') nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % items.length
            else nextIndex = currentIndex < 0 ? items.length - 1 : (currentIndex - 1 + items.length) % items.length
            if (typeof items[nextIndex].focus === 'function') items[nextIndex].focus()
          },
        },
        canRename
          ? h('button', {
            type: 'button', role: 'menuitem', className: 'wgc-menuItem', onClick: beginRename,
          }, t('workspace.rename'))
          : null,
        moveChoices.length > 0
          ? h('div', {
            className: 'wgc-moveGroup',
            role: 'group',
            'aria-label': t('workspace.moveTo'),
          },
          h('div', { className: 'wgc-moveHeading' }, t('workspace.moveTo')),
          moveChoices.map(option => h('button', {
            key: option.id,
            type: 'button',
            role: 'menuitem',
            className: 'wgc-menuItem',
            onClick: () => {
              setMenuOpen(false)
              onMoveToSection(workspace.workspaceId, option.id)
            },
          }, option.name)))
          : null,
        canDelete
          ? h('button', {
            type: 'button', role: 'menuitem', className: 'wgc-menuItem wgc-menuItemDanger', onClick: beginDelete,
          }, t('workspace.delete'))
          : null)
        : null

      const renameForm = mode === 'rename'
        ? h('form', {
          className: 'wgc-inlineForm',
          onSubmit: submitRename,
        },
        h('input', {
          className: 'wgc-input',
          value: draft,
          autoFocus: true,
          disabled: pending,
          placeholder: t('workspace.namePlaceholder'),
          'aria-label': t('workspace.nameAria'),
          'aria-invalid': error !== null,
          onFocus: (event) => {
            if (event.target && typeof event.target.select === 'function') event.target.select()
          },
          onCompositionStart: () => { composingRef.current = true },
          onCompositionEnd: () => { composingRef.current = false },
          onChange: (event) => { setDraft(event.target.value); setError(null) },
          onKeyDown: (event) => {
            if (event.key === 'Escape') {
              event.preventDefault()
              cancelForm()
              return
            }
            if (event.key === 'Enter' && !event.nativeEvent.isComposing && !composingRef.current) {
              event.preventDefault()
              void submitRename()
            }
          },
        }),
        h('div', { className: 'wgc-formButtons' },
          h('button', { type: 'button', className: 'wgc-btn', disabled: pending, onClick: cancelForm }, t('action.cancel')),
          h('button', {
            type: 'submit', className: 'wgc-btn wgc-btnPrimary', disabled: pending || draft.trim() === '',
          }, t('action.save'))))
        : null

      const deleteConfirm = mode === 'delete'
        ? h('div', { className: 'wgc-confirm', role: 'group', 'aria-label': t('workspace.delete') },
          h('div', { className: 'wgc-confirmText' }, t('workspace.deleteConfirm', { name: label })),
          h('div', { className: 'wgc-formButtons' },
            h('button', {
              type: 'button', className: 'wgc-btn', autoFocus: true, disabled: pending, onClick: cancelForm,
            }, t('action.cancel')),
            h('button', {
              type: 'button', className: 'wgc-btn wgc-btnDanger', disabled: pending, onClick: () => { void confirmDelete() },
            }, t('workspace.delete'))))
        : null

      const errorLine = error !== null
        ? h('div', { className: 'wgc-inlineError', role: 'alert' }, error)
        : null

      const sessions = expanded
        ? h('div', { className: 'wgc-sessionList', role: 'group' },
          rows.map(row => h(SessionRow, {
            key: row.id,
            row,
            selected: row.id === selectedId,
            now,
            onOpen: onOpenRow,
            t,
            renderFactorySlot,
            useContextMenu,
            useContextMenuTarget,
          })))
        : null

      return h('div', {
        ref: blockRef,
        className: cx(
          'wgc-wsBlock',
          dragMarker === 'before' && 'wgc-dropBefore',
          dragMarker === 'after' && 'wgc-dropAfter',
        ),
      },
      h('div', {
        className: cx('wgc-row', 'wgc-wsRow', menuOpen && 'wgc-rowMenuOpen'),
        onDragOver: dragEnabled ? (event) => { onWorkspaceDragOver(event, workspace.workspaceId) } : undefined,
        onDrop: dragEnabled ? (event) => { onWorkspaceDrop(event, workspace.workspaceId) } : undefined,
      },
      h('button', {
        type: 'button',
        className: cx('wgc-rowMain wgc-wsMain', dragEnabled && 'wgc-draggable', isDragging && 'wgc-dragging'),
        onClick: () => {
          if (menuOpen) setMenuOpen(false)
          onToggle()
        },
        'aria-expanded': expanded,
        title: workspace.path || label,
        draggable: dragEnabled || undefined,
        onDragStart: dragEnabled ? (event) => { onWorkspaceDragStart(event, workspace.workspaceId) } : undefined,
        onDragEnd: dragEnabled ? () => { onWorkspaceDragEnd() } : undefined,
      },
      h(IconChevron, { open: expanded }),
      h('span', { className: 'wgc-rowGlyph' }, h(IconFolder, { size: 15, open: expanded })),
      h('span', { className: 'wgc-wsTitle' }, label),
      h('span', {
        className: 'wgc-count',
        title: t('workspace.count', { n: rows.length }),
      }, String(rows.length))),
      rowActions),
      actionMenu,
      renameForm,
      deleteConfirm,
      errorLine,
      sessions)
    }

    // ---------------------------------------------------------------------
    // Main sidebar region.
    // ---------------------------------------------------------------------

    function WorkspaceGroupsBrowser(props) {
      const {
        wide,
        expandSidebar,
        useSectionScroller,
        useSessions,
        useSessionStatus,
        usePanelInfo,
        useWorkspaces,
        useWorkspaceAccess,
        useContextMenu,
        useContextMenuTarget,
        renderFactorySlot,
        t,
        openSession,
        startSession,
        pickAndCreateWorkspace,
        renameWorkspace,
        deleteWorkspace,
      } = props
      const wideView = wide !== false

      const workspaceItemsRaw = useWorkspaces(state => state.items)
      const workspacePhase = useWorkspaces(state => state.phase)
      const workspaceStream = useWorkspaces(state => state.state)
      const archivedSessionIdsRaw = useWorkspaces(state => state.archivedSessionIds)
      const pinnedSessionIdsRaw = useWorkspaces(state => state.pinnedSessionIds)
      const list = useSessions(state => state)
      const statuses = useSessionStatus(state => state)
      const panelActive = typeof usePanelInfo === 'function'
        ? usePanelInfo(info => info.activePanelId !== null)
        : false
      const scroller = typeof useSectionScroller === 'function' ? useSectionScroller() : null
      const bindScrollerRef = scroller && typeof scroller.bindScrollerRef === 'function'
        ? scroller.bindScrollerRef
        : undefined

      const defaultWorkspaceName = t('workspace.defaultName')
      const workspaceItems = safeArray(workspaceItemsRaw)
      const workspaces = useMemo(() => workspaceItems.map(workspace => ({
        ...workspace,
        label: workspaceDisplayLabel(workspace, defaultWorkspaceName),
      })), [workspaceItems, defaultWorkspaceName])
      const archivedSessionIds = safeArray(archivedSessionIdsRaw)
      const pinnedSessionIds = safeArray(pinnedSessionIdsRaw)
      const archivedSet = useMemo(() => new Set(archivedSessionIds), [archivedSessionIds])
      const pinnedSet = useMemo(() => new Set(pinnedSessionIds), [pinnedSessionIds])
      const pinnedRank = useMemo(() => {
        const rank = new Map()
        pinnedSessionIds.forEach((sessionId, index) => { rank.set(sessionId, index) })
        return rank
      }, [pinnedSessionIds])

      const [categoryData, setCategoryData] = useState(null)
      const [loadError, setLoadError] = useState(null)
      const [loadAttempt, setLoadAttempt] = useState(0)
      const [collapsedWorkspaces, setCollapsedWorkspaces] = useState(() => new Set())
      const [notice, setNotice] = useState(null)
      const [creating, setCreating] = useState(false)
      const [createName, setCreateName] = useState('')
      const [createError, setCreateError] = useState(null)
      const [editingCategoryId, setEditingCategoryId] = useState(null)
      const [categoryDraft, setCategoryDraft] = useState('')
      const [categoryError, setCategoryError] = useState(null)
      const [confirmDeleteCategoryId, setConfirmDeleteCategoryId] = useState(null)
      const [addingWorkspace, setAddingWorkspace] = useState(false)
      const [archivedOpen, setArchivedOpen] = useState(false)
      const [otherOpen, setOtherOpen] = useState(false)
      const [draggingId, setDraggingId] = useState(null)
      const [dropTarget, setDropTarget] = useState(null)
      const [now, setNow] = useState(() => Date.now())

      const dataRef = useRef(null)
      const durableRef = useRef(null)
      const savingRef = useRef(false)
      const collapsedRef = useRef(new Set())
      const noticeSeq = useRef(0)
      const addingRef = useRef(false)
      const dragRef = useRef(null)
      const categoryRefs = useRef(new Map())
      const createComposingRef = useRef(false)
      const categoryComposingRef = useRef(false)

      const pushNotice = (kind, text) => {
        noticeSeq.current += 1
        setNotice({ id: noticeSeq.current, kind, text })
      }

      const clearDrag = () => {
        dragRef.current = null
        setDraggingId(null)
        setDropTarget(null)
      }

      // The category document is fetched once when the surface mounts, and
      // again only when the user retries a failed load.
      useEffect(() => {
        let alive = true
        setLoadError(null)
        apiRequest('state', {}).then((value) => {
          if (!alive) return
          const data = normalizeData(value)
          durableRef.current = data
          dataRef.current = data
          setCategoryData(data)
        }).catch((error) => {
          if (!alive) return
          logFailure('category state load failed', error)
          setLoadError(error)
        })
        return () => { alive = false }
      }, [loadAttempt])

      // Keep the local collapse set in step with the durable document after
      // loads, save echoes, and rollbacks. Before the first load succeeds,
      // workspace folding still works locally (but cannot be persisted).
      useEffect(() => {
        if (categoryData === null) return
        const next = new Set(categoryData.collapsedWorkspaces)
        if (setsEqual(collapsedRef.current, next)) return
        collapsedRef.current = next
        setCollapsedWorkspaces(next)
      }, [categoryData])

      // Notices that are not failures clear themselves; errors stay until
      // dismissed or replaced so the user can read them.
      useEffect(() => {
        if (notice === null || notice.kind === 'error') return undefined
        const timer = window.setTimeout(() => {
          setNotice(current => (current !== null && current.id === notice.id ? null : current))
        }, 6000)
        return () => { window.clearTimeout(timer) }
      }, [notice])

      useEffect(() => {
        const timer = window.setInterval(() => { setNow(Date.now()) }, 60000)
        return () => { window.clearInterval(timer) }
      }, [])

      const normalized = useMemo(() => {
        const workspaceById = new Map(workspaces.map(workspace => [workspace.workspaceId, workspace]))
        const assigned = new Set()
        const categories = safeArray(categoryData && categoryData.categories).map((category) => {
          const workspaceIds = []
          for (const workspaceId of safeArray(category.workspaceIds)) {
            if (assigned.has(workspaceId) || !workspaceById.has(workspaceId)) continue
            assigned.add(workspaceId)
            workspaceIds.push(workspaceId)
          }
          return {
            id: category.id,
            name: category.name,
            collapsed: category.collapsed === true,
            workspaceIds,
            workspaces: workspaceIds.map(workspaceId => workspaceById.get(workspaceId)),
          }
        })
        const unassigned = workspaces.filter(workspace => !assigned.has(workspace.workspaceId))
        return { categories, unassigned }
      }, [categoryData, workspaces])
      const normalizedCategories = normalized.categories
      const unassignedWorkspaces = normalized.unassigned
      const hasCategories = normalizedCategories.length > 0
      const uncategorizedCollapsed = categoryData !== null && categoryData.uncategorizedCollapsed === true

      // Session rows: the list snapshot plus live status, archive, and pin
      // facts from the same standard hooks the shipped browser reads.
      const allRows = useMemo(() => {
        const rows = new Map()
        const byId = list && list.byId ? list.byId : {}
        const ids = list && Array.isArray(list.ids) ? list.ids : Object.keys(byId)
        for (const sessionId of ids) {
          const summary = byId[sessionId]
          if (!summary || summary.origin === 'subagent') continue
          const status = statuses && typeof statuses.get === 'function' ? statuses.get(sessionId) : undefined
          const pendingKind = status && status.pendingInteraction && status.pendingInteraction.kind
          const pending = pendingKind === 'approval' || pendingKind === 'plan-review' || pendingKind === 'question'
            ? pendingKind
            : undefined
          const archived = archivedSet.has(sessionId)
          rows.set(sessionId, {
            id: sessionId,
            title: typeof summary.title === 'string' ? summary.title.trim() : '',
            blank: summary.blank === true,
            archived,
            pinned: !archived && pinnedSet.has(sessionId),
            running: status && status.running !== undefined ? status.running : summary.running === true,
            pending,
            completed: status ? status.completionUnread === true : false,
            updatedAt: typeof summary.updatedAt === 'number' ? summary.updatedAt : 0,
          })
        }
        return rows
      }, [list, statuses, archivedSet, pinnedSet])

      const mainId = useMemo(() => {
        const byId = list && list.byId ? list.byId : {}
        for (const summary of Object.values(byId)) {
          if (summary && summary.retainedBy && (summary.retainedBy.mainView || 0) > 0) return summary.id
        }
        return undefined
      }, [list])
      const currentId = panelActive ? undefined : mainId

      const rowsByWorkspace = useMemo(() => {
        const map = new Map()
        for (const workspace of workspaces) {
          const rows = []
          for (const sessionId of safeArray(workspace.sessionIds)) {
            const row = allRows.get(sessionId)
            if (!row || row.archived) continue
            if (row.blank && row.id !== mainId) continue
            rows.push(row)
          }
          map.set(workspace.workspaceId, sortRows(rows, mainId, pinnedRank))
        }
        return map
      }, [workspaces, allRows, mainId, pinnedRank])

      const accountedSessionIds = useMemo(() => {
        const ids = new Set()
        for (const workspace of workspaces) {
          for (const sessionId of safeArray(workspace.sessionIds)) ids.add(sessionId)
        }
        return ids
      }, [workspaces])

      const otherRows = useMemo(() => {
        const rows = []
        for (const row of allRows.values()) {
          if (row.archived || accountedSessionIds.has(row.id)) continue
          if (row.blank && row.id !== mainId) continue
          rows.push(row)
        }
        return sortRows(rows, mainId, pinnedRank)
      }, [allRows, accountedSessionIds, mainId, pinnedRank])

      const archivedRows = useMemo(() => {
        const rows = []
        for (const row of allRows.values()) {
          if (!row.archived || row.blank) continue
          rows.push(row)
        }
        rows.sort((left, right) => {
          if (left.updatedAt !== right.updatedAt) return right.updatedAt - left.updatedAt
          return left.id < right.id ? -1 : 1
        })
        return rows
      }, [allRows])

      const workspaceReady = workspacePhase === 'ready' && workspaceStream !== 'loading'
      const sessionsReady = list !== null && list !== undefined && list.phase === 'ready'
      const categoryLoading = categoryData === null && loadError === null
      const initialLoading = categoryLoading || !workspaceReady || (workspaces.length === 0 && !sessionsReady)
      const showEmpty = !initialLoading && workspaces.length === 0 && archivedRows.length === 0 && otherRows.length === 0
      const currentInOther = mainId !== undefined && !accountedSessionIds.has(mainId)

      useEffect(() => {
        if (currentInOther) setOtherOpen(true)
      }, [mainId, currentInOther])

      const canEditCategories = categoryData !== null

      function applyState(next) {
        dataRef.current = next
        setCategoryData(next)
        if (savingRef.current) return
        savingRef.current = true
        void (async () => {
          try {
            for (;;) {
              // Coalesce rapid edits: always persist the latest optimistic
              // document, and skip intermediate ones while a request is in
              // flight. `durableRef` is the last Host-confirmed document.
              const pending = dataRef.current
              if (pending === null || pending === durableRef.current) break
              const saved = normalizeData(await apiRequest('save', pending))
              durableRef.current = saved
              if (dataRef.current === pending) {
                dataRef.current = saved
                setCategoryData(saved)
              }
              setLoadError(null)
            }
          } catch (error) {
            logFailure('category state save failed', error)
            if (durableRef.current !== null) {
              dataRef.current = durableRef.current
              setCategoryData(durableRef.current)
            }
            pushNotice('error', t('notice.saveFailed', { message: describeError(error, t) }))
          } finally {
            savingRef.current = false
          }
        })()
      }

      function setWorkspaceCollapsed(workspaceId, collapsed) {
        const next = new Set(collapsedRef.current)
        if (collapsed) next.add(workspaceId)
        else next.delete(workspaceId)
        if (setsEqual(collapsedRef.current, next)) return
        collapsedRef.current = next
        setCollapsedWorkspaces(next)
        const current = dataRef.current
        if (current !== null) {
          applyState({ ...current, collapsedWorkspaces: [...next] })
        }
      }

      function toggleWorkspace(workspaceId) {
        setWorkspaceCollapsed(workspaceId, !collapsedRef.current.has(workspaceId))
      }

      function beginCreateCategory() {
        if (!canEditCategories || creating) return
        if (!wideView && typeof expandSidebar === 'function') expandSidebar()
        createComposingRef.current = false
        setCreating(true)
        setCreateName('')
        setCreateError(null)
        setEditingCategoryId(null)
        setCategoryError(null)
        setConfirmDeleteCategoryId(null)
      }

      function cancelCreateCategory() {
        setCreating(false)
        setCreateName('')
        setCreateError(null)
        createComposingRef.current = false
      }

      function submitCreateCategory(event) {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        if (createComposingRef.current) return
        const current = dataRef.current
        if (current === null) return
        if (current.categories.length >= MAX_CATEGORIES) {
          setCreateError(t('error.categoryLimit', { max: MAX_CATEGORIES }))
          return
        }
        const result = validateCategoryName(createName, current.categories, null, t)
        if (result.error) {
          setCreateError(result.error)
          return
        }
        const category = {
          id: newCategoryId(),
          name: result.name,
          workspaceIds: [],
          collapsed: false,
        }
        createComposingRef.current = false
        setCreating(false)
        setCreateName('')
        setCreateError(null)
        applyState({ ...current, categories: [...current.categories, category] })
        window.setTimeout(() => {
          const target = categoryRefs.current.get(category.id)
          if (target && typeof target.scrollIntoView === 'function') target.scrollIntoView({ block: 'nearest' })
        }, 0)
      }

      function beginRenameCategory(category) {
        categoryComposingRef.current = false
        setEditingCategoryId(category.id)
        setCategoryDraft(category.name)
        setCategoryError(null)
        setConfirmDeleteCategoryId(null)
      }

      function cancelRenameCategory() {
        setEditingCategoryId(null)
        setCategoryDraft('')
        setCategoryError(null)
        categoryComposingRef.current = false
      }

      function submitRenameCategory(categoryId, event) {
        if (event && typeof event.preventDefault === 'function') event.preventDefault()
        if (categoryComposingRef.current) return
        const current = dataRef.current
        if (current === null) return
        const result = validateCategoryName(categoryDraft, current.categories, categoryId, t)
        if (result.error) {
          setCategoryError(result.error)
          return
        }
        categoryComposingRef.current = false
        setEditingCategoryId(null)
        setCategoryDraft('')
        setCategoryError(null)
        applyState({
          ...current,
          categories: current.categories.map(category => (category.id === categoryId
            ? { ...category, name: result.name }
            : category)),
        })
      }

      function requestDeleteCategory(categoryId) {
        setConfirmDeleteCategoryId(categoryId)
        setEditingCategoryId(null)
        setCategoryError(null)
      }

      function cancelDeleteCategory() {
        setConfirmDeleteCategoryId(null)
      }

      function confirmDeleteCategory(categoryId) {
        const current = dataRef.current
        if (current === null) return
        setConfirmDeleteCategoryId(null)
        const target = normalizedCategories.find(category => category.id === categoryId)
        const movesWorkspaces = target !== undefined && target.workspaces.length > 0
        applyState({
          ...current,
          categories: current.categories.filter(category => category.id !== categoryId),
          ...(movesWorkspaces ? { uncategorizedCollapsed: false } : {}),
        })
      }

      function toggleCategory(categoryId) {
        const current = dataRef.current
        if (current === null) return
        applyState({
          ...current,
          categories: current.categories.map(category => (category.id === categoryId
            ? { ...category, collapsed: category.collapsed !== true }
            : category)),
        })
      }

      function toggleUncategorized() {
        const current = dataRef.current
        if (current === null) return
        applyState({ ...current, uncategorizedCollapsed: current.uncategorizedCollapsed !== true })
      }

      async function handleAddWorkspace() {
        if (addingRef.current) return
        addingRef.current = true
        setAddingWorkspace(true)
        try {
          const workspace = await pickAndCreateWorkspace()
          if (workspace && workspace.workspaceId !== undefined && workspace.workspaceId !== null) {
            setWorkspaceCollapsed(workspace.workspaceId, false)
            const current = dataRef.current
            if (current !== null && current.uncategorizedCollapsed === true) {
              applyState({ ...current, uncategorizedCollapsed: false })
            }
            try {
              startSession(workspace.workspaceId, { clearPreviousDraft: false })
            } catch (reason) {
              pushNotice('error', t('notice.openFailed', { message: describeError(reason, t) }))
            }
          }
        } catch (reason) {
          logFailure('add workspace failed', reason)
          pushNotice('error', t('notice.addWorkspaceFailed', { message: describeError(reason, t) }))
          if (!wideView && typeof expandSidebar === 'function') expandSidebar()
        } finally {
          addingRef.current = false
          setAddingWorkspace(false)
        }
      }

      function handleStartSession(workspaceId) {
        setWorkspaceCollapsed(workspaceId, false)
        try {
          startSession(workspaceId)
        } catch (reason) {
          logFailure('start session failed', reason)
          pushNotice('error', t('notice.openFailed', { message: describeError(reason, t) }))
        }
      }

      function handleOpenRow(row) {
        if (row.archived) {
          pushNotice('warning', t('session.archivedBlocked'))
          if (!wideView && typeof expandSidebar === 'function') expandSidebar()
          return
        }
        try {
          openSession(row.id)
        } catch (reason) {
          logFailure('open session failed', reason)
          pushNotice('error', t('notice.openFailed', { message: describeError(reason, t) }))
          if (!wideView && typeof expandSidebar === 'function') expandSidebar()
        }
      }

      function handleWorkspaceDeleted(workspaceId) {
        // Sessions of a deleted Workspace registration move to Other sessions;
        // open that group so they do not appear to have vanished.
        setOtherOpen(true)
        const nextLocal = new Set(collapsedRef.current)
        nextLocal.delete(workspaceId)
        if (!setsEqual(collapsedRef.current, nextLocal)) {
          collapsedRef.current = nextLocal
          setCollapsedWorkspaces(nextLocal)
        }
        const current = dataRef.current
        if (current === null) return
        let removedFromCategory = false
        const categories = current.categories.map((category) => {
          if (!category.workspaceIds.includes(workspaceId)) return category
          removedFromCategory = true
          return { ...category, workspaceIds: category.workspaceIds.filter(id => id !== workspaceId) }
        })
        const collapsed = current.collapsedWorkspaces.filter(id => id !== workspaceId)
        if (!removedFromCategory && collapsed.length === current.collapsedWorkspaces.length) return
        applyState({ ...current, categories, collapsedWorkspaces: collapsed })
      }

      function handleWorkspaceDragStart(event, workspaceId) {
        if (!event.dataTransfer) return
        dragRef.current = workspaceId
        setDraggingId(workspaceId)
        setDropTarget(null)
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('text/plain', workspaceId)
        event.dataTransfer.setData('application/x-dsh-workspace-id', workspaceId)
      }

      function handleWorkspaceDragEnd() {
        clearDrag()
      }

      function handleSectionDragOver(event, sectionId) {
        if (dragRef.current === null || !event.dataTransfer) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'move'
        setDropTarget(current => (current !== null && current.categoryId === sectionId && current.overWorkspaceId === null)
          ? current
          : { categoryId: sectionId, overWorkspaceId: null, half: 'end' })
      }

      function handleWorkspaceDragOver(event, sectionId, workspaceId) {
        if (dragRef.current === null || !event.dataTransfer) return
        event.preventDefault()
        event.stopPropagation()
        if (workspaceId === dragRef.current) {
          event.dataTransfer.dropEffect = 'none'
          setDropTarget(null)
          return
        }
        event.dataTransfer.dropEffect = 'move'
        const rect = event.currentTarget.getBoundingClientRect()
        const half = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
        setDropTarget(current => (current !== null && current.categoryId === sectionId
          && current.overWorkspaceId === workspaceId && current.half === half)
          ? current
          : { categoryId: sectionId, overWorkspaceId: workspaceId, half })
      }

      function finishDrop(sourceId, targetSectionId, overWorkspaceId, half) {
        const current = dataRef.current
        clearDrag()
        if (current === null || overWorkspaceId === sourceId) return
        const workspaceIds = workspaces.map(workspace => workspace.workspaceId)
        const next = moveWorkspaceState(current, workspaceIds, sourceId, targetSectionId, overWorkspaceId, half)
        if (next !== null) applyState(next)
      }

      function handleWorkspaceDrop(event, sectionId, workspaceId) {
        if (dragRef.current === null) return
        event.preventDefault()
        event.stopPropagation()
        const rect = event.currentTarget.getBoundingClientRect()
        const half = event.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
        finishDrop(dragRef.current, sectionId, workspaceId, half)
      }

      function handleSectionDrop(event, sectionId) {
        if (dragRef.current === null) return
        event.preventDefault()
        finishDrop(dragRef.current, sectionId, null, 'end')
      }

      function handleMoveWorkspaceToSection(workspaceId, targetSectionId) {
        const current = dataRef.current
        if (current === null) return
        const workspaceIds = workspaces.map(workspace => workspace.workspaceId)
        const next = moveWorkspaceState(current, workspaceIds, workspaceId, targetSectionId, null, 'end')
        if (next !== null) applyState(next)
      }

      function renderWorkspaceBlock(workspace, sectionId) {
        const rows = rowsByWorkspace.get(workspace.workspaceId) || []
        const marker = dropTarget !== null && draggingId !== null && dropTarget.categoryId === sectionId
          && dropTarget.overWorkspaceId === workspace.workspaceId
          ? dropTarget.half
          : null
        const moveOptions = hasCategories
          ? [
            ...normalizedCategories
              .filter(category => category.id !== sectionId)
              .map(category => ({ id: category.id, name: category.name })),
            ...(sectionId !== UNCAT ? [{ id: UNCAT, name: t('group.uncategorized') }] : []),
          ]
          : []
        return h(WorkspaceBlock, {
          key: workspace.workspaceId,
          workspace,
          label: workspace.label,
          rows,
          expanded: !collapsedWorkspaces.has(workspace.workspaceId),
          selectedId: currentId,
          now,
          t,
          dragEnabled: hasCategories,
          dragMarker: marker,
          isDragging: draggingId === workspace.workspaceId,
          onToggle: () => { toggleWorkspace(workspace.workspaceId) },
          onStartSession: handleStartSession,
          onOpenRow: handleOpenRow,
          onWorkspaceDragStart: handleWorkspaceDragStart,
          onWorkspaceDragEnd: handleWorkspaceDragEnd,
          onWorkspaceDragOver: (event, targetWorkspaceId) => {
            handleWorkspaceDragOver(event, sectionId, targetWorkspaceId)
          },
          onWorkspaceDrop: (event, targetWorkspaceId) => {
            handleWorkspaceDrop(event, sectionId, targetWorkspaceId)
          },
          onWorkspaceDeleted: handleWorkspaceDeleted,
          moveOptions,
          onMoveToSection: handleMoveWorkspaceToSection,
          renameWorkspace,
          deleteWorkspace,
          renderFactorySlot,
          useContextMenu,
          useContextMenuTarget,
          useWorkspaceAccess,
        })
      }

      function renderGroupShell(options, body) {
        const dropActive = options.dropId !== undefined && options.dropId !== null
          && draggingId !== null && dropTarget !== null
          && dropTarget.categoryId === options.dropId && dropTarget.overWorkspaceId === null
        const dragHandlers = options.dropId !== undefined && options.dropId !== null
          ? {
            onDragOver: (event) => { handleSectionDragOver(event, options.dropId) },
            onDrop: (event) => { handleSectionDrop(event, options.dropId) },
          }
          : {}
        return h('section', {
          key: options.key,
          ref: options.setRef,
          role: 'group',
          'aria-label': options.title,
          className: cx(
            'wgc-section',
            options.indented && 'wgc-indented',
            options.extraClass,
            options.collapsed && 'wgc-sectionCollapsed',
          ),
          ...dragHandlers,
        },
        h('div', { className: cx('wgc-catHeader', dropActive && 'wgc-dropTarget') },
          h('button', {
            type: 'button',
            className: 'wgc-catMain',
            onClick: options.onToggle,
            'aria-expanded': !options.collapsed,
            title: options.title,
          },
          h(IconChevron, { open: !options.collapsed }),
          h('span', { className: 'wgc-rowGlyph' }, options.icon),
          h('span', { className: 'wgc-catName' }, options.title),
          h('span', { className: 'wgc-count', title: options.countTitle }, String(options.count))),
          options.actions || null),
        options.before || null,
        options.collapsed ? null : body)
      }

      function renderWorkspaceBody(workspaceNodes, emptyText, appendActive) {
        return h('div', { className: 'wgc-groupBody' },
          workspaceNodes.length > 0
            ? workspaceNodes
            : h('div', { className: cx('wgc-emptyHint', appendActive && 'wgc-emptyHintActive') }, emptyText),
          appendActive && workspaceNodes.length > 0
            ? h('div', { className: 'wgc-appendLine', 'aria-hidden': true })
            : null)
      }

      function renderCategorySection(category) {
        const dropAppend = draggingId !== null && dropTarget !== null
          && dropTarget.categoryId === category.id && dropTarget.overWorkspaceId === null
        const workspaceNodes = category.workspaces.map(workspace => renderWorkspaceBlock(workspace, category.id))
        const actions = h('span', { className: 'wgc-catActions' },
          h('button', {
            type: 'button',
            className: 'wgc-iconBtn',
            title: t('category.rename'),
            'aria-label': t('category.renameAria', { name: category.name }),
            onClick: () => { beginRenameCategory(category) },
          }, h(IconPencil, { size: 14 })),
          h('button', {
            type: 'button',
            className: 'wgc-iconBtn wgc-iconBtnDanger',
            title: t('category.delete'),
            'aria-label': t('category.deleteAria', { name: category.name }),
            onClick: () => { requestDeleteCategory(category.id) },
          }, h(IconTrash, { size: 14 })))
        const renameForm = editingCategoryId === category.id
          ? h('form', {
            key: 'rename',
            className: 'wgc-inlineForm',
            onSubmit: (event) => { submitRenameCategory(category.id, event) },
          },
          h('input', {
            className: 'wgc-input',
            value: categoryDraft,
            autoFocus: true,
            placeholder: t('category.namePlaceholder'),
            'aria-label': t('category.nameAria'),
            'aria-invalid': categoryError !== null,
            onCompositionStart: () => { categoryComposingRef.current = true },
            onCompositionEnd: () => { categoryComposingRef.current = false },
            onChange: (event) => { setCategoryDraft(event.target.value); setCategoryError(null) },
            onKeyDown: (event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                cancelRenameCategory()
                return
              }
              if (event.key === 'Enter' && !event.nativeEvent.isComposing && !categoryComposingRef.current) {
                event.preventDefault()
                submitRenameCategory(category.id)
              }
            },
          }),
          h('div', { className: 'wgc-formButtons' },
            h('button', { type: 'button', className: 'wgc-btn', onClick: cancelRenameCategory }, t('action.cancel')),
            h('button', {
              type: 'submit', className: 'wgc-btn wgc-btnPrimary', disabled: categoryDraft.trim() === '',
            }, t('action.save'))),
          categoryError !== null
            ? h('div', { className: 'wgc-inlineError', role: 'alert' }, categoryError)
            : null)
          : null
        const deleteConfirm = confirmDeleteCategoryId === category.id
          ? h('div', {
            key: 'delete', className: 'wgc-confirm', role: 'group', 'aria-label': t('category.delete'),
          },
            h('div', { className: 'wgc-confirmText' },
              category.workspaces.length > 0
                ? t('category.deleteConfirm', { name: category.name, n: category.workspaces.length })
                : t('category.deleteConfirmEmpty', { name: category.name })),
            h('div', { className: 'wgc-formButtons' },
              h('button', {
                type: 'button', className: 'wgc-btn', autoFocus: true, onClick: cancelDeleteCategory,
              }, t('action.cancel')),
              h('button', {
                type: 'button',
                className: 'wgc-btn wgc-btnDanger',
                onClick: () => { confirmDeleteCategory(category.id) },
              }, t('category.delete'))))
          : null
        const before = [renameForm, deleteConfirm].filter(Boolean)
        return renderGroupShell({
          key: category.id,
          title: category.name,
          icon: h(IconLayers, { size: 15 }),
          count: category.workspaces.length,
          countTitle: t('category.count', { n: category.workspaces.length }),
          collapsed: category.collapsed,
          onToggle: () => { toggleCategory(category.id) },
          actions,
          before: before.length > 0 ? before : null,
          indented: true,
          dropId: category.id,
          setRef: (element) => {
            if (element) categoryRefs.current.set(category.id, element)
            else categoryRefs.current.delete(category.id)
          },
        }, renderWorkspaceBody(workspaceNodes, t('category.empty'), dropAppend))
      }

      function renderUncategorizedSection() {
        const workspaceNodes = unassignedWorkspaces.map(workspace => renderWorkspaceBlock(workspace, UNCAT))
        const dropAppend = draggingId !== null && dropTarget !== null
          && dropTarget.categoryId === UNCAT && dropTarget.overWorkspaceId === null
        return renderGroupShell({
          key: 'wgc-uncategorized',
          title: t('group.uncategorized'),
          icon: h(IconTray, { size: 15 }),
          count: unassignedWorkspaces.length,
          countTitle: t('category.count', { n: unassignedWorkspaces.length }),
          collapsed: uncategorizedCollapsed,
          onToggle: toggleUncategorized,
          actions: null,
          before: null,
          indented: true,
          dropId: UNCAT,
        }, renderWorkspaceBody(workspaceNodes, t('group.uncategorizedEmpty'), dropAppend))
      }

      function renderSessionGroup(key, title, icon, rows, open, setOpen, extraClass) {
        if (rows.length === 0) return null
        return renderGroupShell({
          key,
          title,
          icon,
          count: rows.length,
          countTitle: t('workspace.count', { n: rows.length }),
          collapsed: !open,
          onToggle: () => { setOpen(!open) },
          actions: null,
          before: null,
          extraClass,
        }, h('div', { className: 'wgc-groupBody' }, rows.map(row => h(SessionRow, {
          key: row.id,
          row,
          selected: row.id === currentId,
          now,
          onOpen: handleOpenRow,
          t,
          renderFactorySlot,
          useContextMenu,
          useContextMenuTarget,
        }))))
      }

      const toolbar = h('div', {
        className: 'wgc-toolbar',
        'data-sidebar-workspace-header': '',
      },
      wideView ? h('span', { className: 'wgc-toolbarLabel' }, t('section.workspaces')) : null,
      h('div', { className: 'wgc-toolbarActions' },
        h('button', {
          type: 'button',
          className: cx('wgc-iconBtn', wideView && 'wgc-newCategoryBtn'),
          onClick: beginCreateCategory,
          disabled: !canEditCategories || creating,
          title: t('category.new'),
          'aria-label': t('category.new'),
        },
        h(IconNewCategory, { size: 16 }),
        wideView ? h('span', { className: 'wgc-newCategoryText' }, t('category.new')) : null),
        h('button', {
          type: 'button',
          className: 'wgc-iconBtn',
          onClick: () => { void handleAddWorkspace() },
          disabled: addingWorkspace,
          title: addingWorkspace ? t('workspace.addBusy') : t('workspace.add'),
          'aria-label': addingWorkspace ? t('workspace.addBusy') : t('workspace.add'),
        },
        addingWorkspace
          ? h(IconSpinner, { size: 16, className: 'wgc-spin' })
          : h(IconFolderPlus, { size: 16 }))))

      const loadBanner = loadError !== null
        ? h('div', { className: 'wgc-banner wgc-bannerError', role: 'alert' },
          h('span', { className: 'wgc-bannerText' }, t('notice.loadFailed', { message: describeError(loadError, t) })),
          h('button', {
            type: 'button',
            className: 'wgc-bannerAction',
            onClick: () => { setLoadAttempt(value => value + 1) },
          }, t('notice.retry')))
        : null
      const noticeBanner = notice !== null
        ? h('div', {
          className: cx('wgc-banner', notice.kind === 'error' ? 'wgc-bannerError' : 'wgc-bannerWarning'),
          role: notice.kind === 'error' ? 'alert' : 'status',
        },
        h('span', { className: 'wgc-bannerText' }, notice.text),
        h('button', {
          type: 'button',
          className: 'wgc-bannerClose',
          title: t('notice.dismiss'),
          'aria-label': t('notice.dismiss'),
          onClick: () => { setNotice(null) },
        }, h(IconClose, { size: 12 })))
        : null

      const createForm = creating
        ? h('form', { className: 'wgc-createForm', onSubmit: submitCreateCategory },
          h('div', { className: 'wgc-createHeading' }, t('category.new')),
          h('input', {
            className: 'wgc-input',
            value: createName,
            autoFocus: true,
            placeholder: t('category.namePlaceholder'),
            'aria-label': t('category.nameAria'),
            'aria-invalid': createError !== null,
            onCompositionStart: () => { createComposingRef.current = true },
            onCompositionEnd: () => { createComposingRef.current = false },
            onChange: (event) => { setCreateName(event.target.value); setCreateError(null) },
            onKeyDown: (event) => {
              if (event.key === 'Escape') {
                event.preventDefault()
                cancelCreateCategory()
                return
              }
              if (event.key === 'Enter' && !event.nativeEvent.isComposing && !createComposingRef.current) {
                event.preventDefault()
                submitCreateCategory()
              }
            },
          }),
          createError !== null
            ? h('div', { className: 'wgc-inlineError', role: 'alert' }, createError)
            : null,
          h('div', { className: 'wgc-formButtons' },
            h('button', { type: 'button', className: 'wgc-btn', onClick: cancelCreateCategory }, t('action.cancel')),
            h('button', {
              type: 'submit', className: 'wgc-btn wgc-btnPrimary', disabled: createName.trim() === '',
            }, t('action.create'))))
        : null

      const dragHint = canEditCategories && hasCategories && unassignedWorkspaces.length > 0
        && normalizedCategories.every(category => category.workspaceIds.length === 0)
        ? h('div', { className: 'wgc-hint' },
          h(IconLayers, { size: 14, className: 'wgc-hintIcon' }),
          h('span', null, t('workspace.dragHint')))
        : null

      const categoryNodes = normalizedCategories.map(category => renderCategorySection(category))
      const flatNodes = !hasCategories
        ? h('div', { key: 'wgc-flat', className: 'wgc-flatList' },
          unassignedWorkspaces.map(workspace => renderWorkspaceBlock(workspace, UNCAT)))
        : null
      const uncategorizedSection = hasCategories ? renderUncategorizedSection() : null
      const otherSection = renderSessionGroup('wgc-other', t('group.other'), h(IconChat, { size: 15 }), otherRows, otherOpen, setOtherOpen, 'wgc-extraSection')
      const archivedSection = renderSessionGroup('wgc-archived', t('group.archived'), h(IconArchive, { size: 15 }), archivedRows, archivedOpen, setArchivedOpen, 'wgc-extraSection')

      const skeleton = initialLoading
        ? h('div', { className: 'wgc-skeleton', role: 'status', 'aria-label': t('status.loading') },
          [0, 1, 2].map(index => h('div', { key: index, className: 'wgc-skeletonRow', 'aria-hidden': true },
            h('span', { className: 'wgc-skeletonDot' }),
            h('span', { className: 'wgc-skeletonBar' }),
            h('span', { className: 'wgc-skeletonBar wgc-skeletonBarShort' }))))
        : null

      const emptyState = showEmpty
        ? h('div', { className: 'wgc-emptyState' },
          h(IconLayers, { size: 28 }),
          h('div', { className: 'wgc-emptyTitle' }, t('empty.title')),
          h('div', { className: 'wgc-emptyText' }, t('empty.hint')),
          h('button', {
            type: 'button',
            className: 'wgc-btn wgc-btnPrimary',
            disabled: addingWorkspace,
            onClick: () => { void handleAddWorkspace() },
          }, addingWorkspace ? t('workspace.addBusy') : t('empty.add')))
        : null

      const listChildren = initialLoading
        ? [createForm, dragHint, skeleton, emptyState]
        : [
          createForm,
          dragHint,
          ...categoryNodes,
          flatNodes,
          uncategorizedSection,
          otherSection,
          archivedSection,
          emptyState,
        ]

      return h('div', {
        className: cx('wgc-root', !wideView && 'wgc-rail'),
        'data-wgc-root': '',
      },
      h('style', null, CSS_TEXT),
      toolbar,
      h('div', {
        ref: wideView ? bindScrollerRef : undefined,
        className: 'wgc-listArea',
        'data-sidebar-list-area': '',
      },
      wideView
        ? h('div', { className: 'wgc-list' },
          (loadBanner !== null || noticeBanner !== null)
            ? h('div', { className: 'wgc-bannerStack' }, loadBanner, noticeBanner)
            : null,
          ...listChildren.filter(Boolean))
        : null))
    }

    // ---------------------------------------------------------------------
    // Styles: only theme tokens plus layout variables the sidebar shell
    // publishes. Rows mirror the host's 32px rhythm and inline padding.
    // ---------------------------------------------------------------------

    const CSS_TEXT = `
.wgc-root {
  --wgc-row-radius: 8px;
  position: relative;
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  color: var(--dsw-alias-label-primary);
  font: inherit;
}
.wgc-root:not(.wgc-rail) {
  flex: none;
  max-height: 100cqh;
  animation: wgc-fade-in 180ms ease-out;
}
@keyframes wgc-fade-in { from { opacity: 0; } }
.wgc-root *, .wgc-root *::before, .wgc-root *::after { box-sizing: border-box; }
:where(.wgc-root) button, :where(.wgc-root) input { font: inherit; }
.wgc-root button:focus-visible, .wgc-root input:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: -2px;
}
.wgc-toolbar {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 36px;
  padding-left: var(--dsh-sidebar-row-padding, 12px);
  padding-right: 1px;
  margin-right: -4px;
  color: var(--dsw-alias-label-secondary);
}
.wgc-toolbarLabel {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  line-height: 20px;
}
.wgc-toolbarActions { flex: none; display: flex; align-items: center; gap: 2px; }
.wgc-iconBtn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: var(--wgc-row-radius);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.wgc-iconBtn:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);
  color: var(--dsw-alias-label-primary);
}
.wgc-iconBtn:disabled { opacity: 0.45; cursor: default; }
.wgc-newCategoryBtn { width: auto; gap: 4px; padding: 0 7px; }
.wgc-newCategoryText { white-space: nowrap; font-size: 12px; line-height: 18px; }
.wgc-iconBtnDanger:hover:not(:disabled) {
  color: var(--dsw-alias-state-error-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
}
.wgc-rail .wgc-toolbar {
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 12px;
  height: auto;
  padding-left: 0;
  margin: 0 0 12px;
}
.wgc-rail .wgc-toolbarActions { flex-direction: column; gap: 12px; }
.wgc-rail .wgc-iconBtn { width: 36px; height: 36px; border-radius: 12px; color: var(--dsw-alias-label-primary); }
.wgc-listArea { flex: 1; min-height: 0; display: flex; flex-direction: column; overflow: visible; }
.wgc-root:not(.wgc-rail) .wgc-listArea {
  display: block;
  margin-left: -4px;
  margin-right: calc(2px - var(--dsh-sidebar-inline-padding, 8px));
  padding-left: 4px;
  padding-right: calc(var(--dsh-sidebar-inline-padding, 8px) - var(--dsh-scrollbar-width, 0px) - 2px);
  overflow-x: hidden;
  overflow-y: auto;
  scrollbar-gutter: stable;
}
@container scroll-state(scrollable: bottom) {
  .wgc-root:not(.wgc-rail) .wgc-listArea { overflow-y: hidden; }
}
.wgc-list { display: flex; flex-direction: column; padding-bottom: 16px; }
.wgc-bannerStack {
  position: sticky;
  top: 0;
  z-index: 6;
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 2px 0 4px;
  background: var(--dsw-specific-sidebar-fill);
}
.wgc-banner {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  padding: 6px 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 17px;
}
.wgc-bannerError {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 35%, transparent);
  color: var(--dsw-alias-state-error-primary);
}
.wgc-bannerWarning {
  border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 35%, transparent);
}
.wgc-bannerText { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.wgc-bannerAction {
  flex: none;
  padding: 0 2px;
  border: none;
  background: transparent;
  color: var(--dsw-alias-brand-primary);
  font-size: 12px;
  line-height: 17px;
  cursor: pointer;
}
.wgc-bannerClose {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  margin: -1px -2px -1px 0;
  padding: 0;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.wgc-createForm, .wgc-inlineForm, .wgc-confirm {
  margin: 4px 4px 8px;
  padding: 8px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2);
}
.wgc-inlineForm, .wgc-confirm {
  margin: 2px var(--dsh-sidebar-row-padding, 12px) 6px calc(var(--dsh-sidebar-row-padding, 12px) + 12px);
}
.wgc-createHeading { font-size: 12px; line-height: 17px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
.wgc-input {
  width: 100%;
  min-width: 0;
  height: 30px;
  padding: 0 8px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 6px;
  outline: none;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  line-height: 18px;
}
.wgc-input::placeholder { color: var(--dsw-alias-label-secondary); opacity: 0.8; }
.wgc-input:focus { border-color: var(--dsw-alias-brand-primary); outline: none; }
.wgc-formButtons { display: flex; justify-content: flex-end; gap: 6px; }
.wgc-btn {
  flex: none;
  height: 26px;
  padding: 0 10px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 18px;
  white-space: nowrap;
  cursor: pointer;
}
.wgc-btn:hover:not(:disabled) { background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); }
.wgc-btn:disabled { opacity: 0.5; cursor: default; }
.wgc-btnPrimary {
  border-color: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);
  color: var(--dsw-alias-brand-primary);
}
.wgc-btnPrimary:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 18%, transparent);
}
.wgc-btnDanger {
  border-color: color-mix(in srgb, var(--dsw-alias-state-error-primary) 45%, transparent);
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent);
  color: var(--dsw-alias-state-error-primary);
}
.wgc-btnDanger:hover:not(:disabled) {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 16%, transparent);
}
.wgc-inlineError {
  font-size: 12px;
  line-height: 17px;
  color: var(--dsw-alias-state-error-primary);
  overflow-wrap: anywhere;
}
.wgc-confirmText {
  font-size: 12px;
  line-height: 17px;
  color: var(--dsw-alias-label-secondary);
  overflow-wrap: anywhere;
}
.wgc-hint {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  margin: 2px 6px 6px var(--dsh-sidebar-row-padding, 12px);
  padding: 7px 8px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 17px;
}
.wgc-hintIcon { flex: none; margin-top: 1px; color: var(--dsw-alias-brand-primary); }
.wgc-section { position: relative; }
.wgc-section + .wgc-section { margin-top: 4px; }
.wgc-extraSection {
  margin-top: 12px;
  padding-top: 6px;
  border-top: 1px solid var(--dsw-alias-border-l1);
}
.wgc-catHeader {
  display: flex;
  align-items: center;
  gap: 2px;
  height: 32px;
  margin-top: 2px;
  padding-left: calc(var(--dsh-sidebar-row-padding, 12px) - 4px);
  padding-right: 2px;
  border-radius: var(--wgc-row-radius);
  color: var(--dsw-alias-label-secondary);
  -webkit-user-select: none;
  user-select: none;
}
.wgc-catHeader:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 5%, transparent); }
.wgc-catHeader.wgc-dropTarget {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 12%, transparent);
  color: var(--dsw-alias-label-primary);
}
.wgc-catMain {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0 4px;
  border: none;
  border-radius: var(--wgc-row-radius);
  background: transparent;
  color: inherit;
  font-size: 13px;
  font-weight: 600;
  line-height: 18px;
  text-align: left;
  cursor: pointer;
}
.wgc-catHeader:hover .wgc-catMain, .wgc-catHeader.wgc-dropTarget .wgc-catMain { color: var(--dsw-alias-label-primary); }
.wgc-catName { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wgc-count {
  flex: none;
  min-width: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 16px;
  font-weight: 500;
  text-align: center;
  font-variant-numeric: tabular-nums;
}
.wgc-rowGlyph {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  color: var(--dsw-alias-label-secondary);
}
.wgc-catActions { flex: none; display: inline-flex; align-items: center; }
.wgc-catActions .wgc-iconBtn { width: 24px; height: 24px; }
.wgc-groupBody { display: flex; flex-direction: column; }
.wgc-row {
  display: flex;
  align-items: center;
  gap: 2px;
  height: 32px;
  padding-left: calc(var(--dsh-sidebar-row-padding, 12px) - 4px);
  padding-right: 2px;
  border-radius: var(--wgc-row-radius);
  color: var(--dsw-alias-label-primary);
  -webkit-user-select: none;
  user-select: none;
}
.wgc-row:hover, .wgc-row.wgc-rowMenuOpen {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
}
.wgc-row.wgc-selected, .wgc-row.wgc-selected:hover {
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 13%, transparent);
}
.wgc-rowMain {
  flex: 1;
  min-width: 0;
  height: 100%;
  display: flex;
  align-items: center;
  gap: var(--dsh-sidebar-label-gap, 6px);
  padding: 0 4px;
  border: none;
  border-radius: var(--wgc-row-radius);
  background: transparent;
  color: inherit;
  font-size: 14px;
  line-height: 20px;
  text-align: left;
  cursor: pointer;
}
.wgc-indented .wgc-wsRow { padding-left: calc(var(--dsh-sidebar-row-padding, 12px) + 10px); }
.wgc-indented .wgc-sessionRow { padding-left: calc(var(--dsh-sidebar-row-padding, 12px) + 28px); }
.wgc-extraSection .wgc-sessionRow { padding-left: calc(var(--dsh-sidebar-row-padding, 12px) + 12px); }
.wgc-sessionRow { height: 32px; padding-left: calc(var(--dsh-sidebar-row-padding, 12px) + 14px); }
.wgc-wsMain { font-weight: 500; }
.wgc-wsTitle, .wgc-sessionTitle { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.wgc-draggable { cursor: grab; }
.wgc-dragging { opacity: 0.45; }
.wgc-rowActions {
  flex: none;
  display: inline-flex;
  align-items: center;
  opacity: 0;
  transition: opacity 120ms ease;
}
.wgc-row:hover .wgc-rowActions, .wgc-row:focus-within .wgc-rowActions, .wgc-row.wgc-rowMenuOpen .wgc-rowActions {
  opacity: 1;
}
.wgc-rowActions .wgc-iconBtn { width: 24px; height: 26px; }
.wgc-wsBlock { position: relative; }
.wgc-wsBlock + .wgc-wsBlock { margin-top: 1px; }
.wgc-sessionList { display: flex; flex-direction: column; gap: 1px; padding: 1px 0 2px; }
.wgc-dotCell { flex: none; width: 16px; height: 16px; display: inline-flex; align-items: center; justify-content: center; }
.wgc-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--dsw-alias-state-idle-primary); }
.wgc-dot-warn { background: var(--dsw-alias-state-warn-primary); }
.wgc-dot-running { background: var(--dsw-alias-brand-primary); animation: wgc-pulse 1.4s ease-in-out infinite; }
.wgc-dot-done { background: var(--dsw-alias-state-success-primary); }
@keyframes wgc-pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.35; } }
.wgc-spin { animation: wgc-spin 900ms linear infinite; }
@keyframes wgc-spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
.wgc-time {
  flex: none;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 16px;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.wgc-archived { color: var(--dsw-alias-label-secondary); }
.wgc-archived .wgc-rowMain { cursor: not-allowed; }
.wgc-archivedBadge {
  flex: none;
  padding: 0 5px;
  border-radius: 8px;
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent);
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 16px;
  white-space: nowrap;
}
.wgc-dropBefore::before, .wgc-dropAfter::after {
  content: '';
  position: absolute;
  z-index: 2;
  left: calc(var(--dsh-sidebar-row-padding, 12px) + 8px);
  right: 4px;
  height: 2px;
  border-radius: 1px;
  background: var(--dsw-alias-brand-primary);
  pointer-events: none;
}
.wgc-dropBefore::before { top: -1px; }
.wgc-dropAfter::after { bottom: -1px; }
.wgc-appendLine {
  height: 2px;
  margin: 3px 4px 1px calc(var(--dsh-sidebar-row-padding, 12px) + 8px);
  border-radius: 1px;
  background: var(--dsw-alias-brand-primary);
  pointer-events: none;
}
.wgc-emptyHint {
  margin: 2px 4px 4px calc(var(--dsh-sidebar-row-padding, 12px) + 10px);
  padding: 8px 10px;
  border: 1px dashed var(--dsw-alias-border-l2);
  border-radius: 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 12px;
  line-height: 17px;
  text-align: center;
}
.wgc-emptyHintActive {
  border-color: var(--dsw-alias-brand-primary);
  background: color-mix(in srgb, var(--dsw-alias-brand-primary) 10%, transparent);
  color: var(--dsw-alias-label-primary);
}
.wgc-inlineMenu {
  display: flex;
  flex-direction: column;
  gap: 1px;
  margin: 2px var(--dsh-sidebar-row-padding, 12px) 4px calc(var(--dsh-sidebar-row-padding, 12px) + 10px);
  padding: 4px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-2);
}
.wgc-menuItem {
  width: 100%;
  height: 28px;
  padding: 0 8px;
  border: none;
  border-radius: 5px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 18px;
  text-align: left;
  white-space: nowrap;
  cursor: pointer;
}
.wgc-menuItem:hover, .wgc-menuItem:focus-visible {
  background: color-mix(in srgb, var(--dsw-alias-label-primary) 7%, transparent);
}
.wgc-menuItemDanger { color: var(--dsw-alias-state-error-primary); }
.wgc-menuItemDanger:hover, .wgc-menuItemDanger:focus-visible {
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent);
}
.wgc-moveGroup {
  display: flex;
  flex-direction: column;
  gap: 1px;
  max-height: 180px;
  margin-top: 2px;
  padding-top: 4px;
  border-top: 1px solid var(--dsw-alias-border-l1);
  overflow-y: auto;
}
.wgc-moveHeading {
  padding: 2px 8px 3px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 16px;
}
.wgc-skeleton { display: flex; flex-direction: column; gap: 6px; padding: 8px 12px 12px; }
.wgc-skeletonRow { display: flex; align-items: center; gap: 8px; height: 30px; }
.wgc-skeletonDot, .wgc-skeletonBar {
  background: var(--dsw-alias-bg-layer-2);
  animation: wgc-breathe 1.8s ease-in-out infinite;
}
.wgc-skeletonDot { flex: none; width: 16px; height: 16px; border-radius: 50%; }
.wgc-skeletonBar { flex: 1; height: 10px; border-radius: 5px; }
.wgc-skeletonBarShort { flex: 0 0 32%; }
@keyframes wgc-breathe { 0%, 100% { opacity: 0.55; } 50% { opacity: 1; } }
.wgc-emptyState {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  margin-top: 64px;
  padding: 0 16px;
  color: var(--dsw-alias-label-secondary);
  text-align: center;
}
.wgc-emptyState > svg { margin-bottom: 4px; opacity: 0.8; }
.wgc-emptyTitle { color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 20px; font-weight: 600; }
.wgc-emptyText { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.wgc-emptyState .wgc-btn { margin-top: 4px; }
@media (hover: none) {
  .wgc-rowActions { opacity: 1; }
}
@media (prefers-reduced-motion: reduce) {
  .wgc-root, .wgc-root *, .wgc-root *::before, .wgc-root *::after {
    animation-duration: 0.001ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.001ms !important;
  }
}
`

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => {
          const disposeZh = ctx.locale.register(NS, 'zh', ZH)
          const disposeEn = ctx.locale.register(NS, 'en', EN)
          return () => {
            try {
              if (typeof disposeZh === 'function') disposeZh()
            } finally {
              if (typeof disposeEn === 'function') disposeEn()
            }
          }
        }, 'workspace-groups: dictionaries')

        const injected = () => ({
          openSession(sessionId) {
            const service = ctx.get('uiWorkspace')
            if (!service || typeof service.openSession !== 'function') {
              throw new Error('uiWorkspace service is unavailable')
            }
            service.openSession(sessionId)
          },
          startSession(workspaceId, options) {
            const service = ctx.get('uiWorkspace')
            if (!service || typeof service.startSession !== 'function') {
              throw new Error('uiWorkspace service is unavailable')
            }
            service.startSession(workspaceId, options)
          },
          async pickAndCreateWorkspace() {
            const service = ctx.get('uiWorkspace')
            const registry = ctx.get('workspaces')
            if (!service || typeof service.pickDirectory !== 'function'
              || !registry || typeof registry.create !== 'function') {
              throw new Error('Workspace services are unavailable')
            }
            const path = await service.pickDirectory()
            if (path === null || path === undefined) return null
            return registry.create({ path })
          },
          async renameWorkspace(workspaceId, title) {
            const registry = ctx.get('workspaces')
            if (!registry || typeof registry.rename !== 'function') {
              throw new Error('Workspace services are unavailable')
            }
            await registry.rename(workspaceId, title)
          },
          async deleteWorkspace(workspaceId) {
            const registry = ctx.get('workspaces')
            if (!registry || typeof registry.delete !== 'function') {
              throw new Error('Workspace services are unavailable')
            }
            await registry.delete(workspaceId)
          },
        })

        // Single-slot shadowing: the lowest priority renders, so a negative
        // priority shadows the shipped browser's default priority 0.
        ctx.slots.inject('sidebar.workspaces', () => ctx.slots.register({
          name: 'sidebar.workspaces',
          priority: -1,
          locale: NS,
          inject: injected,
        }, WorkspaceGroupsBrowser))
      },
    }
  },
})
