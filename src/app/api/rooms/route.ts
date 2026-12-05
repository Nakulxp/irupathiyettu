import { NextResponse } from 'next/server';
import { createRoom, joinRoom } from '@/server/roomStore';
import { RulesConfig, Seat } from '@/engine';

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      intent: 'create' | 'join';
      playerName?: string;
      roomId?: string;
      preferredSeat?: Seat;
      existingToken?: string;
      fillBots?: boolean;
      config?: Partial<RulesConfig>;
    };

    if (body.intent === 'create') {
      const created = createRoom({
        playerName: body.playerName ?? 'Player',
        config: body.config,
        fillBots: body.fillBots ?? false,
      });
      return NextResponse.json(created);
    }

    if (body.intent === 'join') {
      if (!body.roomId) {
        return NextResponse.json({ error: 'Room code is required' }, { status: 400 });
      }
      const joined = joinRoom({
        roomId: body.roomId,
        playerName: body.playerName ?? 'Player',
        preferredSeat: body.preferredSeat,
        existingToken: body.existingToken,
      });
      if ('error' in joined) {
        return NextResponse.json({ error: joined.error }, { status: 400 });
      }
      return NextResponse.json({ roomId: body.roomId.toUpperCase(), ...joined });
    }

    return NextResponse.json({ error: 'Invalid intent' }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Server error' },
      { status: 500 }
    );
  }
}
