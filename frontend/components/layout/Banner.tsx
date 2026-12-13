"use client"

/** 页面横幅：首屏只加载当前帧，下一张延迟预加载。 */

import { useEffect, useState } from "react"
import { imageSrcSet, imageUrl } from "@/lib/image"

interface BannerProps {
  title: string
  subtitle?: string
  imageIds?: string[]
  large?: boolean
  children?: React.ReactNode
}

export function Banner({ title, subtitle, imageIds = [], large = false, children }: BannerProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  const hasImages = imageIds.length > 0
  const activeId = imageIds[activeIndex] ?? imageIds[0]

  useEffect(() => {
    if (imageIds.length <= 1) return
    const timer = setInterval(() => {
      setActiveIndex((previous) => (previous + 1) % imageIds.length)
    }, 5000)
    return () => clearInterval(timer)
  }, [imageIds.length])

  useEffect(() => {
    if (imageIds.length <= 1) return
    // 当前帧已有两秒展示时间后再预热下一帧，绝不一次下载全部轮播图。
    const timer = window.setTimeout(() => {
      const nextId = imageIds[(activeIndex + 1) % imageIds.length]
      const preload = new window.Image()
      preload.srcset = imageSrcSet(nextId)
      preload.sizes = "100vw"
      preload.src = imageUrl(nextId, "banner")
    }, 2000)
    return () => window.clearTimeout(timer)
  }, [activeIndex, imageIds])

  return (
    <div
      className={`relative flex flex-col items-center justify-center overflow-hidden ${
        large ? "min-h-screen" : "min-h-[240px] pt-[100px] md:min-h-[340px]"
      }`}
    >
      {!hasImages && (
        <div className="absolute inset-0 overflow-hidden bg-[#88c8f7]">
          <div className="absolute inset-0 blur-[80px]">
            <div className="absolute h-[45%] w-[35%] rounded-full bg-[#a78bfa] animate-blob-1" style={{ top: "5%", left: "0%" }} />
            <div className="absolute h-[40%] w-[35%] rounded-full bg-[#67e8f9] animate-blob-2" style={{ top: "10%", left: "40%" }} />
            <div className="absolute h-[35%] w-[30%] rounded-full bg-[#d4fc79] animate-blob-3" style={{ top: "50%", left: "55%" }} />
            <div className="absolute h-[40%] w-[30%] rounded-full bg-[#6ee7b7] animate-blob-4" style={{ top: "40%", left: "15%" }} />
            <div className="absolute h-[35%] w-[30%] rounded-full bg-[#c4b5fd] animate-blob-5" style={{ top: "60%", left: "65%" }} />
          </div>
        </div>
      )}

      {activeId && (
        <img
          key={activeId}
          src={imageUrl(activeId, "banner")}
          srcSet={imageSrcSet(activeId)}
          sizes="100vw"
          alt=""
          aria-hidden
          className="absolute inset-0 size-full object-cover"
          loading={activeIndex === 0 ? "eager" : "lazy"}
          fetchPriority={activeIndex === 0 ? "high" : "auto"}
          decoding="async"
        />
      )}

      <div className={`absolute inset-0 ${hasImages ? "bg-black/40" : "bg-black/30"}`} />

      <div className="pointer-events-none absolute inset-0 hidden overflow-hidden md:block">
        <div className="absolute left-1/2 top-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.08]" />
        <div className="absolute left-1/2 top-1/2 h-[500px] w-[500px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.04]" />
      </div>

      <div className="relative z-10 px-4 text-center text-white">
        <h1 className={`font-bold tracking-wide ${large ? "text-2xl md:text-5xl" : "text-xl md:text-4xl"}`}>
          【{title}】
        </h1>
        {subtitle && (
          <p className="mt-2 text-xs uppercase tracking-[0.3em] text-white/70 md:mt-3 md:text-sm">
            {subtitle}
          </p>
        )}
      </div>

      {children && <div className="relative z-10 w-full px-4">{children}</div>}
    </div>
  )
}
