import { v4 as uuidv4 } from 'uuid';
import { Call } from './models';
import { AgentManager } from './AgentManager';
import { QueueManager } from './QueueManager';
import { StateBroadcaster } from './StateBroadcaster';

export class CallEngine {
  private calls: Map<string, Call> = new Map();
  private callGenerationInterval: NodeJS.Timeout | null = null;

  constructor(
    private agentManager: AgentManager,
    private queueManager: QueueManager,
    private broadcaster: StateBroadcaster
  ) {}

  start() {
    this.scheduleNextCall();
  }

  stop() {
    if (this.callGenerationInterval) {
      clearTimeout(this.callGenerationInterval);
    }
  }

  private scheduleNextCall() {
    const delay = Math.random() * 3000 + 2000;
    this.callGenerationInterval = setTimeout(() => {
      this.generateCall();
      this.scheduleNextCall();
    }, delay);
  }

  private generateCall() {
    const call: Call = {
      call_id: uuidv4(),
      customer_id: uuidv4(),
      created_at: Date.now(),
      state: 'DIALING',
    };
    this.calls.set(call.call_id, call);
    this.broadcastState();

    setTimeout(() => {
      this.transitionToRinging(call.call_id);
    }, Math.random() * 1000 + 1000);
  }

  private transitionToRinging(callId: string) {
    const call = this.calls.get(callId);
    if (!call) return;

    call.state = 'RINGING';
    this.broadcastState();

    setTimeout(() => {
      this.handleCustomerPickup(callId);
    }, Math.random() * 4000 + 2000);
  }

  private handleCustomerPickup(callId: string) {
    const call = this.calls.get(callId);
    if (!call) return;

    const pickupProbability = 0.7;
    const pickedUp = Math.random() < pickupProbability;

    if (!pickedUp) {
      call.state = 'DROPPED';
      this.broadcastState();
      this.cleanupCall(callId);
      return;
    }

    const availableAgent = this.agentManager.getAvailableAgent();
    if (availableAgent) {
      this.connectCall(call, availableAgent.agent_id);
    } else {
      call.state = 'QUEUED';
      this.queueManager.enqueue(call);
      this.broadcastState();
    }
  }

  private connectCall(call: Call, agentId: string) {
    call.state = 'CONNECTED';
    call.agent_id = agentId;
    this.agentManager.assignCall(agentId, call.call_id);
    this.broadcastState();

    setTimeout(() => {
      this.completeCall(call.call_id);
    }, Math.random() * 10000 + 5000);
  }

  private completeCall(callId: string) {
    const call = this.calls.get(callId);
    if (!call) return;

    call.state = 'COMPLETED';
    const agentId = call.agent_id;
    if (agentId) {
      this.agentManager.freeAgent(agentId);
    }
    this.broadcastState();
    this.cleanupCall(callId);

    if (agentId) {
      const nextCall = this.queueManager.dequeue();
      if (nextCall) {
        this.connectCall(nextCall, agentId);
      }
    }
  }

  private cleanupCall(callId: string) {
    setTimeout(() => {
      this.calls.delete(callId);
      this.broadcastState();
    }, 10000);
  }

  public getActiveCalls(): Call[] {
    return Array.from(this.calls.values());
  }

  public broadcastState() {
    this.broadcaster.broadcast({
      agents: this.agentManager.getAllAgents(),
      calls: this.getActiveCalls(),
      queueLength: this.queueManager.length,
    });
  }
}
