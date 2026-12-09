// jest-axe는 자체 타입이 없고, @types/jest-axe는 axe-core 3.x를 끌어오므로 쓰는 만큼만 직접 선언한다.
declare module 'jest-axe' {
  import type { AxeResults, ImpactValue, RunOptions, Spec } from 'axe-core'

  export interface JestAxeConfigureOptions extends RunOptions {
    globalOptions?: Spec
    /** 이 심각도의 위반만 실패로 본다 (예: ['serious', 'critical']) */
    impactLevels?: ImpactValue[]
  }

  export type JestAxe = (html: Element | string, options?: RunOptions) => Promise<AxeResults>

  export function configureAxe(options?: JestAxeConfigureOptions): JestAxe
  export const axe: JestAxe
  export const toHaveNoViolations: {
    toHaveNoViolations(results: AxeResults): { pass: boolean; message(): string }
  }
}

declare namespace jest {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type, @typescript-eslint/no-unused-vars
  interface Matchers<R = void, T = {}> {
    toHaveNoViolations(): R
  }
}
