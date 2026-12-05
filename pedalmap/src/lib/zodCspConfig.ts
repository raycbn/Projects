import { config as configureZod } from 'zod'

// Disable Zod's Function/eval capability probe and JIT schema compilation.
// This keeps the application compatible with the strict production CSP.
configureZod({ jitless: true })
