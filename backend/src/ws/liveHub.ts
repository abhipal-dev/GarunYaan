import type { WebSocket } from 'ws';
import type { VehicleLiveState, WebSocketLiveEvent } from '../../../shared/types.js';

/**
 * Room-based WebSocket broadcast hub for live vehicle telemetry.
 */
class LiveHub {
  private rooms = new Map<string, Set<WebSocket>>();

  subscribe(fleetId: string, socket: WebSocket): () => void {
    if (!this.rooms.has(fleetId)) {
      this.rooms.set(fleetId, new Set());
    }
    const clients = this.rooms.get(fleetId)!;
    clients.add(socket);

    const welcome: WebSocketLiveEvent = {
      type: 'connected',
      fleetId,
      timestamp: new Date().toISOString(),
    };
    if (socket.readyState === socket.OPEN) {
      socket.send(JSON.stringify(welcome));
    }

    return () => {
      clients.delete(socket);
      if (clients.size === 0) {
        this.rooms.delete(fleetId);
      }
    };
  }

  broadcastVehicleUpdate(vehicle: VehicleLiveState): void {
    const payload: WebSocketLiveEvent = {
      type: 'vehicle_update',
      fleetId: vehicle.fleetId,
      vehicle,
      timestamp: new Date().toISOString(),
    };
    const serialized = JSON.stringify(payload);

    for (const roomKey of [vehicle.fleetId, 'all']) {
      const clients = this.rooms.get(roomKey);
      if (!clients) continue;
      for (const client of clients) {
        if (client.readyState === client.OPEN) {
          client.send(serialized);
        }
      }
    }
  }
}

export const liveHub = new LiveHub();
