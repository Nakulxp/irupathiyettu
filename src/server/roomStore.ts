import {
  applyAction,
  AuthoritativeState,
  chooseBotAction,
  createInitialState,
  FilteredSeatView,
  GameActionPayload,
  getSeatView,
  RulesConfig,
  Seat,
  SEATS,
} from '@/engine';

export interface RoomRecord {
  roomId: string;
  hostSeat: Seat;
  state: AuthoritativeState;
  seatTokens: Partial<Record<Seat, string>>;
  createdAt: number;
  updatedAt: number;
}

declare global {
  var __irupathiyettuRooms: Map<string, RoomRecord> | undefined;
}

function getStore(): Map<string, RoomRecord> {
  if (!globalThis.__irupathiyettuRooms) {
    globalThis.__irupathiyettuRooms = new Map<string, RoomRecord>();
  }
  return globalThis.__irupathiyettuRooms;
}

const ROOM_WORDS = ['THURU', 'CHAYA', 'KASAVU', 'VALLAM', 'POLI', 'KIDU', 'KOCHI', 'MUNNAR'];

function generateRoomId(store: Map<string, RoomRecord>): string {
  for (let i = 0; i < 20; i++) {
    const prefix = ROOM_WORDS[Math.floor(Math.random() * ROOM_WORDS.length)];
    const digits = Math.floor(10 + Math.random() * 90);
    const id = `${prefix}-${digits}`;
    if (!store.has(id)) return id;
  }
  return `ROOM-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;
}

function generateToken(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function pruneOldRooms(store: Map<string, RoomRecord>) {
  const cutoff = Date.now() - 1000 * 60 * 60 * 6; // 6 hours
  for (const [key, room] of store.entries()) {
    if (room.updatedAt < cutoff) {
      store.delete(key);
    }
  }
}

export function createRoom(params: {
  playerName: string;
  config?: Partial<RulesConfig>;
  fillBots?: boolean;
}): { roomId: string; seat: Seat; seatToken: string; view: FilteredSeatView } {
  const store = getStore();
  pruneOldRooms(store);

  const roomId = generateRoomId(store);
  const fillBots = params.fillBots ?? false;
  const state = createInitialState({
    roomId,
    config: params.config,
    seatNames: {
      A: params.playerName.trim() || 'Player A',
      B: fillBots ? 'Ravi (Bot)' : 'Open Seat B',
      C: fillBots ? 'Meera (Bot)' : 'Open Seat C',
      D: fillBots ? 'Arjun (Bot)' : 'Open Seat D',
    },
    seatBots: {
      A: false,
      B: fillBots,
      C: fillBots,
      D: fillBots,
    },
  });
  state.seatReady.A = true;

  const token = generateToken();
  const record: RoomRecord = {
    roomId,
    hostSeat: 'A',
    state,
    seatTokens: { A: token },
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };

  store.set(roomId, record);
  return {
    roomId,
    seat: 'A',
    seatToken: token,
    view: getSeatView(state, 'A'),
  };
}

export function joinRoom(params: {
  roomId: string;
  playerName: string;
  preferredSeat?: Seat;
  existingToken?: string;
}): { seat: Seat; seatToken: string; view: FilteredSeatView } | { error: string } {
  const store = getStore();
  const room = store.get(params.roomId.toUpperCase());
  if (!room) {
    return { error: 'Room not found. Check the room code or create a new table.' };
  }

  // Reconnect existing token if valid
  if (params.existingToken) {
    for (const s of SEATS) {
      if (room.seatTokens[s] === params.existingToken) {
        room.updatedAt = Date.now();
        return {
          seat: s,
          seatToken: params.existingToken,
          view: getSeatView(room.state, s),
        };
      }
    }
  }

  // Find open human seat (or replace a bot seat while WAITING)
  const candidates: Seat[] = params.preferredSeat
    ? [params.preferredSeat, ...SEATS.filter((s) => s !== params.preferredSeat)]
    : [...SEATS];

  let chosenSeat: Seat | null = null;
  for (const s of candidates) {
    if (!room.seatTokens[s] && !room.state.seatBots[s]) {
      chosenSeat = s;
      break;
    }
  }
  if (!chosenSeat && room.state.phase === 'WAITING') {
    for (const s of candidates) {
      if (!room.seatTokens[s] && room.state.seatBots[s]) {
        chosenSeat = s;
        break;
      }
    }
  }

  if (!chosenSeat) {
    return { error: 'All four seats in this room are already claimed.' };
  }

  const token = generateToken();
  room.seatTokens[chosenSeat] = token;
  const res = applyAction(room.state, {
    roomId: room.roomId,
    actionId: `join-${chosenSeat}-${Date.now()}`,
    seat: chosenSeat,
    payload: {
      type: 'JOIN_SEAT',
      name: params.playerName.trim() || `Player ${chosenSeat}`,
      isBot: false,
    },
  });
  room.state = res.state;
  room.updatedAt = Date.now();

  return {
    seat: chosenSeat,
    seatToken: token,
    view: getSeatView(room.state, chosenSeat),
  };
}

export function getRoomSnapshot(
  roomId: string,
  seatToken: string
): { seat: Seat; view: FilteredSeatView; occupiedSeats: Record<Seat, boolean> } | { error: string } {
  const store = getStore();
  const room = store.get(roomId.toUpperCase());
  if (!room) return { error: 'Room not found' };

  const seat = SEATS.find((s) => room.seatTokens[s] === seatToken);
  if (!seat) return { error: 'Unauthorized seat token' };

  // Advance at most one bot step per poll if it's currently a bot's turn so online games with bots flow naturally
  advanceSingleBotTurnIfDue(room);

  const occupiedSeats: Record<Seat, boolean> = {
    A: Boolean(room.seatTokens.A || room.state.seatBots.A),
    B: Boolean(room.seatTokens.B || room.state.seatBots.B),
    C: Boolean(room.seatTokens.C || room.state.seatBots.C),
    D: Boolean(room.seatTokens.D || room.state.seatBots.D),
  };

  return {
    seat,
    view: getSeatView(room.state, seat),
    occupiedSeats,
  };
}

let lastBotStepMap = new Map<string, number>();

function advanceSingleBotTurnIfDue(room: RoomRecord) {
  const turn = room.state.currentTurn;
  if (!turn || !room.state.seatBots[turn]) return;
  const now = Date.now();
  const last = lastBotStepMap.get(room.roomId) ?? 0;
  if (now - last < 950) return;

  const botPayload = chooseBotAction(room.state, turn);
  if (!botPayload) return;

  const res = applyAction(room.state, {
    roomId: room.roomId,
    actionId: `bot-${room.state.version}-${turn}`,
    seat: turn,
    payload: botPayload,
  });
  if (res.receipt.ok) {
    room.state = res.state;
    room.updatedAt = now;
    lastBotStepMap.set(room.roomId, now);
  }
}

export function submitRoomAction(params: {
  roomId: string;
  seatToken: string;
  actionId: string;
  expectedVersion?: number;
  payload: GameActionPayload | { type: 'FILL_OPEN_SEATS_WITH_BOTS' };
}): { ok: boolean; error?: string; view?: FilteredSeatView } {
  const store = getStore();
  const room = store.get(params.roomId.toUpperCase());
  if (!room) return { ok: false, error: 'Room not found' };

  const seat = SEATS.find((s) => room.seatTokens[s] === params.seatToken);
  if (!seat) return { ok: false, error: 'Unauthorized seat session' };

  if (params.payload.type === 'FILL_OPEN_SEATS_WITH_BOTS') {
    if (room.state.phase !== 'WAITING') {
      return { ok: false, error: 'Match already in progress' };
    }
    const botNames: Record<Seat, string> = {
      A: 'Kuttan (Bot)',
      B: 'Ravi (Bot)',
      C: 'Meera (Bot)',
      D: 'Arjun (Bot)',
    };
    for (const s of SEATS) {
      if (!room.seatTokens[s]) {
        const res = applyAction(room.state, {
          roomId: room.roomId,
          actionId: `fill-bot-${s}-${Date.now()}`,
          seat: s,
          payload: { type: 'JOIN_SEAT', name: botNames[s], isBot: true },
        });
        room.state = res.state;
      }
    }
    room.updatedAt = Date.now();
    return { ok: true, view: getSeatView(room.state, seat) };
  }

  // Enforce all 4 seats occupied & ready before START_MATCH
  if (params.payload.type === 'START_MATCH') {
    const allReady = SEATS.every(
      (s) => (room.seatTokens[s] || room.state.seatBots[s]) && room.state.seatReady[s]
    );
    if (!allReady) {
      return {
        ok: false,
        error: 'All 4 seats must be filled (or filled with bots) and ready before dealing.',
      };
    }
  }

  const res = applyAction(room.state, {
    roomId: room.roomId,
    actionId: params.actionId,
    expectedVersion: params.expectedVersion,
    seat,
    payload: params.payload,
  });

  if (!res.receipt.ok) {
    return {
      ok: false,
      error: res.receipt.error,
      view: getSeatView(room.state, seat),
    };
  }

  room.state = res.state;
  room.updatedAt = Date.now();
  lastBotStepMap.set(room.roomId, Date.now());

  return {
    ok: true,
    view: getSeatView(room.state, seat),
  };
}
