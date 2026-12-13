/**
 * i18n 路由配置。
 * 静态导出不运行 Next Proxy，因此所有语言都使用显式路径前缀。
 */

import { defineRouting } from "next-intl/routing"

export const routing = defineRouting({
  locales: ["zh", "en", "ja", "de"],
  defaultLocale: "zh",
  localePrefix: "always",
})
