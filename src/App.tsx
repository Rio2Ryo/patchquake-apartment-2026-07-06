import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import {
  createPatchquake,
  injectWeirdNote,
  inspectRoom,
  patchRoom,
  replayWithGhosts,
  roomIds,
  summarize,
  type PatchquakeDebugApi,
  type PatchquakeState,
} from './lib/patchquake'

function seedFromUrl() {
  const params = new URLSearchParams(window.location.search)
  const raw = Number(params.get('seed'))
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 706
}

function App() {
  const [state, setState] = useState<PatchquakeState>(() => createPatchquake(seedFromUrl()))
  const [strategy, setStrategy] = useState('load-bearing-apology')
  const [note, setNote] = useState('<<script>>隣の床がこちらを覚えている')
  const stateRef = useRef(state)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    const commit = (next: PatchquakeState) => {
      stateRef.current = next
      setState(next)
      return next
    }
    const api: PatchquakeDebugApi = {
      reset: (input) => commit(createPatchquake(input?.seed ?? seedFromUrl())),
      inspect: (roomId) => commit(inspectRoom(stateRef.current, roomId)),
      patch: (roomId, nextStrategy = 'debug-rivet') => commit(patchRoom(stateRef.current, roomId, nextStrategy)),
      injectWeirdNote: (nextNote) => commit(injectWeirdNote(stateRef.current, nextNote)),
      replay: () => commit(replayWithGhosts(stateRef.current)),
      exportState: () => stateRef.current,
    }
    window.__PATCHQUAKE__ = api
    return () => {
      delete window.__PATCHQUAKE__
    }
  }, [])

  const selected = state.rooms.find((room) => room.id === state.selected) ?? state.rooms[0]
  const metrics = useMemo(() => summarize(state), [state])

  const apply = (fn: (current: PatchquakeState) => PatchquakeState) => setState((current) => fn(current))

  return (
    <main className="shell">
      <section className="hero">
        <div>
          <p className="eyebrow">PATCHQUAKE APARTMENT / seed {state.seed} / run {state.run}</p>
          <h1>修理すると隣室がずれるアパート</h1>
          <p className="lead">
            部屋の嘘を補修すると、その部屋は落ち着く。でも壁の向こうに余震が伝わり、家具・緊張・傷跡が移動する。
            Hermes用の <code>window.__PATCHQUAKE__</code> と <code>npm run scenario</code> で操作できます。
          </p>
        </div>
        <div className="score-card" aria-label="building metrics">
          <span>平均緊張 {metrics.avgTension}</span>
          <span>ずれた部屋 {metrics.displaced}</span>
          <span>傷跡 {metrics.scars}</span>
          <span>補修済み {metrics.repaired}</span>
        </div>
      </section>

      <section className="layout">
        <div className="map-panel">
          <div className="map" aria-label="apartment map">
            {state.rooms.map((room) => (
              <button
                key={room.id}
                className={`room ${room.id === selected.id ? 'selected' : ''} ${room.repaired ? 'repaired' : ''}`}
                style={{ left: `${room.x}%`, top: `${room.y}%` }}
                onClick={() => apply((current) => inspectRoom(current, room.id))}
                aria-label={`${room.name} 緊張 ${room.tension}`}
              >
                <strong>{room.name}</strong>
                <small>{room.resident}</small>
                <i>{room.tension}</i>
              </button>
            ))}
            <svg className="threads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              {state.rooms.flatMap((room) =>
                room.neighbors
                  .filter((id) => roomIds.indexOf(room.id) < roomIds.indexOf(id))
                  .map((neighborId) => {
                    const neighbor = state.rooms.find((candidate) => candidate.id === neighborId)
                    if (!neighbor) return null
                    return <line key={`${room.id}-${neighborId}`} x1={room.x} y1={room.y} x2={neighbor.x} y2={neighbor.y} />
                  }),
              )}
            </svg>
          </div>
        </div>

        <aside className="control-panel">
          <p className="eyebrow">選択中</p>
          <h2>{selected.name}</h2>
          <p><strong>住人:</strong> {selected.resident}</p>
          <p><strong>公的苦情:</strong> {state.publicRecord[selected.id]}</p>
          <p><strong>私的記憶:</strong> {state.privateRecord[selected.id]}</p>
          <p><strong>座標:</strong> {selected.x}, {selected.y} / 信頼 {selected.trust}</p>

          <label>
            パッチ戦略
            <input value={strategy} onChange={(event) => setStrategy(event.target.value)} />
          </label>
          <div className="button-row">
            <button onClick={() => apply((current) => inspectRoom(current, selected.id))}>監査</button>
            <button onClick={() => apply((current) => patchRoom(current, selected.id, strategy))}>補修して余震</button>
          </div>
          <label>
            変な入力を物理札にする
            <input value={note} onChange={(event) => setNote(event.target.value)} />
          </label>
          <div className="button-row">
            <button onClick={() => apply((current) => injectWeirdNote(current, note))}>札を貼る</button>
            <button onClick={() => apply(replayWithGhosts)}>傷跡つき二周目</button>
          </div>
          <button className="ghost" onClick={() => setState(createPatchquake(state.seed + 1))}>別seedで建て直す</button>
        </aside>
      </section>

      <section className="lower">
        <div className="scar-board">
          <h2>見える副作用</h2>
          <div className="scar-grid">
            {state.rooms.map((room) => (
              <article key={room.id}>
                <strong>{room.name}</strong>
                {room.scars.length ? (
                  <ul>{room.scars.slice(-3).map((scar, index) => <li key={`${room.id}-${index}-${scar}`}>{scar}</li>)}</ul>
                ) : <p>まだ無傷。退屈。</p>}
              </article>
            ))}
          </div>
        </div>
        <div className="log-panel">
          <h2>操作ログ</h2>
          {state.logs.slice(0, 10).map((log) => (
            <p key={log.id} className={`log ${log.kind}`}><b>#{log.turn} {log.kind}</b> {log.text}</p>
          ))}
        </div>
      </section>
    </main>
  )
}

export default App
