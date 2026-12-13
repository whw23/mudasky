/**
 * 权限检查逻辑测试。
 * 直接测试权限判断纯逻辑，避免 hook 上下文依赖。
 */

import { describe, it, expect } from 'vitest'
import { matchesPermission } from '@/hooks/use-permissions'
import type { User } from '@/types'

function hasPermission(user: Partial<User> | null, perm: string): boolean {
  return matchesPermission(user?.permissions, perm)
}

/** 模拟 hasAnyPermission 逻辑 */
function hasAnyPermission(user: Partial<User> | null, ...perms: string[]): boolean {
  return perms.some(p => hasPermission(user, p))
}

describe('权限检查逻辑', () => {
  const normalUser: Partial<User> = {
    permissions: ['admin/content/edit', 'admin/content/list'],
  }

  const wildcardUser: Partial<User> = {
    permissions: ['*'],
  }

  const adminWildcardUser: Partial<User> = {
    permissions: ['admin/*'],
  }

  describe('hasPermission', () => {
    it('拥有该权限时返回 true', () => {
      expect(hasPermission(normalUser, 'admin/content/edit')).toBe(true)
    })

    it('没有该权限时返回 false', () => {
      expect(hasPermission(normalUser, 'admin/users/list')).toBe(false)
    })

    it('通配符 * 匹配所有权限', () => {
      expect(hasPermission(wildcardUser, 'admin/users/list')).toBe(true)
    })

    it('admin/* 匹配 admin 下所有权限', () => {
      expect(hasPermission(adminWildcardUser, 'admin/users/list')).toBe(true)
      expect(hasPermission(adminWildcardUser, 'admin/content/edit')).toBe(true)
    })

    it('admin/* 不匹配非 admin 权限', () => {
      expect(hasPermission(adminWildcardUser, 'portal/profile/view')).toBe(false)
    })

    it('模块通配符同时匹配模块本身和子路径', () => {
      const contentAdmin = { permissions: ['admin/web-settings/*'] }
      expect(hasPermission(contentAdmin, 'admin/web-settings')).toBe(true)
      expect(hasPermission(contentAdmin, 'admin/web-settings/articles')).toBe(true)
      expect(hasPermission(contentAdmin, 'admin/users')).toBe(false)
    })

    it('具体子权限可以访问其父模块', () => {
      expect(hasPermission(normalUser, 'admin/content')).toBe(true)
      expect(hasPermission(normalUser, 'admin')).toBe(true)
    })

    it('user 为 null 时返回 false', () => {
      expect(hasPermission(null, 'admin/content/edit')).toBe(false)
    })
  })

  describe('hasAnyPermission', () => {
    it('拥有其中一个权限时返回 true', () => {
      expect(hasAnyPermission(normalUser, 'admin/users/list', 'admin/content/edit')).toBe(true)
    })

    it('没有任何权限时返回 false', () => {
      expect(hasAnyPermission(normalUser, 'admin/users/list', 'admin/roles/list')).toBe(false)
    })

    it('通配符 * 匹配所有权限', () => {
      expect(hasAnyPermission(wildcardUser, 'admin/users/list')).toBe(true)
    })

    it('user 为 null 时返回 false', () => {
      expect(hasAnyPermission(null, 'admin/content/edit')).toBe(false)
    })
  })
})
