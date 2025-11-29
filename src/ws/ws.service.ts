// ws/ws.gateway.ts
import { AuthService } from '@/auth/auth.service';
import { UserService } from '@/user/user.service';
import { Injectable, Logger } from '@nestjs/common';
import { WebSocket } from 'ws';

interface ClientInfo {
  socket: WebSocket;
  companyId?: string;
  userId?: string;
}

@Injectable()
export class WsGateway {
  constructor(
    private readonly userService: UserService,
    private readonly authService: AuthService
  ) {}
  // Stores userId => WebSocket
  private clients: Map<string, any> = new Map();

  // Handle new connection from main.ts
  public handleConnection(socket: WebSocket) {
    Logger.log('New WebSocket client connected');
    const socketId = `${Date.now}w_s${Math.floor(Math.random() * 1000)}`;

    socket.on('message', async (data) => {
      try {
        const message = typeof data === 'string' ? data : data.toString();
        const event = JSON.parse(message);

        if (event.token) {
          const userData = await this.authService.decodeToken(event.token);
          if (userData) {
            if (!this.clients.has(socketId)) {
              this.setClientInfo(socketId, userData.companyId, userData.userId);
            }

            const user = this.clients.get(socketId);

            Logger.log(`Updated client ${socketId} ${userData.email}`);
          }
        }

        Logger.log('Received event:', event);
      } catch (err) {
        Logger.error('Failed to parse message:', err);
      }
    });

    socket.on('close', () => {
      Logger.log('WebSocket client disconnected');
      this.removeSocket(socketId);
    });

    socket.on('error', (err) => {
      Logger.error('WebSocket error:', err);
      this.removeSocket(socketId);
    });
  }

  public setClientInfo(socketId: string, companyId: string, userId: string) {
    const client = this.clients.get(socketId);
    if (client) {
      client.companyId = companyId;
      client.userId = userId;
    }
  }

  // Send message to a specific user
  public sendToUser(userId: string, payload: any) {
    const message = JSON.stringify(payload);
    for (const [socketId, client] of this.clients.entries()) {
      if (
        client.userId === userId &&
        client.socket.readyState === WebSocket.OPEN
      ) {
        client.socket.send(message);
      }
    }
  }

  // Broadcast to all users
  public broadcast(payload: any) {
    const message = JSON.stringify(payload);
    for (const client of this.clients.values()) {
      if (client.socket.readyState === WebSocket.OPEN) {
        client.socket.send(message);
      }
    }
  }

  // Cleanup user if socket closes/errors
  private removeSocket(socketId: string) {
    if (this.clients.has(socketId)) {
      this.clients.delete(socketId);
      console.log(`Removed client for socketId ${socketId}`);
    }
  }
}
