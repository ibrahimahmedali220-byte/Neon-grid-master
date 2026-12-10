import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Plus, Pencil, Trash2, Users, Brain, Search, Save, X, ShieldAlert } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { soundSystem } from '@/lib/soundSystem';
import NeonButton from '@/components/game/NeonButton';
import { useToast } from '@/hooks/use-toast';
import type { BrainPuzzle } from '@/lib/puzzleStore';
import type { Profile } from '@/lib/socialStore';
import { sanitizeTextInput } from '@/lib/resilience';

interface AdminPanelScreenProps {
  onBack: () => void;
}

type AdminTab = 'puzzles' | 'users';

interface PuzzleForm {
  level: number;
  category: string;
  question: string;
  answer: string;
  options: string;
  hint1: string;
  hint2: string;
  hint3: string;
  difficulty: string;
  timer_seconds: string;
  coins_reward: number;
}

const emptyForm: PuzzleForm = {
  level: 1, category: 'logic', question: '', answer: '', options: '',
  hint1: '', hint2: '', hint3: '', difficulty: 'easy', timer_seconds: '', coins_reward: 10,
};

const AdminPanelScreen: React.FC<AdminPanelScreenProps> = ({ onBack }) => {
  const [tab, setTab] = useState<AdminTab>('puzzles');
  const [puzzles, setPuzzles] = useState<BrainPuzzle[]>([]);
  const [users, setUsers] = useState<Profile[]>([]);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PuzzleForm>(emptyForm);
  const [loading, setLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    let active = true;
    const verifyAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const allowed = user?.app_metadata?.role === 'admin';
      if (!active) return;
      setIsAdmin(allowed);
      if (allowed) {
        loadPuzzles();
        loadUsers();
      }
    };
    verifyAdmin();
    return () => { active = false; };
  }, []);

  const loadPuzzles = async () => {
    const { data } = await supabase.from('brain_puzzles').select('*').order('level', { ascending: true }).limit(200);
    setPuzzles((data || []).map(p => ({ ...p, options: p.options as string[] | null })) as BrainPuzzle[]);
  };

  const loadUsers = async () => {
    const { data } = await supabase.from('profiles').select('*').order('created_at', { ascending: false }).limit(200);
    setUsers((data || []) as Profile[]);
  };

  const handleSave = async () => {
    const cleanQuestion = sanitizeTextInput(form.question, 500);
    const cleanAnswer = sanitizeTextInput(form.answer, 200);
    if (!cleanQuestion || !cleanAnswer) {
      toast({ title: 'Missing fields', description: 'Question and answer are required.', variant: 'destructive' });
      return;
    }

    const ALLOWED_CATEGORIES = ['logic', 'math', 'visual', 'word', 'memory', 'pattern'];
    const ALLOWED_DIFFICULTIES = ['easy', 'medium', 'hard', 'expert'];
    const safeLevel = Math.min(1000, Math.max(1, Math.trunc(Number(form.level) || 1)));
    const safeCoinsReward = Math.min(500, Math.max(0, Math.trunc(Number(form.coins_reward) || 10)));
    const parsedTimer = form.timer_seconds ? Math.trunc(Number(form.timer_seconds)) : null;
    const safeTimer = parsedTimer !== null && Number.isFinite(parsedTimer)
      ? Math.min(600, Math.max(5, parsedTimer))
      : null;
    const safeOptions = form.options
      ? form.options
          .split(',')
          .map((o) => sanitizeTextInput(o, 120))
          .filter(Boolean)
          .slice(0, 6)
      : null;

    setLoading(true);
    const payload = {
      level: safeLevel,
      category: ALLOWED_CATEGORIES.includes(form.category) ? form.category : 'logic',
      question: cleanQuestion,
      answer: cleanAnswer,
      options: safeOptions && safeOptions.length > 0 ? safeOptions : null,
      hint1: sanitizeTextInput(form.hint1, 200) || null,
      hint2: sanitizeTextInput(form.hint2, 200) || null,
      hint3: sanitizeTextInput(form.hint3, 200) || null,
      difficulty: ALLOWED_DIFFICULTIES.includes(form.difficulty) ? form.difficulty : 'easy',
      timer_seconds: safeTimer,
      coins_reward: safeCoinsReward,
    };

    let error;
    if (editingId) {
      ({ error } = await supabase.from('brain_puzzles').update(payload).eq('id', editingId));
    } else {
      ({ error } = await supabase.from('brain_puzzles').insert(payload));
    }
    setLoading(false);

    if (error) {
      toast({ title: 'Error', description: 'Unable to save puzzle. Verify your admin permissions and level number.', variant: 'destructive' });
    } else {
      toast({ title: '✅ Saved!', description: editingId ? 'Puzzle updated.' : 'Puzzle created.' });
      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
      loadPuzzles();
    }
  };

  const handleEdit = (p: BrainPuzzle) => {
    setForm({
      level: p.level, category: p.category, question: p.question, answer: p.answer,
      options: p.options ? p.options.join(', ') : '',
      hint1: p.hint1 || '', hint2: p.hint2 || '', hint3: p.hint3 || '',
      difficulty: p.difficulty, timer_seconds: p.timer_seconds?.toString() || '', coins_reward: p.coins_reward,
    });
    setEditingId(p.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from('brain_puzzles').delete().eq('id', id);
    if (error) {
      toast({ title: 'Error', description: 'Unable to delete puzzle.', variant: 'destructive' });
    } else {
      toast({ title: '🗑️ Deleted' });
      loadPuzzles();
    }
  };

  const filteredPuzzles = puzzles.filter(p =>
    p.question.toLowerCase().includes(search.toLowerCase()) ||
    p.category.includes(search.toLowerCase()) ||
    p.level.toString().includes(search)
  );

  const filteredUsers = users.filter(u =>
    u.username?.toLowerCase().includes(search.toLowerCase()) ||
    u.player_id?.includes(search)
  );

  if (isAdmin === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-purple-900/20 p-4">
        <div className="flex items-center gap-3 pb-4 border-b border-border">
          <motion.button onClick={() => { soundSystem.playClick(); onBack(); }} className="p-2 rounded-full bg-card/80 border border-border" whileTap={{ scale: 0.9 }}>
            <ArrowLeft className="w-5 h-5 text-primary" />
          </motion.button>
          <h1 className="font-orbitron text-xl font-bold">Admin Panel</h1>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <div className="glass-card p-6 rounded-2xl max-w-sm w-full text-center space-y-3 border border-destructive/40">
            <ShieldAlert className="w-12 h-12 text-destructive mx-auto" />
            <h2 className="font-orbitron text-lg font-bold text-foreground">Admin Access Required</h2>
            <p className="text-sm text-muted-foreground">
              Only authorized admin accounts can view or edit puzzles.
            </p>
            <NeonButton onClick={onBack} variant="secondary" size="md" className="w-full">
              Go Back
            </NeonButton>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-purple-900/20">
      {/* Header */}
      <div className="flex items-center gap-3 p-4 border-b border-border">
        <motion.button onClick={() => { soundSystem.playClick(); onBack(); }} className="p-2 rounded-full bg-card/80 border border-border" whileTap={{ scale: 0.9 }}>
          <ArrowLeft className="w-5 h-5 text-primary" />
        </motion.button>
        <h1 className="font-orbitron text-xl font-bold">Admin Panel</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-4">
        {(['puzzles', 'users'] as AdminTab[]).map(t => (
          <motion.button key={t} onClick={() => { setTab(t); setSearch(''); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-orbitron text-sm transition-all ${
              tab === t ? 'bg-primary/20 border border-primary text-primary' : 'bg-card/50 border border-border text-muted-foreground'
            }`}
            whileTap={{ scale: 0.95 }}
          >
            {t === 'puzzles' ? <Brain className="w-4 h-4" /> : <Users className="w-4 h-4" />}
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </motion.button>
        ))}
      </div>

      {/* Search + Add */}
      <div className="flex gap-2 px-4 pb-2">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search..." className="w-full pl-10 pr-4 py-2 rounded-xl bg-card/50 border border-border text-sm outline-none focus:border-primary" />
        </div>
        {tab === 'puzzles' && (
          <motion.button onClick={() => { setShowForm(true); setEditingId(null); setForm(emptyForm); }}
            className="px-4 py-2 rounded-xl bg-green-500/20 border border-green-500/50 text-green-400 flex items-center gap-1 text-sm font-medium"
            whileTap={{ scale: 0.95 }}
          >
            <Plus className="w-4 h-4" /> Add
          </motion.button>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto px-4 pb-4">
        {tab === 'puzzles' && !showForm && (
          <div className="space-y-2">
            {filteredPuzzles.map(p => (
              <motion.div key={p.id} className="glass-card p-3 rounded-xl flex items-start gap-3" layout>
                <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center font-orbitron text-sm font-bold text-purple-400">{p.level}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{p.question}</p>
                  <div className="flex gap-2 mt-1">
                    <span className="text-xs px-1.5 py-0.5 rounded bg-primary/20 text-primary">{p.category}</span>
                    <span className="text-xs px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-400">{p.difficulty}</span>
                    <span className="text-xs text-muted-foreground">{p.coins_reward}🪙</span>
                  </div>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => handleEdit(p)} className="p-1.5 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30"><Pencil className="w-3.5 h-3.5" /></button>
                  <button onClick={() => handleDelete(p.id)} className="p-1.5 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30"><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              </motion.div>
            ))}
            {filteredPuzzles.length === 0 && <p className="text-center text-muted-foreground py-8">No puzzles found.</p>}
          </div>
        )}

        {tab === 'puzzles' && showForm && (
          <motion.div className="glass-card p-4 rounded-2xl space-y-3" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-orbitron text-lg font-bold">{editingId ? 'Edit Puzzle' : 'New Puzzle'}</h3>
              <button onClick={() => { setShowForm(false); setEditingId(null); }} className="p-1.5 rounded-lg bg-card border border-border"><X className="w-4 h-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-muted-foreground">Level</label>
                <input type="number" value={form.level} onChange={e => setForm({ ...form, level: parseInt(e.target.value) || 1 })} className="w-full p-2 rounded-lg bg-card/50 border border-border text-sm outline-none focus:border-primary" />
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Category</label>
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full p-2 rounded-lg bg-card/50 border border-border text-sm outline-none">
                  {['logic', 'math', 'visual', 'word', 'memory', 'pattern'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Difficulty</label>
                <select value={form.difficulty} onChange={e => setForm({ ...form, difficulty: e.target.value })} className="w-full p-2 rounded-lg bg-card/50 border border-border text-sm outline-none">
                  {['easy', 'medium', 'hard', 'expert'].map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-muted-foreground">Coins Reward</label>
                <input type="number" value={form.coins_reward} onChange={e => setForm({ ...form, coins_reward: parseInt(e.target.value) || 10 })} className="w-full p-2 rounded-lg bg-card/50 border border-border text-sm outline-none focus:border-primary" />
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Question</label>
              <textarea value={form.question} onChange={e => setForm({ ...form, question: e.target.value })} rows={2} className="w-full p-2 rounded-lg bg-card/50 border border-border text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Answer</label>
              <input value={form.answer} onChange={e => setForm({ ...form, answer: e.target.value })} className="w-full p-2 rounded-lg bg-card/50 border border-border text-sm outline-none focus:border-primary" />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Options (comma-separated, leave empty for text input)</label>
              <input value={form.options} onChange={e => setForm({ ...form, options: e.target.value })} placeholder="Option A, Option B, Option C, Option D" className="w-full p-2 rounded-lg bg-card/50 border border-border text-sm outline-none focus:border-primary" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {(['hint1', 'hint2', 'hint3'] as const).map((hintKey, idx) => (
                <div key={hintKey}>
                  <label className="text-xs text-muted-foreground">Hint {idx + 1}</label>
                  <input value={form[hintKey]} onChange={e => setForm({ ...form, [hintKey]: e.target.value })} className="w-full p-2 rounded-lg bg-card/50 border border-border text-sm outline-none focus:border-primary" />
                </div>
              ))}
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Timer (seconds, leave empty for no timer)</label>
              <input value={form.timer_seconds} onChange={e => setForm({ ...form, timer_seconds: e.target.value })} className="w-full p-2 rounded-lg bg-card/50 border border-border text-sm outline-none focus:border-primary" />
            </div>
            <NeonButton onClick={handleSave} variant="primary" size="md" className="w-full" disabled={loading}>
              <Save className="w-4 h-4 mr-2 inline" /> {loading ? 'Saving...' : 'Save Puzzle'}
            </NeonButton>
          </motion.div>
        )}

        {tab === 'users' && (
          <div className="space-y-2">
            {filteredUsers.map(u => (
              <div key={u.id} className="glass-card p-3 rounded-xl flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-primary font-bold text-sm">
                  {u.username?.charAt(0)?.toUpperCase() || '?'}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm">{u.username}</p>
                  <p className="text-xs text-muted-foreground">ID: {u.player_id} • {u.is_online ? '🟢 Online' : '⚪ Offline'}</p>
                </div>
              </div>
            ))}
            {filteredUsers.length === 0 && <p className="text-center text-muted-foreground py-8">No users found.</p>}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminPanelScreen;
