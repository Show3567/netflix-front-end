import { AuthService } from '../services/auth/auth.service';

/* The router waits for this, so the guards already know who is signed in. */
export const appInitializer = (authService: AuthService) => () =>
  authService.restoreSession();
