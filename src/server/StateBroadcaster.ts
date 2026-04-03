import { Server } from 'socket.io';
import { SystemState } from './models';

export class StateBroadcaster {
  constructor(private io: Server) {}

  broadcast(state: SystemState) {
    this.io.emit('state_update', state);
  }
}
