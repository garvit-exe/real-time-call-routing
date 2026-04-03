import { Call } from './models';

export class QueueManager {
  private queue: Call[] = [];

  enqueue(call: Call) {
    this.queue.push(call);
  }

  dequeue(): Call | undefined {
    return this.queue.shift();
  }

  get length(): number {
    return this.queue.length;
  }
}
