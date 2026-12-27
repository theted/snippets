import { z } from 'zod';

// Zod compiles schemas with eval where it may. The Content-Security-Policy (nginx.conf)
// doesn't allow that, and even asking counts as a violation. Has to be imported first:
// a schema decides when it is made.
z.config({ jitless: true });
