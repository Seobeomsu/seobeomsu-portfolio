// 출처: Seobeomsu/lucky-rabbit-campaign README(게시 전 검증 A~E), ops/graph/publish_carousel.py, ops/verify/lr_verify.py,
// ops/select/finalize.py. DM 쪽은 포트폴리오 카드에 이미 공개한 기능·안전장치 수준만 그린다
// (발송 규모·수신자 선정·간격 등 운영 세부와 에뮬레이터 제품명은 넣지 않는다).
import { Arrow, Box, Diagram, Group, Note } from './primitives'

export function LuckyRabbitPublish() {
  const d = 'lucky-publish'
  const steps: { label: string; sub: string; tone?: 'signal' | 'amber' }[] = [
    { label: '선정 · 크롭', sub: '사진 5장 · 1080 정사각 · 저장소 업로드' },
    { label: 'A 자동검사', sub: '사진 수·해상도·중복(aHash/dHash)·캡션', tone: 'signal' },
    { label: 'B 육안검사', sub: '검토 에이전트 → 반박 에이전트 (V1~V8)', tone: 'signal' },
    { label: 'C Notion 큐 등록', sub: '캡션 밑줄 이스케이프' },
    { label: 'D 저장값 재검사', sub: 'Notion에서 다시 읽어 A를 다시 실행', tone: 'signal' },
    { label: 'E 게시 전날 재확인', sub: '사진 링크 만료·교체 여부', tone: 'signal' },
    { label: 'Graph API 캐러셀 게시', sub: '직전 자동검사가 FAIL이면 멈춤', tone: 'amber' },
  ]
  const top = 14
  const h = 46
  const gap = 16
  return (
    <Diagram
      id={d}
      height={top + steps.length * (h + gap) + 14}
      title="행운토끼 게시 흐름: 게시 전 5단계 검증"
      desc="사진 선정과 크롭 뒤 A 자동검사, B 육안검사(검토 뒤 반박 검증), C Notion 큐 등록, D 저장값 재검사, E 게시 전날 재확인을 거쳐 Instagram Graph API로 캐러셀을 게시한다. 게시 직전에도 자동검사를 다시 돌려 실패하면 멈춘다."
    >
      {steps.map((s, i) => {
        const y = top + i * (h + gap)
        return (
          <g key={s.label}>
            <Box x={20} y={y} w={320} h={h} label={s.label} sub={[s.sub]} tone={s.tone} />
            {i < steps.length - 1 && <Arrow d={d} x1={180} y1={y + h} x2={180} y2={y + h + gap - 2} />}
          </g>
        )
      })}
    </Diagram>
  )
}

export function LuckyRabbitDmSafety() {
  const d = 'lucky-dm'
  return (
    <Diagram
      id={d}
      height={470}
      title="DM 자동화 안전장치: 지켜보지 않아도 잘못 보내지 않기"
      desc="실제 발송은 승인된 커밋과 변경 없는 작업 트리에서만 시작한다(모의 실행 모드는 별도). 한 건마다 발송 기록과 기존 대화를 확인해 중복이면 건너뛰고, 하루 상한을 발송 기록으로 계산하며, 입력된 문구가 맞을 때만 전송한 뒤 화면을 다시 읽어 확인된 건만 성공으로 센다. 감시 쪽은 GPU 과열, 감시 기록 끊김, 연속 실패, 차단 안내를 보면 멈추고 멈춤 표시를 남긴다."
    >
      <Box x={20} y={14} w={320} h={48} label="시작 조건" sub={['승인된 커밋 · 변경 없는 작업 트리 (모의 실행 별도)']} tone="signal" />
      <Arrow d={d} x1={180} y1={62} x2={180} y2={80} />
      <Group x={10} y={82} w={340} h={250} label="한 건마다" />
      <Box x={24} y={102} w={312} h={44} label="중복 확인" sub={['발송 기록 + 대화창에 이전 메시지가 있으면 건너뜀']} />
      <Arrow d={d} x1={180} y1={146} x2={180} y2={162} />
      <Box x={24} y={164} w={312} h={44} label="하루 상한" sub={['발송 기록으로 계산 → 다시 실행해도 넘지 않음']} />
      <Arrow d={d} x1={180} y1={208} x2={180} y2={224} />
      <Box x={24} y={226} w={312} h={44} label="문구 확인 뒤 전송" sub={['입력된 문구가 맞을 때만 보냄']} />
      <Arrow d={d} x1={180} y1={270} x2={180} y2={284} />
      <Box x={24} y={286} w={312} h={40} label="화면 다시 읽어 확인" sub={['확인 안 되면 성공으로 치지 않음']} tone="signal" />
      <Arrow d={d} x1={180} y1={366} x2={180} y2={334} dashed label="이상 징후" />
      <Box
        x={20}
        y={368}
        w={320}
        h={66}
        label="자동 중단 + 멈춤 표시"
        sub={['GPU 과열·속도 제한 · 감시 기록 끊김', '연속 실패 · 차단 안내']}
        tone="amber"
      />
      <Note x={180} y={454} anchor="middle">사람이 확인하기 전에는 다시 돌지 않는다</Note>
    </Diagram>
  )
}
