import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface TransactionRequest {
  action: 'deduct' | 'award' | 'refund';
  amount: number;
  type: string;
  description: string;
  matchId?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get user from JWT
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Invalid token' }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body: TransactionRequest = await req.json();
    const { action, amount, type, description, matchId } = body;

    // Validate request
    if (!action || !amount || amount <= 0 || !type || !description) {
      return new Response(JSON.stringify({ error: 'Invalid request' }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Get current user progress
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

    switch (action) {
      case 'deduct':
        if (progress.coins < amount) {
          return new Response(JSON.stringify({ error: 'Insufficient coins' }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        newBalance = progress.coins - amount;
        transactionAmount = -amount;
        break;
      
      case 'award':
      case 'refund':
        newBalance = progress.coins + amount;
        transactionAmount = amount;
        break;
      
      default:
        return new Response(JSON.stringify({ error: 'Invalid action' }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }

    // Update user progress
    const updateData: Record<string, number> = { coins: newBalance };
    if (action === 'deduct') {
      updateData.total_coins_spent = progress.total_coins_spent + amount;
    } else {
      updateData.total_coins_earned = progress.total_coins_earned + amount;
    }

    const { error: updateError } = await supabase
      .from('user_progress')
      .update(updateData)
      .eq('user_id', user.id);

    if (updateError) {
      console.error('Update error:', updateError);
      return new Response(JSON.stringify({ error: 'Failed to update balance' }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Log transaction
    await supabase.from('coin_transactions').insert({
      user_id: user.id,
      amount: transactionAmount,
      transaction_type: type,
      reference_id: matchId || null,
      description,
      balance_before: progress.coins,
      balance_after: newBalance,
    });

    return new Response(JSON.stringify({ 
      success: true, 
      newBalance,
      transaction: {
        amount: transactionAmount,
        type,
        description
      }
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Coin transaction error:", error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
