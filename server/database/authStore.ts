import { AuthUser, UserId } from '../../src/types';

export type GoogleUserIdentity = {
  subject: string;
  email: string;
  displayName: string;
  avatarUrl?: string;
};

/** A verified address whose account on record belongs to another Google subject id. */
export class AccountConflictError extends Error {
  constructor() {
    super('The Google account does not match the one on record.');
    this.name = 'AccountConflictError';
  }
}

export interface AuthStore {
  getUserById(id: UserId): Promise<AuthUser | null>;
  upsertGoogleUser(identity: GoogleUserIdentity): Promise<AuthUser>;
}
