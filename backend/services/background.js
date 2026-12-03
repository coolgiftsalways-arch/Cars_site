// Work that should not make the customer wait (emails, cancelling a payment
// link) runs in the background: failures are logged, never crash the server.
const pending = new Set();

export function runInBackground(label, task) {
  const promise = Promise.resolve()
    .then(task)
    .catch((error) => console.error(`Background task failed (${label}):`, error?.message || error))
    .finally(() => pending.delete(promise));
  pending.add(promise);
  return promise;
}

export async function backgroundIdle() {
  while (pending.size > 0) await Promise.allSettled([...pending]);
}
