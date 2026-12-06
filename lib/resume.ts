import type { Project } from '@/data/projects'
import { GITHUB_URL } from '@/lib/site'

// \p{...}는 ES2018 문법이라(tsconfig target ES2017) 생성자로 만든다
const LEADING_EMOJI = new RegExp('^[\\p{Extended_Pictographic}\\uFE0F\\u200D]+\\s*', 'u')

/** 인쇄용 제목: 앞의 이모지(⭐ 🚂 …)를 뗀다 */
export function plainTitle(title: string): string {
  return title.replace(LEADING_EMOJI, '')
}

/** https:// 와 끝 슬래시를 뗀 짧은 주소 (인쇄물에 글자로 적는 용도) */
export function shortUrl(url: string): string {
  return url.replace(/^https?:\/\//, '').replace(/\/$/, '')
}

/**
 * 이력서에 적을 프로젝트 링크: 운영 주소·소셜 링크, 그리고 프로필이 아닌 저장소 주소.
 * (비공개 저장소는 githubUrl이 프로필 주소라 빼고, 프로필은 연락처에 이미 있다)
 */
export function resumeLinks(project: Project): string[] {
  const urls: string[] = []
  if (project.links?.length) urls.push(...project.links.map((l) => l.url))
  else if (project.liveUrl) urls.push(project.liveUrl)
  if (project.githubUrl && project.githubUrl !== GITHUB_URL) urls.push(project.githubUrl)
  return urls.map(shortUrl)
}
