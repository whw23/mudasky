import type { NextConfig } from "next"
import createNextIntlPlugin from "next-intl/plugin"

const nextConfig: NextConfig = {
  // 生产环境输出纯静态文件，由 OpenResty 托管，不再需要 Node.js 运行时。
  output: "export",
  trailingSlash: true,
  productionBrowserSourceMaps: false,
  /* 允许通过 frp 等反向代理访问开发服务器 */
  allowedDevOrigins: ["*"],
}

const withNextIntl = createNextIntlPlugin("./i18n/request.ts")
export default withNextIntl(nextConfig)
