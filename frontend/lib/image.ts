/** 公开图片 URL 与响应式变体。 */

export type ImageVariant = "original" | "thumb" | "card" | "banner"

/** 根据不可变图片 ID 生成公开图片地址。 */
export function imageUrl(id: string, variant: ImageVariant = "original"): string {
  return `/api/public/images/detail?id=${encodeURIComponent(id)}&variant=${variant}`
}

/** 为已保存在配置中的图片 URL 添加变体；非图片 API URL 原样返回。 */
export function imageVariantUrl(
  url: string,
  variant: ImageVariant = "thumb",
): string {
  if (!url || !url.includes("/api/public/images/detail")) return url
  const [path, query = ""] = url.split("?", 2)
  const params = new URLSearchParams(query)
  params.set("variant", variant)
  return `${path}?${params.toString()}`
}

/** 位图响应式候选；SVG/PDF 会在后端安全回退原格式。 */
export function imageSrcSet(id: string): string {
  return [
    `${imageUrl(id, "thumb")} 480w`,
    `${imageUrl(id, "card")} 960w`,
    `${imageUrl(id, "banner")} 1920w`,
  ].join(", ")
}
