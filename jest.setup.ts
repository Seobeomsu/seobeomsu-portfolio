import '@testing-library/jest-dom'

// 화면 테스트는 미리보기 빌드처럼 주소의 ?proto= 로 시안을 켠다(lib/protoFlags.ts protoOverrideAllowed).
// 배포 빌드(?proto= 무시)는 __tests__/lib/protoFlags.test.ts가 이 값을 지우고 따로 본다.
process.env.NEXT_PUBLIC_ALLOW_PROTO = '1'
