![](image.png)

# Real-Time Call Routing Engine

A production-quality system that emulates a real-time outbound calling platform. It automatically generates simulated outbound calls, manages their lifecycle state, queues them when necessary, and connects them to a pool of available agents.

A React-based web UI displays the live state of the system in real-time.

## How to Run

### Prerequisites

- Node.js (v18 or higher recommended)
- npm

### Development Mode (Recommended)

The application uses a separated frontend and backend in development for fast HMR.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start both servers concurrently:

   ```bash
   npm run dev
   ```

3. Open your browser and navigate to the UI: `http://localhost:5173`
   *(Note: The Express backend runs on port 3000, and Vite proxies WebSocket requests to it automatically).*

### Production Build

To test how it runs in a compiled production environment:

   ```bash
   npm run build
   npm start
   ```

Navigate to `http://localhost:3000` (In production, Express serves the built static React files).

### Testing

To run the automated test suite for the core routing and queueing logic:

   ```bash
   npm test
   ```

---

## Architecture & Logic

### Call Routing Logic

- **Call Generation:** An asynchronous loop generates new calls at a random interval (every 2-5 seconds) to simulate a Poisson-like distribution of outbound traffic.
- **State Flow:**
  1. A call starts in the `DIALING` state.
  2. After a brief delay (1s), it transitions to `RINGING`.
  3. After a randomized ringing duration (2-6s), a deterministic probability check (70% pickup rate) occurs. If the customer ignores it, the call is `DROPPED`.
- **Assignment:** If the customer picks up, the system synchronously queries the Agent map for an `AVAILABLE` agent.
  - **Match:** The call becomes `CONNECTED` and the agent becomes `BUSY`.
  - **No Match:** The call transitions to `QUEUED` and waits.
- **Completion & Cleanup:** Connected calls last for 5-15 seconds. Upon completion, the call state changes to `COMPLETED`. To keep the system memory clean, `COMPLETED` and `DROPPED` calls are purged from memory after 10 seconds.

### Queue Handling

Calls that pick up while all agents are busy are pushed to an in-memory FIFO (First-In, First-Out) array.
When an agent finishes a call, the `freeAgent` method triggers a check against the queue. If `queue.length > 0`, the agent is instantly assigned the next call in line via `dequeue()`, ensuring zero idle time for the agent if customers are waiting.

### Concurrency Model

The system is built on **Node.js**, leveraging its single-threaded, event-driven, non-blocking I/O model.

- **No Mutexes Needed:** Unlike multi-threaded languages (Go, Java) where simultaneous state mutations require locks, JavaScript's single-threaded Event Loop ensures that synchronous logic (like checking agent availability and pushing to an array) executes atomically. Race conditions during agent assignment are naturally prevented.
- **Asynchronous Timers:** Call lifecycles (dialing, ringing, active conversation) are handled via `setTimeout`. This allows the engine to juggle hundreds of active calls concurrently without blocking the main execution thread.
- **Real-Time Data Flow:** System state updates are broadcasted to the React frontend using `Socket.IO`.

---

## Trade-offs

1. **In-Memory State vs. Persistence:**
   Currently, the entire state (Calls, Agents, Queue) is stored in memory via standard JavaScript `Map` and `Array` structures. This is highly performant for a single-node setup. To scale this horizontally across multiple Node.js instances, the state would need to be migrated to an in-memory datastore like Redis (using Redis Pub/Sub for cross-node event broadcasting).
2. **State Broadcasting Efficiency:**
   Currently, the backend broadcasts the *entire* system state on every update. While fine for a simulation with 5 agents, a production system with 1,000 active calls would saturate the network.
3. **Queue Mechanism:**
   The queue is a standard array using `.shift()` for dequeuing. For small queues, this is O(n) and perfectly fine. For massive, enterprise-scale queues, a Linked List implementation would be optimal to achieve O(1) dequeue performance.
