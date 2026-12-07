'use client'

/** 브라우저 인쇄 창을 연다. 대상을 'PDF로 저장'으로 고르면 PDF가 된다. */
export default function PrintButton({ className }: { className?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      PDF로 저장(인쇄)
    </button>
  )
}
