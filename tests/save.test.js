import { describe, it, expect, vi, afterEach } from 'vitest'
import { createSheet } from '@nativesheet/core'
import '@nativesheet/element'

const mount = (opts) => createSheet(document.body.appendChild(document.createElement('div')), opts)
afterEach(() => vi.useRealTimers())

describe('save', () => {
  it('auto-saves to saveUrl after edits, debounced', async () => {
    vi.useFakeTimers()
    const fetch = vi.fn(async () => new Response('{"ok":true}', { headers: { 'content-type': 'application/json' } }))
    vi.stubGlobal('fetch', fetch)
    const g = mount({ data: [[1, 2]], saveUrl: '/api/sheet' })
    const saved = vi.fn()
    g.on('saved', saved)
    g.setCell(0, 0, 5, 'edit')
    g.setCell(0, 0, 6, 'edit')
    g.setCell(0, 1, 7, 'edit')
    expect(g.isDirty()).toBe(true)
    await vi.advanceTimersByTimeAsync(900)
    expect(fetch).toHaveBeenCalledTimes(1)
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe('/api/sheet')
    expect(init.method).toBe('POST')
    const body = JSON.parse(init.body)
    expect(body.data).toEqual([[6, 7]])
    expect(body.changes).toEqual([{ row: 0, col: 0, key: 0, old: 1, value: 6 }, { row: 0, col: 1, key: 1, old: 2, value: 7 }])
    expect(saved).toHaveBeenCalledWith(body, { ok: true })
    expect(g.isDirty()).toBe(false)
    vi.unstubAllGlobals()
  })

  it('manual mode waits for save() and keeps edits after a failure', async () => {
    const fetch = vi.fn(async () => new Response('nope', { status: 500 }))
    vi.stubGlobal('fetch', fetch)
    const g = mount({ data: [[1]], saveUrl: '/x', saveMode: 'manual', saveSend: 'changes' })
    const err = vi.fn()
    g.on('saveError', err)
    g.setCell(0, 0, 2, 'edit')
    await new Promise((r) => setTimeout(r, 900))
    expect(fetch).not.toHaveBeenCalled()
    expect(await g.save()).toBe(false)
    expect(err).toHaveBeenCalled()
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ changes: [{ row: 0, col: 0, key: 0, old: 1, value: 2 }] })
    expect(g.isDirty()).toBe(true)
    fetch.mockImplementation(async () => new Response(''))
    expect(await g.save()).toBe(true)
    expect(g.isDirty()).toBe(false)
    vi.unstubAllGlobals()
  })

  it('calls onSave instead of fetch, and Ctrl+S saves', async () => {
    const onSave = vi.fn()
    const g = mount({ data: [{ a: 1 }], onSave, saveMode: 'manual' })
    g.setCell(0, 0, 3, 'edit')
    g.select(0, 0)
    g.input.dispatchEvent(new KeyboardEvent('keydown', { key: 's', ctrlKey: true }))
    await Promise.resolve()
    await Promise.resolve()
    expect(onSave).toHaveBeenCalledWith({ data: [{ a: 3 }], changes: [{ row: 0, col: 0, key: 'a', old: 1, value: 3 }] }, g)
  })

  it('persists to localStorage and restores', async () => {
    vi.useFakeTimers()
    localStorage.clear()
    const g = mount({ data: [[1, '=A1*2']], persist: 'demo' })
    g.setCell(0, 0, 10, 'edit')
    await vi.advanceTimersByTimeAsync(400)
    const again = mount({ data: [[1, '=A1*2']], persist: 'demo' })
    expect(again.getValue(0, 1)).toBe(20)
    again.clearPersisted()
    expect(localStorage.getItem('nativesheet:demo')).toBe(null)
  })

  it('works from HTML attributes', async () => {
    const fetch = vi.fn(async () => new Response(''))
    vi.stubGlobal('fetch', fetch)
    document.body.innerHTML = `<native-sheet save-url="/save" save-mode="manual" data='[[1]]'></native-sheet>`
    const el = document.querySelector('native-sheet')
    await new Promise((r) => el.addEventListener('ready', r))
    const saved = vi.fn()
    el.addEventListener('saved', saved)
    el.grid.setCell(0, 0, 9, 'edit')
    await el.save()
    expect(fetch.mock.calls[0][0]).toBe('/save')
    expect(saved).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
})
