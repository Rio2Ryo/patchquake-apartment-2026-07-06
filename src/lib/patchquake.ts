export type RoomId = 'lobby' | 'kitchen' | 'archive' | 'nursery' | 'elevator' | 'roof' | 'laundry' | 'shrine' | 'basement'

export type Room = {
  id: RoomId
  name: string
  resident: string
  complaint: string
  secret: string
  x: number
  y: number
  baseX: number
  baseY: number
  tension: number
  trust: number
  repaired: boolean
  scars: string[]
  neighbors: RoomId[]
}

export type LogEntry = {
  id: string
  turn: number
  kind: 'inspect' | 'patch' | 'ripple' | 'weird' | 'replay' | 'system'
  text: string
}

export type PatchquakeState = {
  seed: number
  run: number
  turn: number
  selected: RoomId
  note: string
  rooms: Room[]
  logs: LogEntry[]
  publicRecord: Record<RoomId, string>
  privateRecord: Record<RoomId, string>
}

export type PatchquakeDebugApi = {
  reset: (input?: { seed?: number }) => PatchquakeState
  inspect: (roomId: RoomId) => PatchquakeState
  patch: (roomId: RoomId, strategy?: string) => PatchquakeState
  injectWeirdNote: (note: string) => PatchquakeState
  replay: () => PatchquakeState
  exportState: () => PatchquakeState
}

const ids: RoomId[] = ['lobby', 'kitchen', 'archive', 'nursery', 'elevator', 'roof', 'laundry', 'shrine', 'basement']

const layouts: Array<Omit<Room, 'tension' | 'trust' | 'repaired' | 'scars'>> = [
  { id: 'lobby', name: '玄関ホール', resident: '鍵束係ミナ', complaint: '誰かが毎朝、足跡を逆向きに貼り直す', secret: '本当はミナが迷子を隠している', x: 12, y: 14, baseX: 12, baseY: 14, neighbors: ['kitchen', 'elevator'] },
  { id: 'kitchen', name: '台所', resident: '鍋番ノエ', complaint: 'スープが隣室の噂で煮立つ', secret: '火元は記録棚の嘘で強くなる', x: 38, y: 14, baseX: 38, baseY: 14, neighbors: ['lobby', 'archive', 'nursery'] },
  { id: 'archive', name: '記録棚', resident: '紙魚シロ', complaint: '正しい日付だけが床下へ沈む', secret: '公的記録を一行ずつ食べている', x: 66, y: 14, baseX: 66, baseY: 14, neighbors: ['kitchen', 'roof'] },
  { id: 'nursery', name: '巣箱部屋', resident: '小鳥たち', complaint: '修理音を聞くと巣が左へ逃げる', secret: '昨日の傷跡を卵にしている', x: 24, y: 45, baseX: 24, baseY: 45, neighbors: ['kitchen', 'elevator', 'laundry'] },
  { id: 'elevator', name: '告白エレベーター', resident: '昇降機ユリ', complaint: '押してない階で謝罪が降りる', secret: '全室の秘密を階数で覚えている', x: 50, y: 45, baseX: 50, baseY: 45, neighbors: ['lobby', 'nursery', 'roof', 'shrine'] },
  { id: 'roof', name: '屋上温室', resident: '雨師オキ', complaint: '植物が住人の言い訳だけを吸う', secret: '雨は記録棚から盗んだインク', x: 76, y: 45, baseX: 76, baseY: 45, neighbors: ['archive', 'elevator', 'basement'] },
  { id: 'laundry', name: '洗濯洞', resident: 'タオル管理者', complaint: '洗った記憶ほど濃い染みになる', secret: '濡れた札に変な入力を保存する', x: 16, y: 76, baseX: 16, baseY: 76, neighbors: ['nursery', 'shrine'] },
  { id: 'shrine', name: '室内神社', resident: '鈴のない巫女', complaint: '祈るほど廊下が曲がる', secret: '建物の地図を毎晩少しずらす', x: 48, y: 76, baseX: 48, baseY: 76, neighbors: ['elevator', 'laundry', 'basement'] },
  { id: 'basement', name: '地下反響室', resident: '反省係ログ', complaint: 'パッチの副作用だけが声になる', secret: '全員の失敗ログを温存している', x: 80, y: 76, baseX: 80, baseY: 76, neighbors: ['roof', 'shrine'] },
]

function rng(seed: number) {
  let value = seed >>> 0
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0
    return value / 4294967296
  }
}

function clamp(n: number, min = 0, max = 100) {
  return Math.max(min, Math.min(max, Math.round(n)))
}

export function sanitizeNote(note: string) {
  return note.replace(/[<>]/g, '⌞').slice(0, 120)
}

function logId(kind: LogEntry['kind'], turn: number, roomId?: string) {
  return `${turn}-${kind}-${roomId ?? 'house'}-${Math.abs((turn * 31 + (roomId?.length ?? 7) * 17) % 997)}`
}

export function createPatchquake(seed = 706): PatchquakeState {
  const random = rng(seed)
  const rooms = layouts.map((room) => {
    const tension = clamp(42 + random() * 48)
    const trust = clamp(82 - tension / 2 + random() * 14)
    return { ...room, tension, trust, repaired: false, scars: [] }
  })
  return {
    seed,
    run: 1,
    turn: 0,
    selected: 'elevator',
    note: '',
    rooms,
    publicRecord: Object.fromEntries(rooms.map((room) => [room.id, room.complaint])) as Record<RoomId, string>,
    privateRecord: Object.fromEntries(rooms.map((room) => [room.id, room.secret])) as Record<RoomId, string>,
    logs: [
      { id: '0-system-house-119', turn: 0, kind: 'system', text: `seed ${seed}: 廊下の固定ピンを外しました。修理は隣室へ伝播します。` },
    ],
  }
}

export function inspectRoom(state: PatchquakeState, roomId: RoomId): PatchquakeState {
  const room = state.rooms.find((candidate) => candidate.id === roomId)
  if (!room) return state
  const turn = state.turn + 1
  const mismatch = state.publicRecord[roomId] !== state.privateRecord[roomId]
  return {
    ...state,
    turn,
    selected: roomId,
    logs: [
      { id: logId('inspect', turn, roomId), turn, kind: 'inspect', text: `${room.name}: 公的記録「${state.publicRecord[roomId]}」 / 私的記憶「${state.privateRecord[roomId]}」 ${mismatch ? '矛盾あり' : '一致'}` },
      ...state.logs,
    ],
  }
}

export function patchRoom(state: PatchquakeState, roomId: RoomId, strategy = 'quiet-brace'): PatchquakeState {
  const target = state.rooms.find((room) => room.id === roomId)
  if (!target) return state
  const turn = state.turn + 1
  const repairedScar = `${strategy}: ${target.resident}の床に銅色の縫い目`
  const rooms = state.rooms.map((room) => {
    if (room.id === roomId) {
      return {
        ...room,
        repaired: true,
        tension: clamp(room.tension - 34),
        trust: clamp(room.trust + 18),
        x: clamp(room.x + 1, 6, 90),
        y: clamp(room.y - 1, 8, 88),
        scars: [...room.scars, repairedScar],
      }
    }
    if (target.neighbors.includes(room.id)) {
      const push = strategy.length % 2 === 0 ? 4 : -4
      return {
        ...room,
        tension: clamp(room.tension + 13),
        trust: clamp(room.trust - 7),
        x: clamp(room.x + push, 6, 90),
        y: clamp(room.y + (room.id.length % 2 === 0 ? 3 : -3), 8, 88),
        scars: [...room.scars, `${target.name}修理の余震: 家具が${Math.abs(push)}歩ずれた`],
      }
    }
    return room
  })
  const privateRecord = { ...state.privateRecord, [roomId]: state.publicRecord[roomId] }
  const rippleText = target.neighbors.map((id) => rooms.find((room) => room.id === id)?.name).filter(Boolean).join(' / ')
  return {
    ...state,
    turn,
    selected: roomId,
    rooms,
    privateRecord,
    logs: [
      { id: logId('patch', turn, roomId), turn, kind: 'patch', text: `${target.name}を${strategy}で補修。矛盾は閉じたが、傷跡「${repairedScar}」が残った。` },
      { id: logId('ripple', turn, roomId), turn, kind: 'ripple', text: `余震が隣室へ伝播: ${rippleText} の座標と緊張が変化。` },
      ...state.logs,
    ],
  }
}

export function injectWeirdNote(state: PatchquakeState, rawNote: string): PatchquakeState {
  const turn = state.turn + 1
  const note = sanitizeNote(rawNote || '無言の札')
  const roomId = state.selected
  const rooms = state.rooms.map((room) => room.id === roomId ? { ...room, scars: [...room.scars, `濡れ札: ${note}`], tension: clamp(room.tension + 9) } : room)
  return {
    ...state,
    turn,
    note,
    rooms,
    logs: [
      { id: logId('weird', turn, roomId), turn, kind: 'weird', text: `変な入力を危険なHTMLではなく物理札として保存: ${note}` },
      ...state.logs,
    ],
  }
}

export function replayWithGhosts(state: PatchquakeState): PatchquakeState {
  const turn = state.turn + 1
  const rooms = state.rooms.map((room) => ({
    ...room,
    repaired: false,
    tension: clamp(room.tension + (room.scars.length ? 5 : -3)),
    trust: clamp(room.trust - (room.scars.length ? 2 : 0)),
    x: clamp(room.baseX + room.scars.length * 2, 6, 90),
    y: clamp(room.baseY + room.scars.length * -2, 8, 88),
    scars: room.scars.length ? [...room.scars, `run ${state.run + 1}の幽霊家具`] : room.scars,
  }))
  return {
    ...state,
    run: state.run + 1,
    turn,
    rooms,
    logs: [
      { id: logId('replay', turn), turn, kind: 'replay', text: `二周目開始。傷跡のある部屋だけ座標がずれ、幽霊家具として残留。` },
      ...state.logs,
    ],
  }
}

export function summarize(state: PatchquakeState) {
  const repaired = state.rooms.filter((room) => room.repaired).length
  const scars = state.rooms.reduce((sum, room) => sum + room.scars.length, 0)
  const avgTension = clamp(state.rooms.reduce((sum, room) => sum + room.tension, 0) / state.rooms.length)
  const displaced = state.rooms.filter((room) => room.x !== room.baseX || room.y !== room.baseY).length
  return { repaired, scars, avgTension, displaced, run: state.run, turn: state.turn }
}

export const roomIds = ids
