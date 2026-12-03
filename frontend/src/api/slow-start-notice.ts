import { toast } from "sonner"

/**
 * The hosted API runs on a free plan that sleeps when idle and takes up to a
 * minute to wake. Without a hint, that looks like the app is broken, so when
 * any request is still waiting after a few seconds we show one calm notice
 * and remove it as soon as the API answers.
 */
const SLOW_AFTER_MS = 4000
const TOAST_ID = "slow-start"

let pending = 0
let timer: ReturnType<typeof setTimeout> | undefined

export function requestStarted() {
  pending += 1
  timer ??= setTimeout(() => {
    toast.loading("Waking up the server…", {
      id: TOAST_ID,
      description: "Free hosting sleeps when idle. This can take up to a minute.",
      duration: Infinity,
    })
  }, SLOW_AFTER_MS)
}

export function requestFinished() {
  pending = Math.max(0, pending - 1)
  if (pending > 0) return
  clearTimeout(timer)
  timer = undefined
  toast.dismiss(TOAST_ID)
}
