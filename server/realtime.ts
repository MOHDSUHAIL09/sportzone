import type { Server as HttpServer } from 'http';
import { WebSocket, WebSocketServer } from 'ws';
import { getDb } from './db.ts';
import { resolveSessionByToken, type UserRole } from './security.ts';

interface AuthedSocket extends WebSocket {
  userId?: string;
  role?: UserRole;
  isAlive?: boolean;
}

export type RealtimeEventType =
  | 'admin:created'
  | 'user:created'
  | 'account:status_changed'
  | 'credits:allocated'
  | 'wallet:transaction'
  | 'match:settled'
  | 'bet:won'
  | 'bet:refunded'
  | 'user:reassigned'
  | 'transaction:reversed';

export interface BroadcastScope {
  adminScopeIds?: Array<string | null | undefined>;
  userIds?: Array<string | null | undefined>;
}

let wss: WebSocketServer | null = null;
let heartbeatTimer: ReturnType<typeof setInterval> | null = null;

export function attachRealtimeServer(server: HttpServer): WebSocketServer {
  if (wss) return wss;

  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (rawWs, req) => {
    const ws = rawWs as AuthedSocket;
    ws.isAlive = true;

    ws.on('pong', () => {
      ws.isAlive = true;
    });

    // Support initial token via query string or first 'auth' message
    try {
      const url = new URL(req.url || '/ws', 'http://localhost');
      const token = url.searchParams.get('token');
      if (token) {
        const resolved = resolveSessionByToken(getDb(), token);
        if (resolved && resolved.user.status === 'active') {
          ws.userId = resolved.user.id;
          ws.role = resolved.user.role;
          ws.send(
            JSON.stringify({
              type: 'connected',
              role: ws.role,
              userId: ws.userId,
              ts: new Date().toISOString(),
            })
          );
        }
      }
    } catch {
      // ignore malformed URL
    }

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(String(raw));
        if (msg?.type === 'auth' && typeof msg.token === 'string') {
          const resolved = resolveSessionByToken(getDb(), msg.token);
          if (resolved && resolved.user.status === 'active') {
            ws.userId = resolved.user.id;
            ws.role = resolved.user.role;
            ws.send(
              JSON.stringify({
                type: 'connected',
                role: ws.role,
                userId: ws.userId,
                ts: new Date().toISOString(),
              })
            );
          } else {
            ws.send(JSON.stringify({ type: 'auth_error', error: 'Invalid or expired session.' }));
          }
        } else if (msg?.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong', ts: new Date().toISOString() }));
        }
      } catch {
        // ignore invalid frames
      }
    });
  });

  heartbeatTimer = setInterval(() => {
    if (!wss) return;
    for (const client of wss.clients) {
      const ws = client as AuthedSocket;
      if (ws.isAlive === false) {
        ws.terminate();
        continue;
      }
      ws.isAlive = false;
      ws.ping();
    }
  }, 30000);

  wss.on('close', () => {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  });

  return wss;
}

export function broadcastEvent(
  eventType: RealtimeEventType,
  payload: Record<string, unknown>,
  scope: BroadcastScope = {}
): void {
  if (!wss) return;

  const adminSet = new Set(
    (scope.adminScopeIds || []).filter((x): x is string => Boolean(x))
  );
  const userSet = new Set(
    (scope.userIds || []).filter((x): x is string => Boolean(x))
  );

  const envelope = JSON.stringify({
    type: eventType,
    payload,
    ts: new Date().toISOString(),
  });

  for (const client of wss.clients) {
    const ws = client as AuthedSocket;
    if (ws.readyState !== WebSocket.OPEN || !ws.userId || !ws.role) continue;

    if (ws.role === 'super_admin') {
      ws.send(envelope);
      continue;
    }

    if (ws.role === 'admin' && adminSet.has(ws.userId)) {
      ws.send(envelope);
      continue;
    }

    if (ws.role === 'user' && userSet.has(ws.userId)) {
      ws.send(envelope);
    }
  }
}
