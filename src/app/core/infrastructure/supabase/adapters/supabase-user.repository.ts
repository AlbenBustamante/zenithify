import { Injectable, inject } from '@angular/core';
import { UserRepositoryPort } from '../../../application/ports/outbound/user-repository-port';
import { User } from '../../../domain/entities';
import { SupabaseClientService } from '../supabase-client.service';
import { EntityMapper, ProfileRow } from '../mappers/entity-mapper';

@Injectable({ providedIn: 'root' })
export class SupabaseUserRepository implements UserRepositoryPort {
  private supabase = inject(SupabaseClientService).getClient();
  private table = 'profiles';

  async findById(id: string): Promise<User | null> {
    const [{ data, error }, sessionResult] = await Promise.all([
      this.supabase.from(this.table).select('*').eq('user_id', id).maybeSingle(),
      this.supabase.auth.getSession(),
    ]);

    if (error) throw error;

    const sessionUser = sessionResult.data.session?.user;
    const matchingAuthUser = sessionUser?.id === id ? sessionUser : null;

    if (!data && !matchingAuthUser) {
      return null;
    }

    const row = data as ProfileRow | null;
    const baseUser = EntityMapper.toUser(row, matchingAuthUser?.email ?? '', id);
    const metadata = matchingAuthUser?.user_metadata as Record<string, unknown> | undefined;
    const appMetadata = matchingAuthUser?.app_metadata as Record<string, unknown> | undefined;

    const authDisplayName = metadata?.['full_name'] ?? metadata?.['name'];
    const authAvatarUrl = metadata?.['avatar_url'] ?? metadata?.['picture'];
    const authProvider = appMetadata?.['provider'];

    return {
      ...baseUser,
      displayName:
        baseUser.displayName ??
        (typeof authDisplayName === 'string' && authDisplayName.trim() ? authDisplayName : undefined),
      avatarUrl:
        baseUser.avatarUrl ??
        (typeof authAvatarUrl === 'string' && authAvatarUrl.trim() ? authAvatarUrl : undefined),
      emailConfirmedAt: matchingAuthUser?.email_confirmed_at
        ? new Date(matchingAuthUser.email_confirmed_at)
        : undefined,
      lastSignInAt: matchingAuthUser?.last_sign_in_at
        ? new Date(matchingAuthUser.last_sign_in_at)
        : undefined,
      authProvider: typeof authProvider === 'string' ? authProvider : 'email',
      createdAt:
        baseUser.createdAt ??
        (matchingAuthUser?.created_at ? new Date(matchingAuthUser.created_at) : undefined),
    };
  }

  async findByEmail(email: string): Promise<User | null> {
    const { data } = await this.supabase.auth.getSession();
    const sessionUser = data.session?.user;
    if (!sessionUser || sessionUser.email?.toLowerCase() !== email.toLowerCase()) {
      return null;
    }
    return this.findById(sessionUser.id);
  }

  async update(user: Partial<User> & { id: string }): Promise<User> {
    const updates: Record<string, unknown> = {};
    if (user.displayName !== undefined) updates['display_name'] = user.displayName;
    if (user.avatarUrl !== undefined) updates['avatar_url'] = user.avatarUrl;
    if (user.defaultCurrency !== undefined) updates['default_currency'] = user.defaultCurrency;
    if (user.timezone !== undefined) updates['timezone'] = user.timezone;

    const { data, error } = await this.supabase
      .from(this.table)
      .update(updates)
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (error) throw error;

    const updated = await this.findById(user.id);
    if (updated) return updated;

    return EntityMapper.toUser(data as ProfileRow, user.email ?? '', user.id);
  }
}
