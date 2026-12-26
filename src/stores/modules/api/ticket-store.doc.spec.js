import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import api from '@/axios/axios-helper.js'
import { useTicketStore } from './ticket-store.js'

vi.mock('@/axios/axios-helper.js', () => ({ default: { jewelry: { post: vi.fn() } } }))

describe('ticket store documents', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    api.jewelry.post.mockReset()
  })

  it('optional calls are silent and return null when the API fails', async () => {
    api.jewelry.post.mockRejectedValue(new Error('404'))
    const store = useTicketStore()
    expect(await store.fetchDocs(1)).toBeNull()
    expect(await store.fetchBacklinks(1)).toBeNull()
    expect(await store.fetchTicketSummaries(['TK202612180099'])).toBeNull()
    expect(await store.fetchDocViewLink(5)).toBeNull()
    expect(api.jewelry.post).toHaveBeenCalledWith('Ticket/Docs', { ticketId: 1 }, { skipError: true, skipLoading: true })
  })

  it('returns lists and the view url', async () => {
    const store = useTicketStore()
    api.jewelry.post.mockResolvedValueOnce([{ id: 1 }])
    expect(await store.fetchDocs(1)).toEqual([{ id: 1 }])
    api.jewelry.post.mockResolvedValueOnce({ url: 'https://api.test/x' })
    expect(await store.fetchDocViewLink(1)).toBe('https://api.test/x')
  })
})
