/* Calm breaks that are not breathing: answering a harsh thought, and looking for what went well.
   THOUGHTS: [thought, why it misleads, fair reply, harsh reply, too-rosy reply]. WELL: one prompt per screen.
   Nothing a person types in these is stored; app.js only logs that a break was taken. */
(() => {
  'use strict';
  const THOUGHTS = [
    ['I always mess things up.', 'Always is a big word. One slip is not every time.', 'I got this one wrong. I get plenty of things right.', 'True. Better not to try.', 'I never make mistakes.'],
    ['They have not replied. They must be upset with me.', 'That is a guess about someone else’s mind.', 'I do not know why yet. They may just be busy.', 'I must have done something wrong.', 'Everyone I know adores me.'],
    ['Tomorrow is going to be a disaster.', 'Nobody can see tomorrow. This is a guess, not news.', 'Part of tomorrow may be hard. I can plan for that part.', 'There is no point in going.', 'Tomorrow will be perfect.'],
    ['I forgot one thing, so the whole day is ruined.', 'It lets one bad moment stand for the whole day.', 'I forgot one thing. The rest of the day is still open.', 'I may as well give up on today.', 'Forgetting things does not matter at all.'],
    ['I should have finished this by now.', 'Should adds blame, but it does not help you start.', 'I want this done. I can do the next ten minutes.', 'Anyone else would have finished.', 'It will finish itself.'],
    ['I feel nervous, so something must be wrong.', 'A feeling is real, but it is not proof.', 'I feel nervous. That can happen when I am safe.', 'If I feel it, it must be true.', 'I never feel nervous.'],
    ['I am just lazy.', 'One word cannot sum up a whole person.', 'I am tired today. That is not who I am.', 'Yes, and I will not change.', 'I am the hardest worker alive.'],
    ['It is their fault my day went badly.', 'Blame leaves you with nothing to do about it.', 'They played a part. Here is the part I can change.', 'They ruin everything.', 'Nothing bad happened.'],
    ['Someone gave me one criticism. I did a bad job.', 'It keeps the one criticism and drops everything else.', 'One thing to fix, and some things that went fine.', 'They were only being polite about the rest.', 'They have no idea what they are talking about.'],
    ['If I cannot do it perfectly, why bother?', 'It leaves out everything between perfect and nothing.', 'Done and decent is worth more than not started.', 'Right. I will leave it.', 'Mine will be perfect.'],
    ['I will never fall asleep tonight.', 'Never is a guess, and it adds pressure.', 'Resting quietly is fine. Sleep often comes when I stop chasing it.', 'Tomorrow is already ruined.', 'I do not need any sleep.'],
    ['Everyone else has it figured out.', 'You see their outside and your own inside.', 'Other people struggle too. I just do not see it.', 'I am the only one behind.', 'I am ahead of everyone.'],
  ];
  const WELL = ['Think of one thing that went well today. Small counts.', 'Now something you enjoyed, or something kind a person did.', 'Last one: something you did that helped, even a little.'];
  /* Three thoughts a time, in order, so none repeats until all have been seen. */
  const three = taken => [0, 1, 2].map(i => THOUGHTS[(taken * 3 + i) % THOUGHTS.length]).map(([thought, why, fair, ...rest]) => ({ thought, why, fair, replies: Brain.util.shuffle([fair, ...rest]) }));
  Brain.mind = { THOUGHTS, WELL, three };
})();
