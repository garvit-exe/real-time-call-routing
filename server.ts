import express from 'express';
import { Server as SocketIOServer } from 'socket.io';
import http from 'http';
import path from 'path';

import { AgentManager } from './src/server/AgentManager';
import { QueueManager } from './src/server/QueueManager';
import { StateBroadcaster } from './src/server/StateBroadcaster';
import { CallEngine } from './src/server/CallEngine';

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  
  const io = new SocketIOServer(server, {
    cors: { origin: '*' },
  });

  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;

  const agentManager = new AgentManager(5);
  const queueManager = new QueueManager();
  const broadcaster = new StateBroadcaster(io);
  const callEngine = new CallEngine(agentManager, queueManager, broadcaster);

  io.on('connection', (socket) => {
    console.log('UI Client connected:', socket.id);
    callEngine.broadcastState();

    socket.on('disconnect', () => {
      console.log('UI Client disconnected:', socket.id);
    });
  });

  callEngine.start();

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Backend Engine running on http://localhost:${PORT}`);
  });
}

startServer();