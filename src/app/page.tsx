'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  applyAction,
  AuthoritativeState,
  chooseBotAction,
  createInitialState,
  DEFAULT_RULES_CONFIG,
  FilteredSeatView,
  GameActionPayload,
  getSeatView,
  RulesConfig,
  Seat,
} from '@/engine';
import { FrontLobby } from '@/components/screens/FrontLobby';
import { GameTable } from '@/components/table/GameTable';
import {
  CardShowcaseModal,
  CasualTrackerDrawer,
  RoundAndMatchModal,
  RulesConfigModal,
} from '@/components/hud/ModalsAndDrawers';

interface OnlineSession {
  roomId: string;
  seat: Seat;
  seatToken: string;
}

const SESSION_STORAGE_KEY = 'irupathiyettu_online_session_v1';

function IrupathiyettuAppInner() {
  const searchParams = useSearchParams();
  const urlRoomCode = searchParams.get('room') ?? '';

  const [playerName, setPlayerName] = useState('Nakul');
  const [config, setConfig] = useState<RulesConfig>(DEFAULT_RULES_CONFIG);

  // Solo state (authoritative engine running locally with 3 smart bots)
  const [soloState, setSoloState] = useState<AuthoritativeState | null>(null);

  // Online 4-player room state
  const [onlineSession, setOnlineSession] = useState<OnlineSession | null>(null);
  const [onlineView, setOnlineView] = useState<FilteredSeatView | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [holdingTrick, setHoldingTrick] = useState(false);

  // Modals
  const [showcaseOpen, setShowcaseOpen] = useState(false);
  const [trackerOpen, setTrackerOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const actionSeqRef = useRef(1);

  // Start Solo Household Table immediately
  const handleStartSolo = useCallback(() => {
    setError(null);
    const base = createInitialState({
      roomId: 'HOUSEHOLD-SOLO',
      config,
      initialDealer: 'D', // Player A receives first & opens!
      seatNames: {
        A: playerName.trim() || 'You',
        B: 'Ravi',
        C: 'Meera',
        D: 'Arjun',
      },
      seatBots: {
        A: false,
        B: true,
        C: true,
        D: true,
      },
    });
    base.seatReady.A = true;
    const started = applyAction(base, {
      roomId: base.roomId,
      actionId: `solo-start-${Date.now()}`,
      seat: 'A',
      payload: { type: 'START_MATCH' },
    });
    setOnlineSession(null);
    setOnlineView(null);
    setSoloState(started.state);
  }, [config, playerName]);

  // Solo Bot Pacing Loop — pauses cleanly while a completed 4-card trick is showcased on the center ring!
  useEffect(() => {
    if (!soloState || holdingTrick) return;
    if (
      soloState.phase === 'WAITING' ||
      soloState.phase === 'ROUND_RESULT' ||
      soloState.phase === 'MATCH_RESULT'
    ) {
      return;
    }

    const turn = soloState.currentTurn;
    if (!turn || !soloState.seatBots[turn]) return;

    const delay =
      soloState.phase === 'AUCTION_FIRST' || soloState.phase === 'AUCTION_SECOND'
        ? 720
        : 680;

    const timer = setTimeout(() => {
      const botMove = chooseBotAction(soloState, turn);
      if (!botMove) return;
      const res = applyAction(soloState, {
        roomId: soloState.roomId,
        actionId: `solo-bot-${soloState.version}-${turn}-${actionSeqRef.current++}`,
        seat: turn,
        payload: botMove,
      });
      if (res.receipt.ok) {
        setSoloState(res.state);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [soloState, holdingTrick]);

  // Create Online 4-Player Room
  const handleCreateOnlineRoom = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          intent: 'create',
          playerName: playerName.trim() || 'Player A',
          config,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setError(data.error ?? 'Could not create room');
        return;
      }
      const session: OnlineSession = {
        roomId: data.roomId,
        seat: data.seat,
        seatToken: data.seatToken,
      };
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      setSoloState(null);
      setOnlineSession(session);
      setOnlineView(data.view);
    } catch {
      setError('Network error while creating room.');
    } finally {
      setBusy(false);
    }
  };

  // Join Online 4-Player Room (with automatic reconnect token reuse if matching room)
  const handleJoinOnlineRoom = useCallback(
    async (roomCode: string) => {
      setBusy(true);
      setError(null);
      try {
        let existingToken: string | undefined;
        try {
          const saved = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) ?? 'null');
          if (saved && saved.roomId === roomCode.toUpperCase()) {
            existingToken = saved.seatToken;
          }
        } catch {}

        const res = await fetch('/api/rooms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            intent: 'join',
            roomId: roomCode.toUpperCase(),
            playerName: playerName.trim() || 'Player',
            existingToken,
          }),
        });
        const data = await res.json();
        if (!res.ok || data.error) {
          setError(data.error ?? 'Could not join room');
          return;
        }
        const session: OnlineSession = {
          roomId: data.roomId,
          seat: data.seat,
          seatToken: data.seatToken,
        };
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
        setSoloState(null);
        setOnlineSession(session);
        setOnlineView(data.view);
      } catch {
        setError('Network error while joining room.');
      } finally {
        setBusy(false);
      }
    },
    [playerName]
  );

  // Poll Online Room Snapshot cleanly every 850ms
  useEffect(() => {
    if (!onlineSession) return;
    let active = true;

    const poll = async () => {
      try {
        const res = await fetch(`/api/rooms/${onlineSession.roomId}`, {
          headers: { 'x-seat-token': onlineSession.seatToken },
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = await res.json();
        if (active && data.view) {
          setOnlineView(data.view);
        }
      } catch {}
    };

    const interval = setInterval(poll, 850);
    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [onlineSession]);

  // Unified Action Dispatcher (Solo or Online)
  const handleTableAction = async (
    payload: GameActionPayload | { type: 'FILL_OPEN_SEATS_WITH_BOTS' }
  ) => {
    if (soloState) {
      if (payload.type === 'FILL_OPEN_SEATS_WITH_BOTS') return;
      const res = applyAction(soloState, {
        roomId: soloState.roomId,
        actionId: `solo-act-${actionSeqRef.current++}`,
        seat: 'A',
        payload,
      });
      if (res.receipt.ok) {
        setSoloState(res.state);
      }
      return;
    }

    if (onlineSession) {
      try {
        const res = await fetch(`/api/rooms/${onlineSession.roomId}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-seat-token': onlineSession.seatToken,
          },
          body: JSON.stringify({
            actionId: `net-act-${onlineSession.seat}-${Date.now()}-${actionSeqRef.current++}`,
            payload,
          }),
        });
        const data = await res.json();
        if (data.view) {
          setOnlineView(data.view);
        }
      } catch {}
    }
  };

  const activeView: FilteredSeatView | null = soloState
    ? getSeatView(soloState, 'A')
    : onlineView;

  const canEditRules = !activeView || activeView.phase === 'WAITING';

  const handleUpdateRules = (patch: Partial<RulesConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
    if (activeView && activeView.phase === 'WAITING') {
      handleTableAction({ type: 'UPDATE_CONFIG', config: patch });
    }
  };

  const handleExitToLobby = () => {
    setSoloState(null);
    setOnlineSession(null);
    setOnlineView(null);
    setHoldingTrick(false);
  };

  return (
    <>
      {!activeView ? (
        <FrontLobby
          playerName={playerName}
          onPlayerNameChange={setPlayerName}
          mode={config.mode}
          onModeChange={(mode) => setConfig((prev) => ({ ...prev, mode }))}
          initialRoomCode={urlRoomCode}
          busy={busy}
          error={error}
          onStartSolo={handleStartSolo}
          onCreateOnlineRoom={handleCreateOnlineRoom}
          onJoinOnlineRoom={handleJoinOnlineRoom}
          onOpenShowcase={() => setShowcaseOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : (
        <>
          <GameTable
            view={activeView}
            isOnline={Boolean(onlineSession)}
            onAction={handleTableAction}
            onOpenShowcase={() => setShowcaseOpen(true)}
            onOpenTracker={() => setTrackerOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
            onExit={handleExitToLobby}
            onHoldStateChange={setHoldingTrick}
          />

          <CasualTrackerDrawer
            open={trackerOpen}
            onClose={() => setTrackerOpen(false)}
            view={activeView}
          />

          {!holdingTrick && (
            <RoundAndMatchModal
              view={activeView}
              onNextRound={() => handleTableAction({ type: 'START_NEXT_ROUND' })}
              onRematch={() => handleTableAction({ type: 'REMATCH' })}
              onExitToLobby={handleExitToLobby}
            />
          )}
        </>
      )}

      <CardShowcaseModal open={showcaseOpen} onClose={() => setShowcaseOpen(false)} />

      <RulesConfigModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        config={activeView ? activeView.config : config}
        canEdit={canEditRules}
        onUpdate={handleUpdateRules}
      />
    </>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen banana-leaf-surface" />}>
      <IrupathiyettuAppInner />
    </Suspense>
  );
}
