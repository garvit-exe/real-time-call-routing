import React, { useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { SystemState, Agent, Call } from './server/models';
import { Phone, PhoneCall, PhoneForwarded, PhoneMissed, PhoneOff, PhoneIncoming, Users, List } from 'lucide-react';

export default function App() {
  const [state, setState] = useState<SystemState | null>(null);

  useEffect(() => {
    const socket = io(process.env.NODE_ENV === 'production' ? undefined : 'http://localhost:3000');

    socket.on('state_update', (newState: SystemState) => {
      setState(newState);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  if (!state) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-gray-500 animate-pulse">Connecting to Call Engine...</div>
      </div>
    );
  }

  const { agents, calls, queueLength } = state;

  return (
    <div className="min-h-screen bg-gray-50 p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex items-center justify-between bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Real-Time Call Routing</h1>
            <p className="text-gray-500 text-sm mt-1">Live system state monitor</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2 rounded-lg font-medium">
              <List className="w-5 h-5" />
              <span>Queue: {queueLength}</span>
            </div>
            <div className="flex items-center gap-2 bg-green-50 text-green-700 px-4 py-2 rounded-lg font-medium">
              <Users className="w-5 h-5" />
              <span>Agents: {agents.filter(a => a.state === 'AVAILABLE').length} / {agents.length}</span>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Agents Panel */}
          <div className="lg:col-span-1 space-y-4">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <Users className="w-5 h-5" />
              Agent Status
            </h2>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              <ul className="divide-y divide-gray-100">
                {agents.map((agent) => (
                  <li key={agent.agent_id} className="p-4 flex items-center justify-between">
                    <div>
                      <div className="font-medium text-gray-900">{agent.name}</div>
                      {agent.call_id && (
                        <div className="text-xs text-gray-500 mt-1 truncate w-32" title={agent.call_id}>
                          Call: {agent.call_id.split('-')[0]}...
                        </div>
                      )}
                    </div>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        agent.state === 'AVAILABLE'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {agent.state}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Active Calls Panel */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
              <PhoneCall className="w-5 h-5" />
              Active Calls
            </h2>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
              {calls.length === 0 ? (
                <div className="p-8 text-center text-gray-500">No active calls</div>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {calls.map((call) => (
                    <CallRow key={call.call_id} call={call} agents={agents} />
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const CallRow: React.FC<{ call: Call; agents: Agent[] }> = ({ call, agents }) => {
  const getCallIcon = () => {
    switch (call.state) {
      case 'DIALING': return <Phone className="w-5 h-5 text-gray-400" />;
      case 'RINGING': return <PhoneIncoming className="w-5 h-5 text-yellow-500 animate-pulse" />;
      case 'CONNECTED': return <PhoneCall className="w-5 h-5 text-green-500" />;
      case 'QUEUED': return <PhoneForwarded className="w-5 h-5 text-blue-500" />;
      case 'COMPLETED': return <PhoneOff className="w-5 h-5 text-gray-400" />;
      case 'DROPPED': return <PhoneMissed className="w-5 h-5 text-red-500" />;
    }
  };

  const getStateColor = () => {
    switch (call.state) {
      case 'DIALING': return 'bg-gray-100 text-gray-700';
      case 'RINGING': return 'bg-yellow-100 text-yellow-700';
      case 'CONNECTED': return 'bg-green-100 text-green-700';
      case 'QUEUED': return 'bg-blue-100 text-blue-700';
      case 'COMPLETED': return 'bg-gray-100 text-gray-500';
      case 'DROPPED': return 'bg-red-100 text-red-700';
    }
  };

  const agent = call.agent_id ? agents.find(a => a.agent_id === call.agent_id) : null;

  return (
    <li className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
      <div className="flex items-center gap-4">
        <div className="p-2 bg-gray-50 rounded-lg">
          {getCallIcon()}
        </div>
        <div>
          <div className="font-medium text-gray-900 flex items-center gap-2">
            Customer: {call.customer_id.split('-')[0]}...
          </div>
          <div className="text-sm text-gray-500 mt-1">
            Call ID: {call.call_id.split('-')[0]}...
          </div>
        </div>
      </div>
      
      <div className="flex items-center gap-6">
        {agent && (
          <div className="text-sm text-gray-600 flex items-center gap-2">
            <Users className="w-4 h-4" />
            {agent.name}
          </div>
        )}
        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getStateColor()}`}>
          {call.state}
        </span>
      </div>
    </li>
  );
}
