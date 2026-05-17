# WebSocket: NestJS Gateway

Socket.io Gateway untuk semua komunikasi realtime.

## JWT Auth Handshake

Frontend kirim JWT token di `auth.token` saat connect:

```javascript
const socket = io('http://localhost:3000', {
  auth: { token: 'eyJhbG...' },
  transports: ['websocket', 'polling'],
});
```

Gateway middleware verify JWT dan attach user info ke socket. Disconnect jika invalid:

```typescript
@WebSocketGateway({ cors: true })
export class GameGateway implements OnGatewayConnection {
  handleConnection(client: Socket) {
    try {
      const token = client.handshake.auth.token;
      const payload = this.authService.verifyToken(token);
      client.data.user = payload; // { userId, username, role }
    } catch {
      client.emit('game:error', { message: 'Invalid token' });
      client.disconnect();
    }
  }
}
```

## Permission Helper

```typescript
/** Check if connected client is the room host */
isHost(client: Socket, roomCode: string): boolean {
  const userId = client.data.user?.userId;
  const room = this.roomService.getRoom(roomCode);
  return room?.hostId === userId;
}
```

## Events (server → client)

| Event | Payload | Deskripsi |
|-------|---------|-----------|
| `game:narration_token` | `{ token: string }` | Streaming per-token |
| `game:narration_end` | `{ full: string }` | Narasi selesai |
| `game:state_update` | `{ state: GameState }` | Update state game |
| `game:dice_result` | `{ roller, notation, total, rolls }` | Hasil roll |
| `game:player_update` | `{ playerId, changes }` | HP berubah dll |
| `chat:message` | `{ from, text, type }` | Chat + /ask response |
| `game:event` | `{ title, narration }` | Random event |
| `game:error` | `{ message }` | Error ke client |
| `room:player_joined` | `{ roomCode, user: { id, username, role } }` | Player masuk room |
| `room:player_left` | `{ roomCode, userId, username }` | Player keluar room |
| `room:started` | `{ roomCode, sessionId }` | Game dimulai oleh host |

## Events (client → server)

| Event | Payload | Auth |
|-------|---------|------|
| `room:join` | `{ roomCode }` | Any authenticated |
| `game:command` | `{ sessionId, command }` | Room member |
| `chat:message` | `{ sessionId, text }` | Room member |
| `game:roll` | `{ sessionId, dice }` | Room member |
| `game:event` | `{ sessionId }` | Host only |

**Note:** `playerId` sudah tidak dikirim manual — diambil dari `client.data.user.userId` oleh Gateway.

## Gateway Skeleton

```typescript
@WebSocketGateway({ cors: true })
export class GameGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  handleConnection(client: Socket) { /* JWT verify */ }
  handleDisconnect(client: Socket) { /* cleanup rooms */ }

  @SubscribeMessage('room:join')
  async handleRoomJoin(@MessageBody() data, @ConnectedSocket() client) {
    const userId = client.data.user.userId;
    const room = await this.roomService.joinRoom(data.roomCode, userId);
    client.join(data.roomCode);
    this.server.to(data.roomCode).emit('room:player_joined', {
      roomCode: data.roomCode,
      user: { id: userId, username: client.data.user.username, role: client.data.user.role },
    });
  }

  @SubscribeMessage('game:command')
  async handleCommand(@MessageBody() data, @ConnectedSocket() client) {
    // Verify client is room member
    const stream = await this.agentService.processCommand(data);
    for await (const token of stream) {
      client.emit('game:narration_token', { token });
    }
    client.emit('game:narration_end', { full: stream.full });
    this.server.to(data.sessionId).emit('game:state_update', stream.state);
  }
}
```

## Session Room Management

- Client join via `room:join` → `client.join(roomCode)`
- Broadcast ke room via `this.server.to(roomCode).emit(...)`
- Auto leave room + emit `room:player_left` saat disconnect
- `isHost()` check untuk permission-sensitive events
