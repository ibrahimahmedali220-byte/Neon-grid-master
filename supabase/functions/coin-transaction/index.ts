import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  checkRateLimit,
  getClientIp,
  getCorsHeaders,
  logStructured,
  readJsonBodyWithLimit,
} from "../_shared/security.ts";

type TransactionAction = 'deduct' | 'award' | 'refund';

interface TransactionRule {
  action: TransactionAction;
  maxAmount: number;
  requiresMatchId?: boolean;
  perMinuteLimit?: number;
  dbWindowHours?: number;
  dbWindowMaxCount?: number;
}

// Strict server-side allowlist mapping every transaction type to its valid direction, max cap, and anti-abuse limits
const TRANSACTION_RULES: Record<string, TransactionRule> = {
  challenge_entry: { action: 'deduct', maxAmount: 1000, requiresMatchId: true },
  challenge_win: { action: 'award', maxAmount: 2000, requiresMatchId: true },
  challenge_refund: { action: 'refund', maxAmount: 1000, requiresMatchId: true },
  level_up: { action: 'award', maxAmount: 100, perMinuteLimit: 5 },
  level_reward: { action: 'award', maxAmount: 100, perMinuteLimit: 5 },
  puzzle_reward: { action: 'award', maxAmount: 60, perMinuteLimit: 15 },
  hint_purchase: { action: 'deduct', maxAmount: 30 },
  level_skip: { action: 'deduct', maxAmount: 50 },
  daily_challenge: { action: 'award', maxAmount: 50, dbWindowHours: 20, dbWindowMaxCount: 1 },
  daily_bonus: { action: 'award', maxAmount: 150, dbWindowHours: 20, dbWindowMaxCount: 1 },
  ad_reward: { action: 'award', maxAmount: 25, dbWindowHours: 1, dbWindowMaxCount: 6 },
  online_bet: { action: 'deduct', maxAmount: 1000, perMinuteLimit: 10 },
  online_win: { action: 'award', maxAmount: 2000, perMinuteLimit: 10 },
  online_refund: { action: 'refund', maxAmount: 1000, perMinuteLimit: 10 },
  store_purchase: { action: 'deduct', maxAmount: 1000 },
};

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IDEMPOTENCY_REGEX = /^[a-zA-Z0-9:_-]{4,100}$/;

interface TransactionRequest {
  action: TransactionAction;
  amount: number;
  type: string;
  description: string;
  matchId?: string;
  idempotencyKey?: string;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  const requestId = crypto.randomUUID();
  const jsonHeaders = { ...corsHeaders, "Content-Type": "application/json" };

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: jsonHeaders,
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseServiceKey) {
      logStructured("error", "coin_tx_misconfigured", { requestId });
      return new Response(JSON.stringify({ error: 'Service temporarily unavailable' }), {
        status: 503,
        headers: jsonHeaders,
      });
    }

    // Per-IP coarse abuse shield before auth lookup
    const ipLimit = checkRateLimit(`coin-ip:${getClientIp(req)}`, 60, 60_000);
    if (!ipLimit.allowed) {
      logStructured("warn", "coin_tx_ip_rate_limited", { requestId });
      return new Response(JSON.stringify({ error: 'Too many requests, please wait' }), {
        status: 429,
        headers: { ...jsonHeaders, "Retry-After": String(ipLimit.retryAfterSec) },
      });
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get user from verified JWT
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: jsonHeaders,
      });
    }

    const token = authHeader.slice(7).trim();
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: jsonHeaders,
      });
    }

    // Per-user rate limit: 25 coin transactions / minute
    const limit = checkRateLimit(`coin:${user.id}`, 25, 60_000);
    if (!limit.allowed) {
      logStructured("warn", "coin_tx_rate_limited", { requestId, userId: user.id });
      return new Response(JSON.stringify({ error: 'Too many requests, please wait' }), {
        status: 429,
        headers: { ...jsonHeaders, "Retry-After": String(limit.retryAfterSec) },
      });
    }

    // Parse & bound JSON body
    const parsed = await readJsonBodyWithLimit<TransactionRequest>(req, 8_192);
    if (!parsed.ok) {
      return new Response(JSON.stringify({ error: parsed.error }), {
        status: parsed.status,
        headers: jsonHeaders,
      });
    }

    const { action, amount, type, description, matchId, idempotencyKey } = parsed.data;
    const rule = typeof type === 'string' ? TRANSACTION_RULES[type] : undefined;

    // Strict input & policy validation
    if (
      !rule ||
      action !== rule.action ||
      typeof amount !== 'number' ||
      !Number.isInteger(amount) ||
      amount < 1 ||
      amount > rule.maxAmount ||
      typeof description !== 'string' ||
      description.trim().length === 0 ||
      description.length > 200 ||
      (rule.requiresMatchId && (!matchId || typeof matchId !== 'string' || !UUID_REGEX.test(matchId))) ||
      (matchId !== undefined && (typeof matchId !== 'string' || !UUID_REGEX.test(matchId))) ||
      (idempotencyKey !== undefined && (typeof idempotencyKey !== 'string' || !IDEMPOTENCY_REGEX.test(idempotencyKey.trim())))
    ) {
      logStructured("warn", "coin_tx_invalid_params", { requestId, userId: user.id, type, action });
      return new Response(JSON.stringify({ error: 'Invalid request parameters' }), {
        status: 400,
        headers: jsonHeaders,
      });
    }

    // Per-type burst rate limit (anti-farming)
    if (rule.perMinuteLimit) {
      const typeLimit = checkRateLimit(`coin:${user.id}:${type}`, rule.perMinuteLimit, 60_000);
      if (!typeLimit.allowed) {
        logStructured("warn", "coin_tx_type_rate_limited", { requestId, userId: user.id, type });
        return new Response(JSON.stringify({ error: 'Reward claim limit reached, please wait' }), {
          status: 429,
          headers: { ...jsonHeaders, "Retry-After": String(typeLimit.retryAfterSec) },
        });
      }
    }

    // Persistent DB-backed cooldown window check for daily/ad rewards (survives cold starts)
    if (rule.dbWindowHours && rule.dbWindowMaxCount) {
      const sinceIso = new Date(Date.now() - rule.dbWindowHours * 60 * 60 * 1000).toISOString();
      const { count: recentCount, error: countError } = await supabase
        .from('coin_transactions')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('transaction_type', type)
        .gte('created_at', sinceIso);

      if (countError) {
        logStructured("error", "coin_tx_window_check_failed", { requestId, userId: user.id, type });
        return new Response(JSON.stringify({ error: 'Unable to verify reward eligibility' }), {
          status: 503,
          headers: jsonHeaders,
        });
      }

      if ((recentCount || 0) >= rule.dbWindowMaxCount) {
        logStructured("warn", "coin_tx_duplicate_reward_blocked", { requestId, userId: user.id, type });
        return new Response(JSON.stringify({ error: 'Reward already claimed for this period' }), {
          status: 429,
          headers: jsonHeaders,
        });
      }
    }

    // Deterministic server-generated idempotency keys for challenge matches prevent replay & double claims
    let effectiveIdempotencyKey: string | null = idempotencyKey?.trim() || null;

    if (matchId) {
      const { data: match, error: matchError } = await supabase
        .from('challenge_matches')
        .select('player_x_id, player_o_id, player_x_paid, player_o_paid, entry_fee, prize, status, winner')
        .eq('id', matchId)
        .maybeSingle();

      const isPlayerX = match?.player_x_id === user.id;
      const isPlayerO = match?.player_o_id === user.id;

      if (matchError || !match || (!isPlayerX && !isPlayerO)) {
        return new Response(JSON.stringify({ error: 'Unauthorized match reference' }), {
          status: 403,
          headers: jsonHeaders,
        });
      }

      if (type === 'challenge_win') {
        const isWinner = (match.winner === 'X' && isPlayerX) || (match.winner === 'O' && isPlayerO);
        if (
          match.status !== 'completed' ||
          !match.player_x_paid ||
          !match.player_o_paid ||
          !isWinner ||
          amount !== match.prize
        ) {
          logStructured("warn", "coin_tx_invalid_challenge_win", {
            requestId,
            userId: user.id,
            matchId,
          });
          return new Response(JSON.stringify({ error: 'Match win not verified for prize claim' }), {
            status: 403,
            headers: jsonHeaders,
          });
        }
        effectiveIdempotencyKey = `challenge_win:${matchId}`;
      } else if (type === 'challenge_entry') {
        if (amount !== match.entry_fee) {
          return new Response(JSON.stringify({ error: 'Invalid entry fee amount' }), {
            status: 400,
            headers: jsonHeaders,
          });
        }
        effectiveIdempotencyKey = `challenge_entry:${matchId}:${user.id}`;
      } else if (type === 'challenge_refund') {
        const hasPaid = isPlayerX ? match.player_x_paid : match.player_o_paid;
        const isWinOutcome = match.status === 'completed' && (match.winner === 'X' || match.winner === 'O');
        if (!hasPaid || isWinOutcome || amount !== match.entry_fee) {
          logStructured("warn", "coin_tx_invalid_challenge_refund", {
            requestId,
            userId: user.id,
            matchId,
          });
          return new Response(JSON.stringify({ error: 'Match is not eligible for refund' }), {
            status: 403,
            headers: jsonHeaders,
          });
        }
        effectiveIdempotencyKey = `challenge_refund:${matchId}:${user.id}`;
      }
    }

    const cleanDescription = description.trim();

    // Prefer atomic row-locked PostgreSQL RPC (ACID + FOR UPDATE + idempotency)
    const { data: rpcResult, error: rpcError } = await supabase.rpc('process_coin_transaction', {
      p_user_id: user.id,
      p_action: action,
      p_amount: amount,
      p_type: type,
      p_description: cleanDescription,
      p_reference_id: matchId || null,
      p_idempotency_key: effectiveIdempotencyKey,
    });

    if (!rpcError && Array.isArray(rpcResult) && rpcResult[0]) {
      const row = rpcResult[0] as { new_balance: number; duplicate: boolean };
      const signedAmount = action === 'deduct' ? -amount : amount;
      logStructured("info", "coin_tx_processed", {
        requestId,
        userId: user.id,
        action,
        type,
        amount: signedAmount,
        duplicate: row.duplicate,
      });

      return new Response(JSON.stringify({
        success: true,
        newBalance: row.new_balance,
        duplicate: row.duplicate,
        transaction: {
          amount: signedAmount,
          type,
          description: cleanDescription,
        },
      }), {
        headers: jsonHeaders,
      });
    }

    if (rpcError && rpcError.message?.toLowerCase().includes('insufficient')) {
      return new Response(JSON.stringify({ error: 'Insufficient coins' }), {
        status: 400,
        headers: jsonHeaders,
      });
    }

    // Fallback when process_coin_transaction RPC is not yet migrated: enforce idempotency + optimistic concurrency
    if (effectiveIdempotencyKey) {
      const { data: existingTx } = await supabase
        .from('coin_transactions')
        .select('balance_after')
        .eq('user_id', user.id)
        .eq('idempotency_key', effectiveIdempotencyKey)
        .maybeSingle();

      if (existingTx) {
        return new Response(JSON.stringify({
          success: true,
          newBalance: existingTx.balance_after,
          duplicate: true,
          transaction: {
            amount: action === 'deduct' ? -amount : amount,
            type,
            description: cleanDescription,
          },
        }), {
          headers: jsonHeaders,
        });
      }
    }

    const { data: progress, error: progressError } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (progressError || !progress) {
      return new Response(JSON.stringify({ error: 'User progress not found' }), {
        status: 404,
        headers: jsonHeaders,
      });
    }

    let newBalance = progress.coins;
    let transactionAmount = amount;

    if (action === 'deduct') {
      if (progress.coins < amount) {
        return new Response(JSON.stringify({ error: 'Insufficient coins' }), {
          status: 400,
          headers: jsonHeaders,
        });
      }
      newBalance = progress.coins - amount;
      transactionAmount = -amount;
    } else {
      newBalance = progress.coins + amount;
      transactionAmount = amount;
    }

    const updateData: Record<string, number> = { coins: newBalance };
    if (action === 'deduct') {
      updateData.total_coins_spent = progress.total_coins_spent + amount;
    } else {
      updateData.total_coins_earned = progress.total_coins_earned + amount;
    }

    const { data: updatedRows, error: updateError } = await supabase
      .from('user_progress')
      .update(updateData)
      .eq('user_id', user.id)
      .eq('coins', progress.coins)
      .select('coins');

    if (updateError || !updatedRows || updatedRows.length === 0) {
      logStructured("warn", "coin_tx_conflict", { requestId, userId: user.id });
      return new Response(JSON.stringify({ error: 'Failed to update balance, please retry' }), {
        status: 409,
        headers: jsonHeaders,
      });
    }

    await supabase.from('coin_transactions').insert({
      user_id: user.id,
      amount: transactionAmount,
      transaction_type: type,
      reference_id: matchId || null,
      description: cleanDescription,
      balance_before: progress.coins,
      balance_after: newBalance,
      ...(effectiveIdempotencyKey ? { idempotency_key: effectiveIdempotencyKey } : {}),
    });

    logStructured("info", "coin_tx_processed_fallback", {
      requestId,
      userId: user.id,
      action,
      type,
      amount: transactionAmount,
    });

    return new Response(JSON.stringify({
      success: true,
      newBalance,
      transaction: {
        amount: transactionAmount,
        type,
        description: cleanDescription,
      },
    }), {
      headers: jsonHeaders,
    });

  } catch (error) {
    logStructured("error", "coin_tx_error", {
      requestId,
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return new Response(JSON.stringify({ error: "Transaction failed" }), {
      status: 500,
      headers: jsonHeaders,
    });
  }
});
