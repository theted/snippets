import type { NavigateOptions, To } from 'react-router';

// Under <BrowserRouter>, navigate() returns nothing. Its type allows for a promise because of the
// data routers, which this app does not use; React Router suggests narrowing it like this.
declare module 'react-router' {
  interface NavigateFunction {
    (to: To, options?: NavigateOptions): void;
    (delta: number): void;
  }
}
