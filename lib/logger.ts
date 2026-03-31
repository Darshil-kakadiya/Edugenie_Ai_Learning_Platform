export const logger = {
  error: (msg: string, err: any) => {
    console.error(`[SELF-HEALING]: ${msg}`, err)
    // Here we can send to Sentry in the future
  },
  info: (msg: string) => {
    console.log(`[SELF-HEALING]: ${msg}`)
  }
}
