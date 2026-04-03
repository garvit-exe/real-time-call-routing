export type CallState = 'DIALING' | 'RINGING' | 'CONNECTED' | 'QUEUED' | 'COMPLETED' | 'DROPPED';
export type AgentState = 'AVAILABLE' | 'BUSY';

export interface Call {
  call_id: string;
  customer_id: string;
  created_at: number;
  state: CallState;
  agent_id?: string;
}

export interface Agent {
  agent_id: string;
  name: string;
  state: AgentState;
  call_id?: string;
}

export interface SystemState {
  agents: Agent[];
  calls: Call[];
  queueLength: number;
}
