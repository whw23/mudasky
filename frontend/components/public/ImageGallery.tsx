"use client"

/** 院校图片画廊：主图使用 card，缩略图使用 thumb。 */

import { useState } from "react"
import { imageSrcSet, imageUrl } from "@/lib/image"

interface ImageGalleryProps {
  imageIds: string[]
  alt: string
}

export function ImageGallery({ imageIds, alt }: ImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0)
  if (imageIds.length === 0) return null
  const activeId = imageIds[activeIndex]

  return (
    <div className="space-y-3">
      <div className="relative aspect-video overflow-hidden rounded-lg">
        <img
          src={imageUrl(activeId, "card")}
          srcSet={imageSrcSet(activeId)}
          sizes="(max-width: 1024px) 100vw, 66vw"
          alt={`${alt} - ${activeIndex + 1}`}
          className="h-full w-full object-cover"
          decoding="async"
        />
      </div>
      {imageIds.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {imageIds.map((id, index) => (
            <button
              key={id}
              onClick={() => setActiveIndex(index)}
              className={`h-16 w-24 shrink-0 overflow-hidden rounded border-2 transition-colors ${
                index === activeIndex ? "border-primary" : "border-transparent"
              }`}
            >
              <img
                src={imageUrl(id, "thumb")}
                alt={`${alt} - ${index + 1}`}
                className="h-full w-full object-cover"
                loading="lazy"
                decoding="async"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
