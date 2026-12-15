import type { WebSocket } from 'ws';
import type { VehicleLiveState, WebSocketLiveEvent } from '../../../shared/types.js';

class LiveHub {
  private clients = new Map<WebSocket, (vehicleId: string) => boolean>();

  subscribe(fleetId: string, socket: WebSocket, canView: (vehicleId: string) => boolean): () => void {
    this.clients.set(socket, canView);
    const welcome: WebSocketLiveEvent = {
      type: 'connected',
      fleetId,
      timestamp: new Date().toISOString(),
    };
    if (socket.readyState === socket.OPEN) {
      socket.send(JSON.stringify(welcome));
    }

    return () => this.clients.delete(socket);
  }

  broadcastVehicleUpdate(vehicle: VehicleLiveState): void {
    const payload: WebSocketLiveEvent = {
      type: 'vehicle_update',
      fleetId: vehicle.fleetId,
      vehicle,
      timestamp: new Date().toISOString(),
    };
    const serialized = JSON.stringify(payload);

    for (const [client, canView] of this.clients) {
      if (client.readyState === client.OPEN && canView(vehicle.vehicleId)) {
        client.send(serialized);
      }
    }
  }
}

export const liveHub = new LiveHub();
