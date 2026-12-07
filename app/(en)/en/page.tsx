import HomePage from '@/components/HomePage'

// English page. Text comes from data/en/* and has not been reviewed by the site owner yet.
// Unless built with NEXT_PUBLIC_ENABLE_EN=1 it is noindex and linked from nowhere (lib/site.ts enEnabled).
export default function HomeEn() {
  return <HomePage locale="en" />
}
