/* The 13-week program: one lesson a day for 91 days. Each day has a title and one small thing to try away from the screen.
   core.js picks the exercises for each day (stats.lessonPlan). To add weeks, add to the end of this list. */
(() => {
  'use strict';
  const WEEKS = [
    ['Settling in', [
      ['First look', 'Before you leave a room today, take one slow look around it.'],
      ['Same spot', 'Pick one spot for your keys. Put them there and say “keys are here” out loud.'],
      ['Three things', 'Stop once today and name three things you can see and two you can hear.'],
      ['Look back', 'When you get up from a seat, turn and look at it before you walk away.'],
      ['One job', 'Do one small job with your phone in another room.'],
      ['Say it', 'When you go to another room for something, say what it is on the way.'],
      ['Week one', 'Think back over the week and pick the tip that helped most. Use it once more today.'],
    ]],
    ['A place for things', [
      ['Home base', 'Choose a home for your wallet or bag. Put it back there every time today.'],
      ['Hands and eyes', 'Look at your hand as you put something down. That short look is what you will remember.'],
      ['Pocket check', 'Before you go out, touch each thing you need and name it.'],
      ['By the door', 'Put anything you need tomorrow next to the door tonight.'],
      ['Fridge guess', 'Before you open the fridge, name five things inside. Then check.'],
      ['Retrace', 'If something goes missing, sit down and picture the last time you held it before you search.'],
      ['Tidy corner', 'Clear one small surface. It is easier to notice things when there are fewer of them.'],
    ]],
    ['Names and faces', [
      ['Say it back', 'When you hear a name, say it back once: “Nice to meet you, Sam.”'],
      ['One detail', 'Notice one detail about a person you talk to, like glasses or a laugh.'],
      ['Picture it', 'Turn a name into a picture. Rose holds a rose. Silly pictures stick best.'],
      ['Name the cast', 'While you watch a show, name each person as they come on screen.'],
      ['Ask again', 'If a name slips away, ask again. Most people are glad you want to know it.'],
      ['Three names', 'This evening, recall three people you saw or spoke to today.'],
      ['Old photo', 'Look at an old photo and name everyone you can.'],
    ]],
    ['Looking up', [
      ['Ways out', 'In the next building you enter, find two ways out. Then get on with your day.'],
      ['Who is here', 'When you sit down somewhere, notice how many people are nearby.'],
      ['Edges', 'On a walk, look ahead and notice what is at the edges without turning your head.'],
      ['Usual and unusual', 'In a place you know well, spot one thing that is different today.'],
      ['Behind you', 'Next time you stand in line, notice what is behind you as well as in front.'],
      ['Up high', 'Look above eye level on a street you know. Find something you never noticed.'],
      ['Quick sketch', 'After you leave a room, sketch where the doors, windows and furniture were.'],
    ]],
    ['One thing at a time', [
      ['Finish first', 'Finish one small job all the way before you open the next.'],
      ['Write it down', 'When a stray thought pops up, write it down and go back to what you were doing.'],
      ['Ten minutes', 'Set a timer for ten minutes and do only one thing until it rings.'],
      ['Clear the desk', 'Before you start something, put away everything that is not part of it.'],
      ['Where was I', 'Before you take a break, write one line about what to do next.'],
      ['Quiet phone', 'Turn off alerts for one hour and see what you get done.'],
      ['Slow start', 'Take three slow breaths before you start something you have put off.'],
    ]],
    ['Finding your way', [
      ['Point home', 'When you are out on foot, stop and point toward home. Then check a map.'],
      ['Landmarks', 'Pick three landmarks on a walk and recall them in order when you get back.'],
      ['Where I parked', 'When you park, look back at the spot and name something next to it.'],
      ['Turn around', 'On a new walk, turn around now and then. It shows you the way back.'],
      ['Map from memory', 'Sketch the way from your home to a shop you know.'],
      ['Which way is north', 'Work out which way is north from your front door.'],
      ['New way', 'Take a different way on a short walk you know well.'],
    ]],
    ['Lists and plans', [
      ['Group it', 'Sort your shopping list into groups. Small groups are easier to hold on to.'],
      ['Three for today', 'Pick three things to do today. Say them once, and again at lunch.'],
      ['Walk the shop', 'Picture yourself walking through the shop, picking up each thing.'],
      ['When and where', 'Tie a job to a moment: “After coffee, I will call the bank.”'],
      ['Leave a clue', 'Leave something in plain sight that reminds you of a job, like a bag on the chair.'],
      ['Peek later', 'Try your list from memory first. Then look at it.'],
      ['Look ahead', 'Look at your week ahead and say out loud the two things that matter most.'],
    ]],
    ['Listening in', [
      ['Count the sounds', 'Close your eyes for a moment and count the sounds around you.'],
      ['Say the gist', 'After someone tells you something, sum it up for them in one sentence.'],
      ['Near and far', 'Find the nearest sound you can hear, and then the farthest.'],
      ['No screens', 'Have one conversation with every screen out of sight.'],
      ['Song parts', 'Listen to a song and follow only one instrument to the end.'],
      ['Ask one more', 'In a chat today, ask one more question about what the person just said.'],
      ['Three facts', 'Listen to the news or a podcast. Afterward, recall three facts from it.'],
    ]],
    ['Small changes', [
      ['Spot it', 'Find one thing that changed on your street since last week.'],
      ['Move one thing', 'Move one object at home. Tomorrow, see how soon you notice it.'],
      ['Before and after', 'Look at a shelf, look away, and list what was on it.'],
      ['Good morning', 'Before you get up tomorrow, name one thing you are looking forward to.'],
      ['Shop window', 'Look in a shop window for five seconds. Walk on and name what you saw.'],
      ['What is new', 'Notice one new thing about someone you see often.'],
      ['Room check', 'Come back to a room you left an hour ago. Ask yourself what is different.'],
    ]],
    ['Stories and details', [
      ['Tell the day', 'Tell someone about your day in order, from morning to now.'],
      ['Who, where, what', 'After you read an article, say who it was about, where it was and what happened.'],
      ['Last night’s dinner', 'Recall what you ate for the last three dinners.'],
      ['Back in time', 'Picture a room from your childhood and name ten things in it.'],
      ['Teach it', 'Explain something you learned this week to someone else, or to the mirror.'],
      ['What went well', 'Before bed, write down one thing that went well today and why.'],
      ['Favorite scene', 'Describe a scene from a film you love in as much detail as you can.'],
    ]],
    ['Switching smoothly', [
      ['Clean stop', 'When you change jobs, stop, breathe out, and name the new job.'],
      ['Other hand', 'Brush your teeth or stir your coffee with your other hand.'],
      ['Plan B', 'Pick one plan for today and think of a second way to do it.'],
      ['Talk back', 'When a harsh thought shows up, ask if it is a fact or a guess. Then answer it as a friend would.'],
      ['Backward', 'Say the months backward from December.'],
      ['Brisk ten', 'Take a brisk ten-minute walk, if you can. Moving is good for your brain too.'],
      ['Change the rule', 'Sort some laundry or cards one way. Then sort them another way.'],
    ]],
    ['Out in the world', [
      ['Full scan', 'Somewhere new, notice the doors, the people and one thing that stands out.'],
      ['What comes next', 'Watch people at a café or a crossing and guess what they will do next.'],
      ['Two at once', 'In a busy place, keep loose track of two people for a minute.'],
      ['Meeting spot', 'When you go out with someone, agree on a place to meet if you get separated.'],
      ['Describe it', 'Describe a place you went today to someone who has never been there.'],
      ['Head up', 'Walk for five minutes with your phone put away. Recall five things you passed.'],
      ['Pack by picture', 'Picture tomorrow from start to finish and pack what each part needs.'],
    ]],
    ['Putting it together', [
      ['Keys, look, go', 'Before you go out: keys in hand, one look around, then go.'],
      ['Names again', 'Use the name of each person you talk to today at least once.'],
      ['Whole room', 'Walk into a room, look for five seconds, then recall all you can with your eyes shut.'],
      ['There and back', 'Take a short walk with no map, and come back a different way.'],
      ['Your best three', 'Write down the three habits from this program that helped you most.'],
      ['Pass it on', 'Show someone your favorite tip from the last three months.'],
      ['Thirteen weeks', 'Choose one habit to keep for good, and tie it to something you do every day.'],
    ]],
  ].map(([name, days]) => ({ name, days: days.map(([title, tip]) => ({ title, tip })) }));
  const DAYS = WEEKS.length * 7;
  /* n counts from 0. After the last day the program starts over, with new weeks numbered on. */
  const day = n => { const w = Math.floor(n / 7), again = n >= DAYS; return { n, week: w, dow: n % 7, name: weekName(w), again, ...WEEKS[w % WEEKS.length].days[n % 7] }; };
  const weekName = w => WEEKS[w % WEEKS.length].name + (w >= WEEKS.length ? `, round ${Math.floor(w / WEEKS.length) + 1}` : '');
  Brain.program = { WEEKS, DAYS, day, weekName };
})();
