import assert from 'assert';
import { AgentManager } from '../src/server/AgentManager';
import { QueueManager } from '../src/server/QueueManager';
import { Call } from '../src/server/models';

function runTests() {
  console.log('Running core logic tests...');

  // Test QueueManager
  const queue = new QueueManager();
  assert.strictEqual(queue.length, 0, 'Queue should start empty');

  const mockCall: Call = {
    call_id: '1',
    customer_id: 'c1',
    created_at: Date.now(),
    state: 'QUEUED'
  };

  queue.enqueue(mockCall);
  assert.strictEqual(queue.length, 1, 'Queue length should be 1 after enqueue');

  const dequeued = queue.dequeue();
  assert.strictEqual(dequeued?.call_id, '1', 'Dequeued call should match');
  assert.strictEqual(queue.length, 0, 'Queue should be empty after dequeue');

  // Test AgentManager
  const agents = new AgentManager(2);
  assert.strictEqual(agents.getAllAgents().length, 2, 'Should initialize with 2 agents');

  const availableAgent = agents.getAvailableAgent();
  assert.ok(availableAgent, 'Should find an available agent');
  
  if (availableAgent) {
    agents.assignCall(availableAgent.agent_id, 'call-1');
    const updatedAgent = agents.getAllAgents().find(a => a.agent_id === availableAgent.agent_id);
    assert.strictEqual(updatedAgent?.state, 'BUSY', 'Agent should be BUSY after assignment');
    assert.strictEqual(updatedAgent?.call_id, 'call-1', 'Agent should have correct call_id');

    agents.freeAgent(availableAgent.agent_id);
    const freedAgent = agents.getAllAgents().find(a => a.agent_id === availableAgent.agent_id);
    assert.strictEqual(freedAgent?.state, 'AVAILABLE', 'Agent should be AVAILABLE after being freed');
    assert.strictEqual(freedAgent?.call_id, undefined, 'Agent should not have a call_id after being freed');
  }

  console.log('All core logic tests passed!');
}

runTests();
