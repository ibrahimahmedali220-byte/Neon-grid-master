import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  checkRateLimit,
  getClientIp,
  getCorsHeaders,
  logStructured,
  timingSafeEqual,
} from '../_shared/security.ts';

// Sample puzzles to seed - first 30
const SEED_PUZZLES = [
  { level: 1, category: 'logic', question: "I speak without a mouth and hear without ears. I have no body, but I come alive with wind. What am I?", options: ['Echo', 'Ghost', 'Wind', 'Shadow'], answer: 'Echo', hint1: 'It repeats sounds', hint2: 'Found in mountains', hint3: 'Bounces back', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 2, category: 'math', question: "If you have 3 apples and take away 2, how many apples do YOU have?", options: ['1', '2', '3', '0'], answer: '2', hint1: 'Read carefully', hint2: 'You TOOK them', hint3: 'You have what you took', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 3, category: 'logic', question: "What has keys but no locks, space but no room, and you can enter but can't go inside?", options: ['House', 'Keyboard', 'Piano', 'Car'], answer: 'Keyboard', hint1: 'You use it daily', hint2: 'Has letters', hint3: 'Computer accessory', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 4, category: 'word', question: "What word becomes shorter when you add two letters to it?", options: ['Long', 'Short', 'Brief', 'Small'], answer: 'Short', hint1: 'Add "er"', hint2: 'Ironic answer', hint3: 'Short + er = ?', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 5, category: 'math', question: "A farmer has 17 sheep. All but 9 die. How many sheep are left?", options: ['8', '9', '17', '0'], answer: '9', hint1: 'Read it again', hint2: '"All but 9"', hint3: '9 survive', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 6, category: 'logic', question: "What can travel around the world while staying in a corner?", options: ['Internet', 'Stamp', 'Letter', 'Plane'], answer: 'Stamp', hint1: 'Found on mail', hint2: 'Corner of envelope', hint3: 'Postal item', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 7, category: 'math', question: "How many times can you subtract 5 from 25?", options: ['5', '1', '4', 'Infinite'], answer: '1', hint1: 'Think about it', hint2: 'After first subtraction...', hint3: '25-5=20, not 25 anymore', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 8, category: 'pattern', question: "What comes next: 2, 6, 12, 20, 30, ?", options: ['40', '42', '44', '38'], answer: '42', hint1: 'Find the differences', hint2: '4, 6, 8, 10...', hint3: 'Add 12 to 30', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 9, category: 'logic', question: "What has a head and a tail but no body?", options: ['Snake', 'Coin', 'Arrow', 'Fish'], answer: 'Coin', hint1: 'Two sides', hint2: 'Flip it', hint3: 'Money related', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 10, category: 'word', question: "What is the beginning of eternity, the end of time and space?", options: ['Death', 'God', 'E', 'Nothing'], answer: 'E', hint1: 'Think about letters', hint2: 'Eternity starts with...', hint3: 'Time ends with...', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 11, category: 'math', question: "If there are 3 cups and you take away 2, how many cups do you have?", options: ['1', '2', '3', '0'], answer: '2', hint1: 'You took them', hint2: 'They are with you now', hint3: 'Same as apple puzzle', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 12, category: 'logic', question: "What gets wetter the more it dries?", options: ['Sponge', 'Towel', 'Soap', 'Sun'], answer: 'Towel', hint1: 'Used after bath', hint2: 'Absorbs water', hint3: 'Dries things off', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 13, category: 'pattern', question: "What comes next: J, F, M, A, M, J, ?", options: ['J', 'A', 'S', 'O'], answer: 'J', hint1: 'Think calendar', hint2: 'Months of year', hint3: 'July', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 14, category: 'math', question: "Which weighs more: a pound of feathers or a pound of bricks?", options: ['Feathers', 'Bricks', 'Same', 'Cannot compare'], answer: 'Same', hint1: 'Both are pounds', hint2: 'Weight is same', hint3: 'Trick question', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 15, category: 'logic', question: "What can you catch but never throw?", options: ['Ball', 'Cold', 'Fish', 'Frisbee'], answer: 'Cold', hint1: 'An illness', hint2: 'Common in winter', hint3: 'You get sick', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 16, category: 'word', question: "What has four fingers and a thumb but isn't alive?", options: ['Hand', 'Glove', 'Robot', 'Statue'], answer: 'Glove', hint1: 'Worn on hand', hint2: 'Keeps hands warm', hint3: 'Not a body part', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 17, category: 'math', question: "What is half of 2+2?", options: ['1', '2', '3', '4'], answer: '3', hint1: 'Order of operations', hint2: 'Half of 2 = 1', hint3: '1 + 2 = 3', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 18, category: 'logic', question: "What has many teeth but can't bite?", options: ['Shark', 'Comb', 'Lion', 'Saw'], answer: 'Comb', hint1: 'Hair styling', hint2: 'Plastic or metal', hint3: 'Morning routine', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 19, category: 'pattern', question: "What comes next: 1, 1, 2, 3, 5, 8, ?", options: ['11', '12', '13', '15'], answer: '13', hint1: 'Add previous two', hint2: 'Fibonacci sequence', hint3: '5 + 8 = ?', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 20, category: 'logic', question: "What can run but never walks, has a mouth but never talks?", options: ['Clock', 'River', 'Car', 'Wind'], answer: 'River', hint1: 'Natural water body', hint2: 'Flows continuously', hint3: 'Has a mouth where it meets sea', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 21, category: 'math', question: "A doctor gives you 3 pills and tells you to take one every half hour. How long will they last?", options: ['90 minutes', '60 minutes', '30 minutes', '1.5 hours'], answer: '60 minutes', hint1: 'Take first immediately', hint2: 'Then 30 min, then 30 min', hint3: '0 + 30 + 30 = 60', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 22, category: 'logic', question: "What building has the most stories?", options: ['Skyscraper', 'Library', 'Hospital', 'Hotel'], answer: 'Library', hint1: 'Think about word play', hint2: 'Stories = ?', hint3: 'Books have stories', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 23, category: 'word', question: "What word is spelled wrong in every dictionary?", options: ['Dictionary', 'Wrong', 'Mistake', 'Error'], answer: 'Wrong', hint1: 'Read the question again', hint2: 'The word is in the question', hint3: 'Wrong is spelled W-R-O-N-G', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 24, category: 'math', question: "If you multiply all numbers on a phone keypad, what do you get?", options: ['1000000', '362880', '0', '100'], answer: '0', hint1: 'List all numbers', hint2: 'One number is special', hint3: 'Anything × 0 = 0', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 25, category: 'logic', question: "What goes up but never comes down?", options: ['Rocket', 'Age', 'Balloon', 'Temperature'], answer: 'Age', hint1: 'Every year increases', hint2: 'Cannot decrease', hint3: 'Related to time', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 26, category: 'pattern', question: "What comes next: O, T, T, F, F, S, S, ?", options: ['E', 'N', 'T', 'O'], answer: 'E', hint1: 'Numbers in words', hint2: 'One, Two, Three...', hint3: 'Eight', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 27, category: 'math', question: "How many birthdays does the average person have?", options: ['1', '70', '80', 'Depends'], answer: '1', hint1: 'Day you were born', hint2: 'Only happens once', hint3: 'Date repeats, birth doesn\'t', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 28, category: 'logic', question: "What has one eye but cannot see?", options: ['Cyclops', 'Needle', 'Camera', 'Storm'], answer: 'Needle', hint1: 'Used in sewing', hint2: 'Thread goes through', hint3: 'The hole is called an eye', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 29, category: 'word', question: "What 5-letter word becomes shorter when you add 2 letters?", options: ['Small', 'Short', 'Brief', 'Quick'], answer: 'Short', hint1: 'Add ER to it', hint2: 'Short + er', hint3: 'Becomes shorter', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 30, category: 'math', question: "If you're running a race and pass the person in 2nd place, what place are you in?", options: ['1st', '2nd', '3rd', '4th'], answer: '2nd', hint1: 'You passed 2nd place', hint2: 'You take their position', hint3: 'Not 1st yet', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
];

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  const requestId = crypto.randomUUID();

  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return new Response(
      JSON.stringify({ success: false, error: 'Method not allowed' }),
      { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }

  // Per-IP brute-force protection on admin seed endpoint
  const rate = checkRateLimit(`seed-ip:${getClientIp(req)}`, 5, 60_000);
  if (!rate.allowed) {
    return new Response(
      JSON.stringify({ success: false, error: 'Too many requests' }),
      {
        status: 429,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json',
          'Retry-After': String(rate.retryAfterSec),
        },
      }
    );
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !supabaseServiceKey) {
      logStructured('error', 'seed_puzzles_misconfigured', { requestId });
      return new Response(
        JSON.stringify({ success: false, error: 'Service unavailable' }),
        { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const authHeader = req.headers.get('Authorization') || '';
    const expected = `Bearer ${supabaseServiceKey}`;

    if (!timingSafeEqual(authHeader, expected)) {
      logStructured('warn', 'seed_puzzles_unauthorized', { requestId });
      return new Response(
        JSON.stringify({ success: false, error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check if puzzles already exist
    const { count } = await supabase
      .from('brain_puzzles')
      .select('*', { count: 'exact', head: true });

    if (count && count > 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: `Puzzles already seeded. Found ${count} puzzles.` 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Seed puzzles
    const { data, error } = await supabase
      .from('brain_puzzles')
      .insert(SEED_PUZZLES)
      .select();

    if (error) {
      logStructured('error', 'seed_puzzles_insert_failed', { requestId, code: error.code });
      throw error;
    }

    logStructured('info', 'seed_puzzles_completed', { requestId, count: data.length });

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: `Seeded ${data.length} puzzles successfully!`,
        count: data.length
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    logStructured('error', 'seed_puzzles_error', {
      requestId,
      message: error instanceof Error ? error.message : 'Unknown error',
    });
    return new Response(
      JSON.stringify({ success: false, error: 'Failed to seed puzzles' }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
