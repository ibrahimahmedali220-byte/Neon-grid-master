import React, { useEffect, useState } from 'react';
import { Cloud, CloudOff, Mail, LogOut, CheckCircle2, ShieldCheck, Loader2 } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '@/integrations/supabase/client';
import NeonButton from './NeonButton';
import { toast } from 'sonner';

interface CloudAccountCardProps {
  userName: string;
  selectedAvatar: string;
}

export const CloudAccountCard: React.FC<CloudAccountCardProps> = ({
  userName,
  selectedAvatar,
}) => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);
  const [isAnonymous, setIsAnonymous] = useState(true);
  const [showAuthForm, setShowAuthForm] = useState(false);
  const [authMode, setAuthMode] = useState<'link' | 'signin'>('link');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const refreshAuthState = async () => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUserEmail(user.email || null);
        setIsAnonymous(Boolean(user.is_anonymous) || !user.email);
      } else {
        setUserEmail(null);
        setIsAnonymous(true);
      }
    } catch {
      setUserEmail(null);
      setIsAnonymous(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshAuthState();
    if (!isSupabaseConfigured) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user;
      setUserEmail(u?.email || null);
      setIsAnonymous(!u?.email || Boolean(u?.is_anonymous));
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setSubmitting(true);
    try {
      if (authMode === 'link') {
        // Upgrade current anonymous session so player keeps existing coins/progress
        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user && session.user.is_anonymous) {
          const { error } = await supabase.auth.updateUser({
            email: cleanEmail,
            password,
          });
          if (error) {
            // Fallback to signUp if linking requires confirmation or email already exists
            const { error: signUpErr } = await supabase.auth.signUp({
              email: cleanEmail,
              password,
            });
            if (signUpErr) throw signUpErr;
          }
        } else {
          const { error } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
          });
          if (error) throw error;
        }
        toast.success('Account linked! Check your email if verification is enabled.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (error) throw error;
        toast.success('Signed in! Cloud progress synced.');
      }

      setShowAuthForm(false);
      setPassword('');
      await refreshAuthState();
    } catch {
      toast.error(
        authMode === 'signin'
          ? 'Invalid email or password. Please try again.'
          : 'Could not save account. Please check your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!isSupabaseConfigured) {
      toast.error('Cloud backend is not configured yet.');
      return;
    }
    setSubmitting(true);
    try {
      const safeOrigin = /^https?:\/\//i.test(window.location.origin) ? window.location.origin : undefined;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: safeOrigin ? { redirectTo: safeOrigin } : undefined,
      });
      if (error) throw error;
    } catch {
      toast.error('Google sign-in is currently unavailable. Please try again.');
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    setSubmitting(true);
    try {
      await supabase.auth.signOut();
      // Return cleanly to silent guest mode
      await supabase.auth.signInAnonymously().catch(() => {});
      await refreshAuthState();
      toast.success('Signed out to Guest Mode');
    } catch {
      toast.error('Could not sign out');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="glass-card p-6 rounded-2xl neon-border-cyan scale-in space-y-4">
      <div className="flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary to-secondary flex items-center justify-center text-2xl shrink-0">
          {selectedAvatar || '👤'}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="font-orbitron text-xl font-bold text-foreground truncate">{userName}</h2>
          {loading ? (
            <p className="text-xs text-muted-foreground">Checking cloud save...</p>
          ) : !isSupabaseConfigured ? (
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <CloudOff className="w-3.5 h-3.5 text-amber-400" />
              <span>Local Save Active</span>
            </p>
          ) : !isAnonymous && userEmail ? (
            <p className="text-xs text-green-400 flex items-center gap-1.5 truncate">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">Cloud Saved • {userEmail}</span>
            </p>
          ) : (
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Cloud className="w-3.5 h-3.5 text-primary" />
              <span>Guest Session — Link account to save across devices</span>
            </p>
          )}
        </div>
      </div>

      {isSupabaseConfigured && !loading && (
        <>
          {!isAnonymous && userEmail ? (
            <div className="flex items-center justify-between pt-2 border-t border-border/50">
              <span className="text-xs text-muted-foreground flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Coins, rank &amp; unlocks protected
              </span>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/50 hover:bg-muted text-xs font-orbitron text-muted-foreground hover:text-foreground transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            </div>
          ) : (
            <div className="pt-2 border-t border-border/50 space-y-3">
              {!showAuthForm ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <NeonButton
                    onClick={() => {
                      setAuthMode('link');
                      setShowAuthForm(true);
                    }}
                    variant="primary"
                    size="sm"
                    className="w-full flex items-center justify-center gap-2"
                  >
                    <Mail className="w-4 h-4" />
                    Save with Email
                  </NeonButton>
                  <NeonButton
                    onClick={handleGoogleSignIn}
                    disabled={submitting}
                    variant="secondary"
                    size="sm"
                    className="w-full flex items-center justify-center gap-2"
                  >
                    {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
                    Google Save
                  </NeonButton>
                </div>
              ) : (
                <form onSubmit={handleEmailSubmit} className="space-y-3">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAuthMode('link')}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-orbitron transition-colors ${
                        authMode === 'link'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted/50 text-muted-foreground'
                      }`}
                    >
                      Save New Account
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuthMode('signin')}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-orbitron transition-colors ${
                        authMode === 'signin'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted/50 text-muted-foreground'
                      }`}
                    >
                      Sign In Existing
                    </button>
                  </div>

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email address"
                    required
                    className="w-full bg-muted/60 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (min 6 chars)"
                    minLength={6}
                    required
                    className="w-full bg-muted/60 border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                  />

                  <div className="flex gap-2">
                    <NeonButton
                      type="submit"
                      disabled={submitting}
                      variant="primary"
                      size="sm"
                      className="flex-1"
                    >
                      {submitting
                        ? 'Saving...'
                        : authMode === 'link'
                          ? 'Link & Save'
                          : 'Sign In'}
                    </NeonButton>
                    <NeonButton
                      type="button"
                      onClick={() => setShowAuthForm(false)}
                      variant="ghost"
                      size="sm"
                    >
                      Cancel
                    </NeonButton>
                  </div>
                </form>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default CloudAccountCard;
