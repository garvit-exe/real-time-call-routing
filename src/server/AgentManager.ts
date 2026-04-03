import { Agent } from './models';
import { v4 as uuidv4 } from 'uuid';

export class AgentManager {
  private agents: Map<string, Agent> = new Map();

  constructor(initialAgentCount: number = 5) {
    for (let i = 0; i < initialAgentCount; i++) {
      const id = uuidv4();
      this.agents.set(id, {
        agent_id: id,
        name: `Agent ${i + 1}`,
        state: 'AVAILABLE',
      });
    }
  }

  getAvailableAgent(): Agent | undefined {
    for (const agent of this.agents.values()) {
      if (agent.state === 'AVAILABLE') {
        return agent;
      }
    }
    return undefined;
  }

  assignCall(agentId: string, callId: string) {
    const agent = this.agents.get(agentId);
    if (agent) {
      agent.state = 'BUSY';
      agent.call_id = callId;
    }
  }

  freeAgent(agentId: string) {
    const agent = this.agents.get(agentId);
    if (agent) {
      agent.state = 'AVAILABLE';
      agent.call_id = undefined;
    }
  }

  getAllAgents(): Agent[] {
    return Array.from(this.agents.values());
  }
}
