import { HomeBanner } from "@/components/home/HomeBanner"
import { PageBlocksRenderer } from "@/components/blocks/PageBlocksRenderer"

/** 官网首页。Block 数据由客户端 ConfigContext 获取。 */
export default function HomePage() {
  return (
    <>
      <HomeBanner />
      <PageBlocksRenderer pageSlug="home" />
    </>
  )
}
