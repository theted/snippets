import { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AppConfig } from '../config';
import { GoogleAuthService } from '../auth/google';
import { AccountConflictError } from '../database/authStore';
import { clearAuthSessionCookie, getSessionUser, setAuthSessionCookie } from '../auth/session';

const googleCredentialSchema = z.object({
  credential: z.string().min(1, 'Google credential is required.'),
});

export const registerAuthRoutes = async (
  app: FastifyInstance,
  config: AppConfig,
  googleAuthService?: GoogleAuthService,
) => {
  app.get('/auth/session', async (request, reply) => {
    if (!config.auth.google.enabled || !googleAuthService) {
      return {
        authEnabled: false,
        user: null,
      };
    }

    const user = await getSessionUser(request, config, googleAuthService);

    if (!user && request.cookies[config.auth.sessionCookie.name]) {
      clearAuthSessionCookie(reply, config);
    }

    return {
      authEnabled: true,
      user,
    };
  });

  app.post('/auth/google', async (request, reply) => {
    if (!config.auth.google.enabled || !googleAuthService) {
      reply.status(404);
      return {
        errors: ['Google auth is not enabled for this API.'],
      };
    }

    try {
      const body = googleCredentialSchema.parse(request.body);
      const verifiedIdentity = await googleAuthService.verifyGoogleCredential(body.credential);
      const user = await googleAuthService.upsertGoogleUser(verifiedIdentity);

      setAuthSessionCookie(reply, config, { userId: user.id });

      return {
        authEnabled: true,
        user,
      };
    } catch (error) {
      if (error instanceof AccountConflictError) {
        // No address in the log. The answer is the same as for any other failure.
        request.log.warn('Google sign-in refused: the account does not match the one on record for its address.');
      }

      reply.status(401);
      return {
        errors: ['Google sign-in did not work. Try again, or contact the site owner if it keeps failing.'],
      };
    }
  });

  app.post('/auth/logout', async (_request, reply) => {
    if (!config.auth.google.enabled) {
      return {
        authEnabled: false,
        user: null,
      };
    }

    clearAuthSessionCookie(reply, config);

    return {
      authEnabled: true,
      user: null,
    };
  });
};
