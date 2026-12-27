import { and, eq } from 'drizzle-orm';
import { AuthUser, UserId } from '../../src/types';
import { DrizzleDb } from './db';
import { UserRow, userIdentities, users } from './schema';
import { AuthStore, GoogleUserIdentity } from './authStore';

const mapUserRow = (row: UserRow): AuthUser => {
  return {
    id:          row.id,
    email:       row.email,
    displayName: row.displayName,
    avatarUrl:   row.avatarUrl ?? undefined,
  };
};

export const createPostgresAuthStore = (db: DrizzleDb): AuthStore => {
  return {
    async getUserById(id: UserId): Promise<AuthUser | null> {
      const [row] = await db
        .select()
        .from(users)
        .where(eq(users.id, id))
        .limit(1);

      return row ? mapUserRow(row) : null;
    },

    async upsertGoogleUser(identity: GoogleUserIdentity): Promise<AuthUser> {
      return db.transaction(async (tx) => {
        const profile = {
          displayName: identity.displayName,
          avatarUrl:   identity.avatarUrl ?? null,
          updatedAt:   new Date(),
        };

        // Google's subject id is the stable key.
        const [known] = await tx
          .select({ userId: userIdentities.userId })
          .from(userIdentities)
          .where(and(
            eq(userIdentities.provider, 'google'),
            eq(userIdentities.providerSubject, identity.subject),
          ))
          .limit(1);

        if (known) {
          const [user] = await tx.update(users).set(profile).where(eq(users.id, known.userId)).returning();
          await tx
            .update(userIdentities)
            .set({ email: identity.email, updatedAt: new Date() })
            .where(and(
              eq(userIdentities.provider, 'google'),
              eq(userIdentities.providerSubject, identity.subject),
            ));
          return mapUserRow(user);
        }

        const [user] = await tx
          .insert(users)
          .values({ email: identity.email, ...profile })
          .onConflictDoUpdate({ target: users.email, set: profile })
          .returning();

        const [claimed] = await tx
          .select({ subject: userIdentities.providerSubject })
          .from(userIdentities)
          .where(and(eq(userIdentities.provider, 'google'), eq(userIdentities.userId, user.id)))
          .limit(1);

        if (claimed) {
          throw new Error('This email address belongs to a different Google account.');
        }

        await tx.insert(userIdentities).values({
          userId:          user.id,
          provider:        'google',
          providerSubject: identity.subject,
          email:           identity.email,
        });

        return mapUserRow(user);
      });
    },
  };
};
