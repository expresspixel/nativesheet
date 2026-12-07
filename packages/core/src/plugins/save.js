const storage = () => {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null
  }
}

/**
 * Saving, with no code:
 *
 *   saveUrl: '/api/sheet'   POST { data, changes } as JSON after each edit (debounced)
 *   saveMode: 'auto' | 'manual'   manual = only grid.save(), Ctrl/Cmd+S or a button
 *   saveDelay: 800          ms to wait after the last edit in auto mode
 *   saveMethod: 'POST'      or 'PUT', 'PATCH'
 *   saveHeaders: {}         extra headers, e.g. { Authorization: 'Bearer ...' }
 *   saveSend: 'both' | 'data' | 'changes'   what goes in the body
 *   onSave: (payload) => Promise | void     your own save function instead of a URL
 *   persist: 'my-key'       also keep the data in this browser (localStorage) and restore it on load
 *
 * Adds grid.save(), grid.isDirty(), grid.clearPersisted().
 * Events: 'saving' (payload), 'saved' (payload, response), 'saveError' (error, payload).
 */
export const save = {
  name: 'save',
  defaultEnabled: true,
  install(grid) {
    const o = grid.opts
    let pending = new Map() // "row:col" -> change
    let structural = false
    let timer
    let persistTimer
    let inflight = null

    // Restore from the browser first, so edits made earlier come back.
    if (o.persist) {
      try {
        const saved = storage()?.getItem('nativesheet:' + o.persist)
        if (saved) grid.update({ data: JSON.parse(saved) })
      } catch {
        /* storage blocked or corrupt: start from the given data */
      }
    }

    const hasTarget = () => !!(o.saveUrl || o.onSave)

    const payload = () => {
      const send = o.saveSend || 'both'
      const body = {}
      if (send !== 'changes') body.data = grid.data
      if (send !== 'data') body.changes = [...pending.values()]
      if (structural && send === 'changes') body.data = grid.data
      return body
    }

    /** Send pending edits now. Resolves to true when saved (or nothing to save). */
    grid.save = async (force = false) => {
      clearTimeout(timer)
      if (!hasTarget()) return true
      if (!force && !pending.size && !structural) return true
      if (inflight) await inflight.catch(() => {})
      const body = payload()
      const sent = pending
      const sentStructural = structural
      pending = new Map()
      structural = false
      grid.emit('saving', body)
      inflight = (async () => {
        if (o.onSave) return await o.onSave(body, grid)
        const res = await fetch(o.saveUrl, {
          method: o.saveMethod || 'POST',
          headers: { 'Content-Type': 'application/json', ...o.saveHeaders },
          body: JSON.stringify(body),
        })
        if (!res.ok) throw new Error(`Save failed: ${res.status} ${res.statusText}`)
        const type = res.headers.get('content-type') || ''
        return type.includes('json') ? res.json() : res.text()
      })()
      try {
        const response = await inflight
        grid.emit('saved', body, response)
        return true
      } catch (err) {
        // Put the unsent edits back (newer edits to the same cell win).
        for (const [k, ch] of sent) if (!pending.has(k)) pending.set(k, ch)
        structural ||= sentStructural
        grid.emit('saveError', err, body)
        return false
      } finally {
        inflight = null
      }
    }

    grid.isDirty = () => pending.size > 0 || structural
    grid.clearPersisted = () => storage()?.removeItem('nativesheet:' + o.persist)

    const schedule = () => {
      if (o.persist) {
        clearTimeout(persistTimer)
        persistTimer = setTimeout(() => {
          try {
            storage()?.setItem('nativesheet:' + o.persist, JSON.stringify(grid.data))
          } catch {
            /* quota or blocked storage */
          }
        }, 300)
      }
      if (hasTarget() && (o.saveMode || 'auto') === 'auto') {
        clearTimeout(timer)
        timer = setTimeout(() => grid.save(), o.saveDelay ?? 800)
      }
    }

    const beforeUnload = (e) => {
      if (hasTarget() && grid.isDirty()) {
        grid.save()
        e.preventDefault()
      }
    }
    globalThis.addEventListener?.('beforeunload', beforeUnload)

    const offs = [
      grid.on('change', (changes) => {
        for (const ch of changes) {
          const k = ch.row + ':' + ch.col
          const prev = pending.get(k)
          pending.set(k, { row: ch.row, col: ch.col, key: grid.columns[ch.col]?.key, old: prev ? prev.old : ch.old, value: ch.value })
        }
        schedule()
      }),
      grid.on('rows', () => {
        structural = true
        schedule()
      }),
      grid.on('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
          e.preventDefault()
          grid.save(true)
        }
      }),
    ]
    return () => {
      offs.forEach((off) => off())
      clearTimeout(timer)
      clearTimeout(persistTimer)
      globalThis.removeEventListener?.('beforeunload', beforeUnload)
      for (const k of ['save', 'isDirty', 'clearPersisted']) delete grid[k]
    }
  },
}
