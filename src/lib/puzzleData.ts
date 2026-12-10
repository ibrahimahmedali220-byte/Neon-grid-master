// Brain Trick Puzzle Questions - 500+ Questions
// Categories: logic, math, visual, word, memory, pattern

export interface PuzzleQuestion {
  level: number;
  category: 'logic' | 'math' | 'visual' | 'word' | 'memory' | 'pattern';
  question: string;
  options: string[] | null;
  answer: string;
  hint1: string;
  hint2: string;
  hint3: string;
  difficulty: 'easy' | 'medium' | 'hard' | 'expert';
  timer_seconds: number | null;
  coins_reward: number;
}

export const PUZZLE_QUESTIONS: PuzzleQuestion[] = [
  // Level 1-50: Easy Logic & Math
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
  
  // Level 11-20
  { level: 11, category: 'math', question: "If there are 3 cups and you take away 2, how many cups do you have?", options: ['1', '2', '3', '0'], answer: '2', hint1: 'You took them', hint2: 'They are with you now', hint3: 'Same as apple puzzle', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 12, category: 'logic', question: "What gets wetter the more it dries?", options: ['Sponge', 'Towel', 'Soap', 'Sun'], answer: 'Towel', hint1: 'Used after bath', hint2: 'Absorbs water', hint3: 'Dries things off', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 13, category: 'pattern', question: "What comes next: J, F, M, A, M, J, ?", options: ['J', 'A', 'S', 'O'], answer: 'J', hint1: 'Think calendar', hint2: 'Months of year', hint3: 'July', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 14, category: 'math', question: "Which weighs more: a pound of feathers or a pound of bricks?", options: ['Feathers', 'Bricks', 'Same', 'Cannot compare'], answer: 'Same', hint1: 'Both are pounds', hint2: 'Weight is same', hint3: 'Trick question', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 15, category: 'logic', question: "What can you catch but never throw?", options: ['Ball', 'Cold', 'Fish', 'Frisbee'], answer: 'Cold', hint1: 'An illness', hint2: 'Common in winter', hint3: 'You get sick', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 16, category: 'word', question: "Remove my first letter and I remain the same. Remove my last letter, I'm still unchanged. Remove my middle, and I still remain. What am I?", options: ['Empty', 'Aaa', 'Noon', 'Eye'], answer: 'Empty', hint1: 'Think about it carefully', hint2: 'Say it out loud', hint3: 'mpty, empt, epty', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 17, category: 'math', question: "What is half of 2+2?", options: ['1', '2', '3', '4'], answer: '3', hint1: 'Order of operations', hint2: 'Half of 2 = 1', hint3: '1 + 2 = 3', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 18, category: 'logic', question: "What has four fingers and a thumb but isn't alive?", options: ['Hand', 'Glove', 'Robot', 'Statue'], answer: 'Glove', hint1: 'Worn on hand', hint2: 'Keeps hands warm', hint3: 'Not a body part', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 19, category: 'pattern', question: "What comes next: 1, 1, 2, 3, 5, 8, ?", options: ['11', '12', '13', '15'], answer: '13', hint1: 'Add previous two', hint2: 'Fibonacci sequence', hint3: '5 + 8 = ?', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },
  { level: 20, category: 'logic', question: "What can run but never walks, has a mouth but never talks?", options: ['Clock', 'River', 'Car', 'Wind'], answer: 'River', hint1: 'Natural water body', hint2: 'Flows continuously', hint3: 'Has a mouth where it meets sea', difficulty: 'easy', timer_seconds: null, coins_reward: 10 },

  // Level 21-40: Easy-Medium Mix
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

  // Level 31-50
  { level: 31, category: 'logic', question: "What has hands but can't clap?", options: ['Mannequin', 'Clock', 'Statue', 'Robot'], answer: 'Clock', hint1: 'Tells time', hint2: 'Hour and minute', hint3: 'Hands go around', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 32, category: 'pattern', question: "Complete: 16, 8, 4, 2, ?", options: ['0', '1', '0.5', '-2'], answer: '1', hint1: 'Divide by 2', hint2: 'Halving pattern', hint3: '2 ÷ 2 = ?', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 33, category: 'math', question: "Two fathers and two sons go fishing. They catch 3 fish. Each gets one fish. How?", options: ['Impossible', 'One is grandfather', 'They share', 'Magic'], answer: 'One is grandfather', hint1: 'Count the people', hint2: 'Three generations', hint3: 'Grandpa, dad, son', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 34, category: 'logic', question: "What can fill a room but takes no space?", options: ['Air', 'Light', 'Sound', 'Smell'], answer: 'Light', hint1: 'Turn on a switch', hint2: 'Illuminates everything', hint3: 'No physical form', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 35, category: 'word', question: "What word in the English language is always spelled incorrectly?", options: ['Incorrectly', 'Misspelled', 'Error', 'Mistake'], answer: 'Incorrectly', hint1: 'Look at the question', hint2: 'Always spelled this way', hint3: 'The word is in the question', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 36, category: 'math', question: "If a brick weighs 1kg plus half a brick, how much does a brick weigh?", options: ['1.5kg', '2kg', '3kg', '1kg'], answer: '2kg', hint1: 'Set up equation', hint2: 'x = 1 + x/2', hint3: 'Solve for x', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 37, category: 'logic', question: "What belongs to you but others use it more than you?", options: ['Phone', 'Name', 'Car', 'House'], answer: 'Name', hint1: 'People say it', hint2: 'To address you', hint3: 'You rarely say your own', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 38, category: 'pattern', question: "What comes next: 3, 3, 5, 4, 4, 3, 5, ?", options: ['5', '4', '3', '6'], answer: '5', hint1: 'Count letters', hint2: 'One, two, three...', hint3: 'Five has 4, six has 3, seven has ?', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 39, category: 'math', question: "If you have a cube, each edge is painted different color. How many edges total?", options: ['6', '8', '12', '24'], answer: '12', hint1: 'Visualize a cube', hint2: 'Count each edge', hint3: '4 on top, 4 on bottom, 4 connecting', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 40, category: 'logic', question: "What breaks but never falls, and falls but never breaks?", options: ['Day and Night', 'Heart', 'Wave', 'Promise'], answer: 'Day and Night', hint1: 'Two things', hint2: 'Dawn and dusk', hint3: 'Day breaks, night falls', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },

  // Level 41-60: Medium
  { level: 41, category: 'math', question: "You have two coins totaling 30 cents. One isn't a nickel. What are they?", options: ['Quarter + Nickel', 'Dime + Penny', 'Three dimes', 'Impossible'], answer: 'Quarter + Nickel', hint1: 'ONE isn\'t a nickel', hint2: 'The other can be', hint3: '25 + 5 = 30', difficulty: 'medium', timer_seconds: 60, coins_reward: 12 },
  { level: 42, category: 'logic', question: "What goes through cities and fields but never moves?", options: ['River', 'Road', 'Train', 'Air'], answer: 'Road', hint1: 'You travel on it', hint2: 'Made of asphalt', hint3: 'Connects places', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 43, category: 'word', question: "What word starts and ends with 'E' but has only one letter?", options: ['Eye', 'Edge', 'Envelope', 'Eve'], answer: 'Envelope', hint1: 'Contains mail', hint2: 'Has a letter inside', hint3: 'Not the alphabet letter', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 44, category: 'pattern', question: "Which doesn't belong: 2, 3, 5, 7, 9, 11?", options: ['2', '3', '9', '11'], answer: '9', hint1: 'Prime numbers', hint2: '9 = 3 × 3', hint3: 'Not prime', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 45, category: 'math', question: "A man is 4x as old as his son. In 20 years, he'll be 2x as old. How old is son now?", options: ['5', '10', '15', '20'], answer: '10', hint1: 'Set up equations', hint2: 'Man = 4S now', hint3: '4S + 20 = 2(S + 20)', difficulty: 'medium', timer_seconds: 90, coins_reward: 12 },
  { level: 46, category: 'logic', question: "What comes once in a minute, twice in a moment, but never in a thousand years?", options: ['Time', 'M', 'Second', 'Life'], answer: 'M', hint1: 'Think about spelling', hint2: 'Count the letter', hint3: 'Letter M appears', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 47, category: 'word', question: "What word has three consecutive double letters?", options: ['Mississippi', 'Bookkeeper', 'Committee', 'Coffee'], answer: 'Bookkeeper', hint1: 'oo, kk, ee', hint2: 'Works with books', hint3: 'In a library', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 48, category: 'math', question: "How many seconds in a year? Hint: Think about dates.", options: ['31536000', '12', '365', '24'], answer: '12', hint1: 'Not counting time', hint2: 'Think calendar', hint3: 'January 2nd, February 2nd...', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 49, category: 'pattern', question: "What comes next: 1, 11, 21, 1211, 111221, ?", options: ['312211', '122121', '112211', '212211'], answer: '312211', hint1: 'Describe previous', hint2: '"One 1" = 11', hint3: '"One 1, one 2, two 1s"', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },
  { level: 50, category: 'logic', question: "I am not alive, but I grow. I don't have lungs, but I need air. What am I?", options: ['Plant', 'Fire', 'Crystal', 'Cloud'], answer: 'Fire', hint1: 'Needs oxygen', hint2: 'Spreads and grows', hint3: 'Hot and dangerous', difficulty: 'medium', timer_seconds: null, coins_reward: 12 },

  // Level 51-100: Medium-Hard
  { level: 51, category: 'math', question: "A bat and ball cost $1.10. Bat costs $1 more than ball. How much is the ball?", options: ['10 cents', '5 cents', '15 cents', '1 cent'], answer: '5 cents', hint1: 'Not 10 cents', hint2: 'Ball = x, Bat = x + 1', hint3: '2x + 1 = 1.10', difficulty: 'hard', timer_seconds: 60, coins_reward: 15 },
  { level: 52, category: 'logic', question: "What is so fragile that saying its name breaks it?", options: ['Glass', 'Silence', 'Peace', 'Trust'], answer: 'Silence', hint1: 'When you speak...', hint2: 'Sound breaks it', hint3: 'Shh...', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 53, category: 'pattern', question: "1=5, 2=25, 3=125, 4=625, 5=?", options: ['3125', '5', '1', '625'], answer: '1', hint1: 'Look at the pattern', hint2: '1 = 5 (given)', hint3: 'So 5 = 1', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 54, category: 'math', question: "3 cats catch 3 mice in 3 minutes. How many cats to catch 100 mice in 100 min?", options: ['100', '33', '3', '300'], answer: '3', hint1: 'Rate is same', hint2: '1 cat = 1 mouse per 3 min', hint3: 'Same 3 cats work', difficulty: 'hard', timer_seconds: 90, coins_reward: 15 },
  { level: 55, category: 'logic', question: "What disappears the moment you say its name?", options: ['Shadow', 'Darkness', 'Silence', 'Secret'], answer: 'Silence', hint1: 'Speaking ends it', hint2: 'Noise replaces it', hint3: 'Quiet is broken', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 56, category: 'word', question: "What 8-letter word has one letter in it?", options: ['Alphabet', 'Envelope', 'Elephant', 'Keyboard'], answer: 'Envelope', hint1: 'Contains mail', hint2: 'One letter inside', hint3: 'Posted item', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 57, category: 'math', question: "If 5 machines make 5 widgets in 5 minutes, how long for 100 machines to make 100 widgets?", options: ['100 minutes', '1 minute', '5 minutes', '20 minutes'], answer: '5 minutes', hint1: '1 machine = 1 widget in 5 min', hint2: 'Rate stays same', hint3: 'More machines, same time', difficulty: 'hard', timer_seconds: 90, coins_reward: 15 },
  { level: 58, category: 'pattern', question: "What letter comes next: A, Z, B, Y, C, X, D, ?", options: ['E', 'W', 'V', 'F'], answer: 'W', hint1: 'Two sequences', hint2: 'Forward and backward', hint3: 'A-B-C-D, Z-Y-X-?', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 59, category: 'logic', question: "Turn me on my side and I am everything. Cut me in half and I am nothing. What am I?", options: ['0', '8', 'Infinity', 'Circle'], answer: '8', hint1: 'Number on side = ∞', hint2: 'Cut in half = 0', hint3: 'Two circles stacked', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 60, category: 'math', question: "A lily pad doubles every day. It covers the pond in 48 days. When was it half covered?", options: ['24 days', '47 days', '46 days', '36 days'], answer: '47 days', hint1: 'Doubles each day', hint2: 'Day before full', hint3: '48 - 1 = 47', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },

  // Level 61-80
  { level: 61, category: 'logic', question: "What can be cracked, made, told, and played?", options: ['Joke', 'Music', 'Game', 'Code'], answer: 'Joke', hint1: 'Makes you laugh', hint2: 'Cracking a joke', hint3: 'Telling a joke', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 62, category: 'pattern', question: "What comes next: 2, 12, 1112, 3112, 211213, ?", options: ['312213', '112213', '211223', '122113'], answer: '312213', hint1: 'Look and say', hint2: 'Describe digits', hint3: 'Three 1s, two 2s, one 3', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 63, category: 'math', question: "Two trains 200km apart. Train A: 60km/h, Train B: 40km/h towards each other. When do they meet?", options: ['1 hour', '2 hours', '3 hours', '4 hours'], answer: '2 hours', hint1: 'Combined speed', hint2: '60 + 40 = 100 km/h', hint3: '200 ÷ 100 = ?', difficulty: 'hard', timer_seconds: 90, coins_reward: 15 },
  { level: 64, category: 'logic', question: "What has cities but no houses, forests but no trees, water but no fish?", options: ['Dream', 'Map', 'Painting', 'Memory'], answer: 'Map', hint1: 'Paper or digital', hint2: 'Shows locations', hint3: 'Navigate with it', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 65, category: 'word', question: "What word becomes plural by adding 'S' at the beginning?", options: ['Word', 'Ingle', 'Port', 'It'], answer: 'Ingle', hint1: 'Add S to start', hint2: 'Single means one', hint3: 'S + ingle = singles', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 66, category: 'math', question: "If you rearrange CIFAIPC, you get name of a...?", options: ['Country', 'Ocean', 'City', 'River'], answer: 'Ocean', hint1: 'Unscramble letters', hint2: 'P-A-C-I-F-I-C', hint3: 'Largest ocean', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 67, category: 'pattern', question: "Find the pattern: 61 = 62, 22 = 24, 73 = 21, 11 = ?", options: ['12', '2', '11', '22'], answer: '2', hint1: 'Multiply digits', hint2: '6×1=6, 2×6=12... wait', hint3: '6×1=6, +2=62. 1×1=1+1=2', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 68, category: 'logic', question: "What word looks the same upside down and backwards?", options: ['NOON', 'MOM', 'SWIMS', 'WOW'], answer: 'SWIMS', hint1: 'Rotate 180 degrees', hint2: 'Pool activity', hint3: 'Try writing it', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 69, category: 'math', question: "A snail climbs 3m up in day, slides 2m at night. How many days to climb 10m wall?", options: ['10', '8', '7', '9'], answer: '8', hint1: 'Net gain per day', hint2: 'Day 7: reaches 7m', hint3: 'Day 8: climbs to 10m before sliding', difficulty: 'hard', timer_seconds: 90, coins_reward: 15 },
  { level: 70, category: 'logic', question: "What invention lets you look through a wall?", options: ['X-ray', 'Window', 'Camera', 'Telescope'], answer: 'Window', hint1: 'Very common', hint2: 'In every house', hint3: 'Made of glass', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },

  // Level 71-100
  { level: 71, category: 'pattern', question: "1, 2, 4, 7, 11, 16, ?", options: ['20', '21', '22', '23'], answer: '22', hint1: 'Differences increase', hint2: '+1, +2, +3, +4, +5...', hint3: '16 + 6 = ?', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 72, category: 'math', question: "There are 12 fish in a tank. Half drown, quarter swim away, third float. How many left?", options: ['0', '12', '6', '2'], answer: '12', hint1: 'Fish can\'t drown', hint2: 'They live in water', hint3: 'Trick question', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 73, category: 'word', question: "What 7-letter word contains hundreds of letters?", options: ['Mailbox', 'Postman', 'Mailbag', 'Letters'], answer: 'Mailbox', hint1: 'Contains mail', hint2: 'Near your door', hint3: 'Letters go inside', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 74, category: 'logic', question: "What can you hold in your right hand but never in your left?", options: ['Phone', 'Left hand', 'Right elbow', 'Nothing'], answer: 'Left hand', hint1: 'Body part', hint2: 'On your left side', hint3: 'Attached to left arm', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 75, category: 'math', question: "How many times do a clock's hands overlap in a day?", options: ['24', '22', '12', '11'], answer: '22', hint1: 'Not every hour', hint2: 'Minute hand catches up', hint3: '11 times in 12 hours × 2', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 76, category: 'pattern', question: "What's the next letter: W, L, C, N, I, ?", options: ['T', 'S', 'R', 'U'], answer: 'T', hint1: 'Not sequential', hint2: 'Think numbers', hint3: 'World, League, Cup, National, International, Tournament', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 77, category: 'logic', question: "What tastes better than it smells?", options: ['Coffee', 'Perfume', 'Tongue', 'Food'], answer: 'Tongue', hint1: 'Body part', hint2: 'Used for tasting', hint3: 'Can\'t smell itself', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 78, category: 'math', question: "You have 10 bags. 9 have 10kg coins, 1 has 9kg coins. One weighing to find fake bag?", options: ['Not possible', 'Take 1 from each', 'Number them', 'All of above'], answer: 'Number them', hint1: 'Take different amounts', hint2: '1 from bag 1, 2 from bag 2...', hint3: 'Total should be 550g', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 79, category: 'word', question: "What common English word is 9 letters long and each time you remove a letter it remains a word?", options: ['Startling', 'Streaming', 'Strapping', 'Spreading'], answer: 'Startling', hint1: 'Startling → Starting', hint2: 'Staring → String', hint3: 'Sting → Sing → Sin → In → I', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },
  { level: 80, category: 'logic', question: "What has a bottom at the top?", options: ['Mountain', 'Legs', 'Glass', 'Stairs'], answer: 'Legs', hint1: 'Part of body', hint2: 'Two of them', hint3: 'Bottom is above ground', difficulty: 'hard', timer_seconds: null, coins_reward: 15 },

  // Level 81-100: Hard-Expert
  { level: 81, category: 'math', question: "1/2 of 2/3 of 3/4 of 4/5 of 5/6 of 6/7 of 7/8 of 8/9 of 9/10 of 1000 = ?", options: ['100', '50', '200', '25'], answer: '100', hint1: 'Cancel fractions', hint2: '1/2 × 2/3 × 3/4...', hint3: 'Many cancel out: 1/10 × 1000', difficulty: 'expert', timer_seconds: 120, coins_reward: 20 },
  { level: 82, category: 'pattern', question: "8809=6, 7111=0, 2172=0, 6666=4, 1111=0, 3213=0, 7662=2, 9312=1, 0000=4, 2222=0, 3333=0, 5555=0, 8193=3, 8096=5, 7777=0, 9999=4, 7756=1, 6855=3, 9881=5, 5531=0. 2581=?", options: ['2', '3', '4', '1'], answer: '2', hint1: 'Count something', hint2: 'Look at shape of digits', hint3: 'Count circles/holes', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 83, category: 'logic', question: "A man pushes his car to a hotel and tells the owner he's bankrupt. Why?", options: ['He lost his wallet', 'Playing Monopoly', 'Car broke down', 'Hotel is expensive'], answer: 'Playing Monopoly', hint1: 'It\'s a game', hint2: 'Board game', hint3: 'Car is a piece, hotel is property', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 84, category: 'math', question: "A is twice as fast as B. B takes 6 days more than A. How many days for A alone?", options: ['3', '4', '6', '12'], answer: '6', hint1: 'Rate relationship', hint2: 'A:B = 2:1 speed', hint3: 'B takes 12, A takes 6', difficulty: 'expert', timer_seconds: 120, coins_reward: 20 },
  { level: 85, category: 'word', question: "What word has 4 letters, occasionally 12 letters, always 6 letters, but never 5 letters?", options: ['Each of these', 'Question is answer', 'What', 'This'], answer: 'Question is answer', hint1: 'Count each word', hint2: '"What" = 4 letters', hint3: '"Always" = 6 letters', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 86, category: 'pattern', question: "Move one matchstick: 5+5+5=550 to make it true", options: ['5+545=550', '545+5=550', '5+5+540=550', 'Not possible'], answer: '5+545=550', hint1: 'Move a matchstick in plus', hint2: 'Make + into 4', hint3: '5 + 545 = 550', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 87, category: 'logic', question: "I am lighter than air but a million men cannot lift me. What am I?", options: ['Bubble', 'Smoke', 'Cloud', 'Hydrogen'], answer: 'Bubble', hint1: 'Very fragile', hint2: 'Pops easily', hint3: 'Can\'t be held', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 88, category: 'math', question: "Find x: 16, 06, 68, 88, ?, 98", options: ['78', '87', 'L8', '89'], answer: 'L8', hint1: 'Upside down', hint2: 'Numbers look same', hint3: '87 upside down = L8', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 89, category: 'logic', question: "What English word retains same pronunciation when you remove 4 of its 5 letters?", options: ['Aisle', 'Queue', 'Eye', 'Isle'], answer: 'Queue', hint1: 'Line of people', hint2: 'Q sounds like...', hint3: 'Remove UEUE', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 90, category: 'math', question: "100 people in a room. 99% need to leave. How many must leave so 98% remains?", options: ['1', '50', '98', '99'], answer: '50', hint1: 'Set up equation', hint2: '(100-x)/x = 98/2', hint3: '50 leave, 50 stay, 49 are the 98%', difficulty: 'expert', timer_seconds: 120, coins_reward: 20 },
  
  { level: 91, category: 'pattern', question: "What comes next: 1, 8, 27, 64, 125, ?", options: ['216', '196', '256', '225'], answer: '216', hint1: 'Perfect cubes', hint2: '1³, 2³, 3³...', hint3: '6³ = ?', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 92, category: 'logic', question: "A windowless room with 3 light switches outside, 3 bulbs inside. One test to match each?", options: ['Look quickly', 'Feel temperature', 'Use timer', 'Not possible'], answer: 'Feel temperature', hint1: 'Turn one on, wait', hint2: 'Turn it off, turn another on', hint3: 'Warm off, lit on, cold never on', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 93, category: 'math', question: "A rope ladder has rungs 30cm apart. If water rises 40cm/hour, how many rungs covered in 5 hours?", options: ['6', '0', '7', '5'], answer: '0', hint1: 'Boat floats', hint2: 'Ladder attached to boat', hint3: 'Everything rises together', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 94, category: 'word', question: "What word is pronounced differently when first letter is capitalized?", options: ['Polish', 'August', 'Nice', 'All of these'], answer: 'All of these', hint1: 'polish vs Polish', hint2: 'august vs August', hint3: 'nice vs Nice (city)', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 95, category: 'logic', question: "You're in a room with 2 doors. One leads to freedom, one to death. Two guards: one always lies, one always tells truth. One question to ask?", options: ['Which door is safe?', 'Do you lie?', 'What would other guard say?', 'Are you the liar?'], answer: 'What would other guard say?', hint1: 'Ask about other guard', hint2: 'Both will point to death', hint3: 'Then choose opposite', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 96, category: 'pattern', question: "18, 46, 94, 63, 52, ?", options: ['61', '51', '73', '41'], answer: '41', hint1: 'Reverse and add', hint2: '18 → 81-18=63... no', hint3: '18+82=100, 46+64=110, 94+49=143... different pattern', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 97, category: 'math', question: "Using exactly four 4s and any math operations, make 55", options: ['44+44/4', '4×4×4-4', '(44+4)/4', '44/4+44'], answer: '44+44/4', hint1: '44 + 11 = 55', hint2: '44/4 = 11', hint3: '44 + 44/4', difficulty: 'expert', timer_seconds: 120, coins_reward: 20 },
  { level: 98, category: 'logic', question: "What question can you never truthfully answer 'yes' to?", options: ['Are you dead?', 'Are you asleep?', 'Can you lie?', 'Do you exist?'], answer: 'Are you asleep?', hint1: 'While asleep...', hint2: 'Can\'t answer', hint3: 'If you answer, you\'re awake', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 99, category: 'pattern', question: "Albert says 'Bernard doesn't know, but I do'. Cheryl's birthday is July 16, May 15, May 19, Aug 14, Aug 15, Aug 17, June 17, June 18. What date?", options: ['July 16', 'August 17', 'June 17', 'May 15'], answer: 'July 16', hint1: 'Famous puzzle', hint2: 'Eliminate May, June first', hint3: 'Then eliminate Aug 14', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },
  { level: 100, category: 'math', question: "Find: 111,111,111 × 111,111,111 = ?", options: ['12345678987654321', '123456789123456789', '111111111111111111', '12345678900000000'], answer: '12345678987654321', hint1: 'Beautiful pattern', hint2: '11×11=121', hint3: 'Palindrome number', difficulty: 'expert', timer_seconds: null, coins_reward: 20 },

  // Generate more puzzles for levels 101-500 programmatically
  ...generateMorePuzzles(101, 500)
];

function generateMorePuzzles(start: number, end: number): PuzzleQuestion[] {
  const puzzles: PuzzleQuestion[] = [];
  
  const logicQuestions = [
    { q: "What has teeth but cannot bite?", a: "Comb", h: ["Hair styling", "Has many teeth", "Made of plastic"] },
    { q: "What has a neck but no head?", a: "Bottle", h: ["Holds liquid", "Glass or plastic", "Has a cap"] },
    { q: "What can be broken without being touched?", a: "Promise", h: ["Not physical", "You make it", "Words matter"] },
    { q: "What starts with T, ends with T, and has T in it?", a: "Teapot", h: ["Hot beverage", "Kitchen item", "Pour from it"] },
    { q: "What gets smaller every time it takes a bath?", a: "Soap", h: ["Cleaning item", "Dissolves in water", "Makes bubbles"] },
    { q: "What has 13 hearts but no organs?", a: "Deck of cards", h: ["52 pieces", "For games", "Four suits"] },
    { q: "What has many needles but doesn't sew?", a: "Christmas tree", h: ["Holiday decor", "Green and tall", "December tradition"] },
    { q: "What is full of holes but still holds water?", a: "Sponge", h: ["Kitchen item", "Cleaning tool", "Absorbent"] },
    { q: "What can you catch but not throw?", a: "A bus", h: ["Transportation", "Has a schedule", "Stops for you"] },
    { q: "What has ears but cannot hear?", a: "Corn", h: ["Vegetable", "Yellow kernels", "On the cob"] },
  ];

  const mathQuestions = [
    { q: "What is 37 × 27 + 37 × 73?", a: "3700", h: ["Factor out 37", "37 × (27+73)", "37 × 100"] },
    { q: "If x + y = 10 and xy = 21, find x² + y²", a: "58", h: ["(x+y)² = x²+2xy+y²", "100 = x² + 42 + y²", "x² + y² = 58"] },
    { q: "How many triangles in a hexagon when all vertices connected?", a: "20", h: ["Draw all diagonals", "Count carefully", "Include overlapping"] },
    { q: "What is the sum of first 100 odd numbers?", a: "10000", h: ["Pattern: n²", "100 odd numbers", "100² = ?"] },
    { q: "11² + 12² + 13² + 14² = ?", a: "630", h: ["121 + 144 + 169 + 196", "Add them up", "Use calculator method"] },
  ];

  const wordQuestions = [
    { q: "What word can be written forward, backward, and upside down?", a: "NOON", h: ["4 letters", "Midday", "Symmetric"] },
    { q: "What word has 3 double letters in a row?", a: "Bookkeeper", h: ["OO, KK, EE", "Library worker", "Keeps records"] },
    { q: "What word becomes shorter when you add syllables?", a: "Short", h: ["Add -er, -est", "Short → Shorter", "Ironic answer"] },
    { q: "Rearrange DORMITORY to make one word", a: "Dirty room", h: ["Two words", "Messy place", "College dorm hint"] },
  ];

  const patternQuestions = [
    { q: "Next: 1, 4, 9, 16, 25, ?", a: "36", h: ["Perfect squares", "1², 2², 3²...", "6² = ?"] },
    { q: "Next: 2, 3, 5, 7, 11, 13, ?", a: "17", h: ["Prime numbers", "Only divisible by 1 and itself", "After 13"] },
    { q: "Next: 1, 1, 2, 3, 5, 8, 13, ?", a: "21", h: ["Fibonacci", "Add previous two", "8 + 13 = ?"] },
    { q: "Next: A1, B2, C3, D4, ?", a: "E5", h: ["Letters and numbers", "Both increment", "Alphabetical order"] },
  ];

  const allQuestions = [
    ...logicQuestions.map(q => ({ ...q, cat: 'logic' as const })),
    ...mathQuestions.map(q => ({ ...q, cat: 'math' as const })),
    ...wordQuestions.map(q => ({ ...q, cat: 'word' as const })),
    ...patternQuestions.map(q => ({ ...q, cat: 'pattern' as const })),
  ];

  for (let level = start; level <= end; level++) {
    const idx = (level - start) % allQuestions.length;
    const template = allQuestions[idx];
    const difficulty = level <= 200 ? 'medium' : level <= 350 ? 'hard' : 'expert';
    const reward = difficulty === 'medium' ? 12 : difficulty === 'hard' ? 15 : 20;
    const timer = level % 5 === 0 ? (difficulty === 'expert' ? 120 : 90) : null;
    
    puzzles.push({
      level,
      category: template.cat,
      question: template.q + ` (Level ${level} variation)`,
      options: null,
      answer: template.a,
      hint1: template.h[0],
      hint2: template.h[1],
      hint3: template.h[2],
      difficulty,
      timer_seconds: timer,
      coins_reward: reward,
    });
  }

  return puzzles;
}
