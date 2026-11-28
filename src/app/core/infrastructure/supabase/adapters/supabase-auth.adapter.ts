import { Injectable, inject } from '@angular/core';
import type { User as SupabaseAuthUser } from '@supabase/supabase-js';
import { AuthPort } from '../../../application/ports/inbound/auth-port';
import { User } from '../../../domain/entities';
import { SupabaseClientService } from '../supabase-client.service';

@Injectable({ providedIn: 'root' })
export class SupabaseAuthAdapter implements AuthPort {
  private supabase = inject(SupabaseClientService).getClient();

  async signInWithEmail(email: string, password: string): Promise<User> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;
    if (!data.user) throw new Error('User not found after sign in');

    return this.mapAuthUser(data.user, email);
  }

  async signUpWithEmail(
    email: string,
    password: string,
    displayName?: string,
  ): Promise<User | null> {
    const { data, error } = await this.supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: displayName },
      },
    });

    if (error) throw error;

    if (!data.user || !data.session) return null;

    const mapped = this.mapAuthUser(data.user, email);
    return {
      ...mapped,
      displayName: mapped.displayName ?? displayName,
    };
  }

  async signInWithGoogle(): Promise<void> {
    const { error } = await this.supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
      },
    });

    if (error) throw error;
  }

  async signOut(): Promise<void> {
    const { error } = await this.supabase.auth.signOut();
    if (error) throw error;
  }

  async getCurrentUser(): Promise<User | null> {
    const session = await this.supabase.auth.getSession();
    const authUser = session.data.session?.user;
    if (!authUser) return null;

    return this.mapAuthUser(authUser);
  }

  onAuthStateChange(callback: (user: User | null) => void): () => void {
    return this.supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) {
        callback(null);
        return;
      }

      callback(this.mapAuthUser(session.user));
    }).data.subscription.unsubscribe;
  }

  async resetPassword(email: string): Promise<void> {
    const { error } = await this.supabase.auth.resetPasswordForEmail(email);
    if (error) throw error;
  }

  async updatePassword(newPassword: string): Promise<void> {
    const { error } = await this.supabase.auth.updateUser({ password: newPassword });
    if (error) throw error;
  }

  private mapAuthUser(authUser: SupabaseAuthUser, fallbackEmail = ''): User {
    const metadata = authUser.user_metadata as Record<string, unknown> | undefined;
    const appMetadata = authUser.app_metadata as Record<string, unknown> | undefined;

    const rawDisplayName = metadata?.['full_name'] ?? metadata?.['name'];
    const rawAvatarUrl = metadata?.['avatar_url'] ?? metadata?.['picture'];
    const rawProvider = appMetadata?.['provider'];

    return {
      id: authUser.id,
      email: authUser.email ?? fallbackEmail,
      displayName: typeof rawDisplayName === 'string' && rawDisplayName.trim() ? rawDisplayName : undefined,
      avatarUrl: typeof rawAvatarUrl === 'string' && rawAvatarUrl.trim() ? rawAvatarUrl : undefined,
      emailConfirmedAt: authUser.email_confirmed_at ? new Date(authUser.email_confirmed_at) : undefined,
      lastSignInAt: authUser.last_sign_in_at ? new Date(authUser.last_sign_in_at) : undefined,
      authProvider: typeof rawProvider === 'string' ? rawProvider : 'email',
      createdAt: authUser.created_at ? new Date(authUser.created_at) : undefined,
    };
  }
}
