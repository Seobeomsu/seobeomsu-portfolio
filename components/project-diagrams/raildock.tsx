// 출처: AIVLE-08-14/raildock-server README(File 시스템·Session/CloudFront 절), file/service/FileServiceImpl.kt, file/entity/FileEntity.kt
import { Arrow, Box, Diagram, Note } from './primitives'

export function RaildockFileSystem() {
  const d = 'raildock-files'
  return (
    <Diagram
      id={d}
      height={400}
      title="레일독 파일 시스템: S3 원본 + CloudFront 고정 URL"
      desc="클라이언트, Vision AI 서버, LLM 서버가 모두 CloudFront 고정 URL로 S3의 영상·이미지·JSON을 직접 받는다. 백엔드는 업로드 때 S3에 올리고 MySQL에는 s3Key·파일 종류·크기 같은 메타데이터만 저장한다."
    >
      <Box x={8} y={16} w={108} h={44} label="클라이언트" sub={['React']} />
      <Box x={126} y={16} w={108} h={44} label="Vision AI" sub={['추론 서버']} />
      <Box x={244} y={16} w={108} h={44} label="LLM 서버" sub={['보고서·챗봇']} />
      <Arrow d={d} x1={62} y1={60} x2={110} y2={108} />
      <Arrow d={d} x1={180} y1={60} x2={180} y2={108} />
      <Arrow d={d} x1={298} y1={60} x2={250} y2={108} />
      <Box x={40} y={110} w={280} h={50} label="CloudFront" sub={['고정 URL · CDN 캐시']} tone="signal" />
      <Arrow d={d} x1={180} y1={160} x2={180} y2={198} label="캐시에 없을 때만" />
      <Box x={40} y={200} w={280} h={50} label="AWS S3" sub={['영상 · 이미지 · JSON 원본']} />
      <Arrow d={d} x1={95} y1={296} x2={95} y2={252} label="업로드" />
      <Box x={16} y={298} w={158} h={56} label="백엔드" sub={['Spring Boot · Kotlin']} />
      <Arrow d={d} x1={174} y1={326} x2={196} y2={326} />
      <Box x={198} y={298} w={146} h={56} label="MySQL" sub={['메타데이터만', '(s3Key·종류·크기)']} />
      <Note x={180} y={382} anchor="middle" tone="amber">파일 바이트는 백엔드를 거치지 않는다</Note>
    </Diagram>
  )
}

export function RaildockSameOrigin() {
  const d = 'raildock-origin'
  return (
    <Diagram
      id={d}
      height={300}
      title="세션 쿠키를 위한 CloudFront 단일 도메인 라우팅"
      desc="브라우저는 하나의 CloudFront 도메인으로만 요청한다. 경로 / 는 S3의 React 정적 파일로, /api/* 는 EC2의 Spring Boot 백엔드로 보낸다. 프런트와 백엔드가 같은 Origin이 되어 세션 쿠키가 전달된다."
    >
      <Box x={60} y={16} w={240} h={50} label="브라우저" sub={['React SPA · 세션 쿠키']} />
      <Arrow d={d} x1={180} y1={66} x2={180} y2={104} label="같은 도메인" />
      <Box x={40} y={106} w={280} h={50} label="CloudFront" sub={['Behavior로 경로 분기']} tone="signal" />
      <Arrow d={d} x1={110} y1={156} x2={90} y2={202} label="/" lx={-18} />
      <Arrow d={d} x1={250} y1={156} x2={270} y2={202} label="/api/*" lx={8} />
      <Box x={12} y={204} w={156} h={54} label="S3" sub={['React 빌드 파일']} />
      <Box x={192} y={204} w={156} h={54} label="EC2 백엔드" sub={['Spring Security 세션']} />
      <Note x={180} y={284} anchor="middle" tone="amber">같은 Origin → 쿠키 전달, CORS 우회 없음</Note>
    </Diagram>
  )
}
