import { createPatchquake, injectWeirdNote, inspectRoom, patchRoom, replayWithGhosts, summarize, type RoomId } from '../src/lib/patchquake'

const args = new Map<string, string>()
for (const arg of process.argv.slice(2)) {
  const [key, ...valueParts] = arg.replace(/^--/, '').split('=')
  args.set(key, valueParts.join('=') || 'true')
}

const seed = Number(args.get('seed') ?? 706)
const room = (args.get('room') ?? 'elevator') as RoomId
const strategy = args.get('strategy') ?? 'load-bearing-apology'
const note = args.get('note') ?? '<<script>>天井が昨日の修理を真似している'

let state = createPatchquake(seed)
state = inspectRoom(state, room)
state = patchRoom(state, room, strategy)
state = injectWeirdNote(state, note)
state = replayWithGhosts(state)

const result = {
  summary: summarize(state),
  selected: state.selected,
  latestLogs: state.logs.slice(0, 5).map((log) => log.text),
  displacedRooms: state.rooms.filter((candidate) => candidate.x !== candidate.baseX || candidate.y !== candidate.baseY).map((candidate) => ({
    id: candidate.id,
    name: candidate.name,
    x: candidate.x,
    y: candidate.y,
    scars: candidate.scars.length,
  })),
  sanitizedNote: state.note,
}

console.log(JSON.stringify(result, null, 2))
