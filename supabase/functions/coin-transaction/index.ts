import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { checkRateLimit, getCorsHeaders, logStructured } from "../_shared/security.ts";

const ALLOWED_TYPES = new Set([
  'challenge_entry',
  'challenge_win',
  'challenge_refund',
  'level_up',
  'level_reward',
  'puzzle_reward',
  'hint_purchase',
  'level_skip',
  'daily_challenge',
  'ad_reward',
  'online_bet',
  'online_win',
  'online_refund',
  'store_purchase',
  'daily_bonus',
]);

const MAX_TRANSACTION_AMOUNT = 10000;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface TransactionRequest {
  action: 'deduct' | 'award' | 'refund';
  amount: number;
  type: string;
  description: string;
  matchId?: string;
  idempotencyKey?: string;
}

serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  const requestId = crypto.randomUUID();

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get user from JWT
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.slice(7).trim();
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Per-user rate limit: 30 coin transactions / minute
    const limit = checkRateLimit(`coin:${user.id}`, 30, 60_000);
    if (!limit.allowed) {
      logStructured("warn", "coin_tx_rate_limited", { requestId, userId: user.id });
      return new Response(JSON.stringify({ error: 'Too many requests, please wait' }), {
        status: 429,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          "Retry-After": String(limit.retryAfterSec),
        },
      });
    }

    const body: TransactionRequest = await req.json();
    const { action, amount, type, description, matchId, idempotencyKey } = body;

    // Validate request inputs strictly
    if (
      !action ||
      !['deduct', 'award', 'refund'].includes(action) ||
      typeof amount !== 'number' ||
      !Number.isInteger(amount) ||
      amount < 1 ||
      amount > MAX_TRANSACTION_AMOUNT ||
      typeof type !== 'string' ||
      !ALLOWED_TYPES.has(type) ||
      typeof description !== 'string' ||
      description.trim().length === 0 ||
      description.length > 200 ||
      (matchId !== undefined && (typeof matchId !== 'string' || !UUID_REGEX.test(matchId))) ||
      (idempotencyKey !== undefined && (typeof idempotencyKey !== 'string' || idempotencyKey.length > 100))
    ) {
      return new Response(JSON.stringify({ error: 'Invalid request parameters' }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Verify match ownership & exact stake/prize when a challenge match reference is provided
    if (matchId) {
      const { data: match, error: matchError } = await supabase
        .from('challenge_matches')
        .select('player_x_id, player_o_id, entry_fee, prize')
        .eq('id', matchId)
        .maybeSingle();

      if (matchError || !match || (match.player_x_id !== user.id && match.player_o_id !== user.id)) {
        return new Response(JSON.stringify({ error: 'Unauthorized match reference' }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (type === 'challenge_win' && amount > match.prize) {
        return new Response(JSON.stringify({ error: 'Invalid prize amount' }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if ((type === 'challenge_entry' || type === 'challenge_refund') && amount !== match.entry_fee) {
        return new Response(JSON.stringify({ error: 'Invalid entry fee amount' }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    }

    const cleanDescription = description.trim();
    const safeIdempotencyKey = idempotencyKey?.trim() || null;

    // Prefer atomic row-locked PostgreSQL RPC (ACID + FOR UPDATE + idempotency)
    const { data: rpcResult, error: rpcError } = await supabase.rpc('process_coin_transaction', {
      p_user_id: user.id,
      p_action: action,
      p_amount: amount,
      p_type: type,
      p_description: cleanDescription,
      p_reference_id: matchId || null,
      p_idempotency_key: safeIdempotencyKey,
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
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (rpcError && rpcError.message?.toLowerCase().includes('insufficient')) {
      return new Response(JSON.stringify({ error: 'Insufficient coins' }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fallback: optimistic concurrency check on user_progress if migration RPC is not yet deployed
    const { data: progress, error: progressError } = await supabase
      .from('user_progress')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (progressError || !progress) {
      return new Response(JSON.stringify({ error: 'User progress not found' }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let newBalance = progress.coins;
    let transactionAmount = amount;

    if (action === 'deduct') {
      if (progress.coins < amount) {
        return new Response(JSON.stringify({ error: 'Insufficient coins' }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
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
        headers: { ...corsHeaders, "Content-Type": "application/json" },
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
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    logStructured("error", "coin_tx_error", {
      requestId,
      message: error instanceof Error ? error.message : "Unknown error",
    });
    return new Response(JSON.stringify({ error: "Transaction failed" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
