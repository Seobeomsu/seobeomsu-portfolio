import { render, screen, fireEvent } from '@testing-library/react'
import ProjectModal from '@/components/ui/ProjectModal'
import { projects } from '@/data/projects'

describe('ProjectModal', () => {
  const project = projects[0]
  const onClose = jest.fn()

  beforeEach(() => onClose.mockClear())

  it('프로젝트 제목을 표시한다', () => {
    render(<ProjectModal project={project} onClose={onClose} />)
    expect(screen.getByText(/별도리/)).toBeInTheDocument()
  })
  it('핵심 성과를 표시한다', () => {
    render(<ProjectModal project={project} onClose={onClose} />)
    expect(screen.getByText(/JSON/)).toBeInTheDocument()
  })
  it('닫기 버튼 클릭 시 onClose를 호출한다', () => {
    render(<ProjectModal project={project} onClose={onClose} />)
    fireEvent.click(screen.getByRole('button', { name: /닫기/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
  it('배경 클릭 시 onClose를 호출한다', () => {
    render(<ProjectModal project={project} onClose={onClose} />)
    fireEvent.click(screen.getByTestId('modal-backdrop'))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
  it('대화상자로 알려지고 제목으로 이름이 붙는다', () => {
    render(<ProjectModal project={project} onClose={onClose} />)
    expect(screen.getByRole('dialog', { name: project.title })).toHaveAttribute('aria-modal', 'true')
  })
  it('열리면 닫기 버튼에 포커스, 닫히면 원래 자리로 돌아간다', () => {
    const opener = document.createElement('button')
    document.body.appendChild(opener)
    opener.focus()
    const { unmount } = render(<ProjectModal project={project} onClose={onClose} />)
    expect(screen.getByRole('button', { name: '닫기' })).toHaveFocus()
    unmount()
    expect(opener).toHaveFocus()
    opener.remove()
  })
  it('Tab이 대화상자 안에서 돈다', () => {
    render(<ProjectModal project={project} onClose={onClose} />)
    const dialog = screen.getByRole('dialog')
    const items = dialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
    items[items.length - 1].focus()
    fireEvent.keyDown(window, { key: 'Tab' })
    expect(items[0]).toHaveFocus()
    fireEvent.keyDown(window, { key: 'Tab', shiftKey: true })
    expect(items[items.length - 1]).toHaveFocus()
  })
  it('Escape로 닫힌다', () => {
    render(<ProjectModal project={project} onClose={onClose} />)
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
