import { NextResponse } from 'next/server';
import { getRoomSnapshot, submitRoomAction } from '@/server/roomStore';
import { GameActionPayload } from '@/engine';

export async function GET(
  req: Request,
  context: { params: Promise<{ roomId: string }> }
) {
  const { roomId } = await context.params;
  const token = req.headers.get('x-seat-token') ?? '';
  if (!token) {
    return NextResponse.json({ error: 'Missing seat token' }, { status: 401 });
  }

  const snap = getRoomSnapshot(roomId, token);
  if ('error' in snap) {
    return NextResponse.json({ error: snap.error }, { status: 404 });
  }
  return NextResponse.json(snap);
}

export async function POST(
  req: Request,
  context: { params: Promise<{ roomId: string }> }
) {
  const { roomId } = await context.params;
  const token = req.headers.get('x-seat-token') ?? '';
  if (!token) {
    return NextResponse.json({ error: 'Missing seat token' }, { status: 401 });
  }

  const body = (await req.json()) as {
    actionId: string;
    expectedVersion?: number;
    payload: GameActionPayload | { type: 'FILL_OPEN_SEATS_WITH_BOTS' };
  };

  const result = submitRoomAction({
    roomId,
    seatToken: token,
    actionId: body.actionId,
    expectedVersion: body.expectedVersion,
    payload: body.payload,
  });

  if (!result.ok) {
    return NextResponse.json(result, { status: 400 });
  }
  return NextResponse.json(result);
}
