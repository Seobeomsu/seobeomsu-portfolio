/** 프로젝트 상세 페이지 주소 (next.config의 trailingSlash: true 와 맞춘다). basePath는 next/link가 붙인다.
 *  클라이언트 컴포넌트가 상세 문안(data/projectDetails.ts)을 번들에 싣지 않도록 따로 둔다. */
export const detailPath = (id: string) => `/projects/${id}/`
