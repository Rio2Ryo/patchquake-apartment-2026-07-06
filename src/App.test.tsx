import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('App', () => {
  it('renders the apartment and reacts to patching', async () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: /修理すると隣室がずれるアパート/ })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: '補修して余震' }))
    expect(screen.getByText(/余震が隣室へ伝播/)).toBeInTheDocument()
  })
})
