'use client'
import { MotionConfig } from 'framer-motion'
import type { ReactNode } from 'react'

/** 운영체제의 '움직임 줄이기' 설정을 따르면 framer-motion 이동·크기 애니메이션을 끈다 */
export default function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
