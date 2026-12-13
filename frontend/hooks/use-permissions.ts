'use client'

/**
 * 权限检查 hook。
 * 支持通配符匹配：`*`、`admin/*`、`admin/users/*` 等。
 */

import { useAuth } from './use-auth'

/** 权限码匹配，与网关的模块及祖先路径规则保持一致。 */
export function matchesPermission(permissions: string[] | undefined, required: string): boolean {
  if (!permissions || !required) return false

  for (const permission of permissions) {
    if (permission === "*") return true

    if (permission.endsWith("/*")) {
      const base = permission.slice(0, -2)
      if (
        required === base ||
        required.startsWith(`${base}/`) ||
        base.startsWith(`${required}/`)
      ) return true
      continue
    }

    const target = permission.endsWith("/") ? permission.slice(0, -1) : permission
    if (required === target || target.startsWith(`${required}/`)) return true
  }
  return false
}

/** 权限检查 hook */
export function usePermissions() {
  const { user } = useAuth()

  /** 检查是否拥有指定权限（支持通配符和模块祖先路径） */
  const hasPermission = (perm: string): boolean =>
    matchesPermission(user?.permissions, perm)

  /** 检查是否拥有任一权限 */
  const hasAnyPermission = (...perms: string[]): boolean =>
    perms.some((p) => hasPermission(p))

  /** 是否有管理后台权限 */
  const isAdmin = hasAnyPermission("admin")

  return { hasPermission, hasAnyPermission, isAdmin }
}
