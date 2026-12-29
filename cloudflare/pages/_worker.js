// Pages edge entry: forwards every request (including WebSocket upgrades) to
// the main Worker via a service binding. Used only to expose the game on the
// pages.dev hostname, which is reachable on networks where workers.dev is not.
export default {
  async fetch(request, env) {
    if (!env.WORKER) return new Response('WORKER service binding missing', { status: 503 })
    return env.WORKER.fetch(request)
  }
}
