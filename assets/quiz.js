/* Golf quiz: 3 questions, one weak spot, one drill a week for 4 weeks. No DOM. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LGHQuiz = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var KEY = 'lgh-quiz-v2';
  var QUESTIONS = [
    { id: 'score', q: 'What do you usually shoot?', options: [['Under 80', 'u80'], ['80s', '80s'], ['90s', '90s'], ['100 or more', '100']] },
    { id: 'weak', q: 'What hurts your score the most?', options: [['Lost balls', 'lost'], ['Bad drives', 'drives'], ['Bad iron shots', 'irons'], ['Chipping', 'chipping'], ['Putting', 'putting']] },
    { id: 'club', q: 'Which club do you trust the least?', options: [['Driver', 'driver'], ['Woods', 'woods'], ['4, 5 or 6 iron', 'mid'], ['Wedges', 'wedges'], ['I like them all', 'none']] }
  ];
  var GOALS = { u80: 'take 2 more shots off', '80s': 'break 80', '90s': 'break 90', '100': 'break 100' };
  var TIPS = {
    driver: 'Leave the driver in the bag on tight holes. Hit a club you trust.',
    woods: 'Lay up. Two easy shots beat one hard one.',
    mid: 'Play to a spot that leaves you a 7-iron or less.',
    wedges: 'Aim for the middle of the green, not the flag.',
    none: 'Pick your favorite club. Use it as much as you can.'
  };
  // Each drill is 10 tries and one number to beat. kit = the value saved in Kit.
  var PLANS = {
    lost: { kit: 'Lost balls', title: 'Stop losing balls', drills: [
      { name: 'Plan 10 holes', steps: ['Look at a map of your course.', 'Pick 10 holes. Find the trouble on each one.', 'Write down a club that can\'t reach it.'], count: 'holes planned' },
      { name: 'Pick a safe side', steps: ['At the range, pick a target and a safe side.', 'Hit 10 balls.', 'A miss on the safe side still counts as good.'], count: 'good shots' },
      { name: 'Find the fairway', steps: ['Pick two targets about 30 yards apart.', 'Use the longest club you trust.', 'Hit 10 balls between them.'], count: 'balls in the fairway' },
      { name: 'Use your plan', steps: ['Play a round with your week 1 plan.', 'On those 10 holes, hit the club you wrote down.', 'Aim at the safe side.'], count: 'holes with no lost ball' }] },
    drives: { kit: 'Driving', title: 'Hit better drives', drills: [
      { name: 'Hold your finish', steps: ['Make 10 slow swings with no ball.', 'Hold your finish for 3 seconds.', 'If you wobble, swing slower.'], count: 'swings with no wobble' },
      { name: 'Feet together', steps: ['Stand with your feet touching.', 'Hit 10 balls with an easy swing.', 'Stay balanced.'], count: 'solid hits' },
      { name: 'Find the fairway', steps: ['Pick two targets about 30 yards apart.', 'Hit 10 drives with a smooth swing.', 'Keep them between the targets.'], count: 'drives in the fairway' },
      { name: 'One ball at a time', steps: ['Use the same two targets.', 'Step back and start over before every ball.', 'Hit 10 drives like you\'re on the course.'], count: 'drives in the fairway' }] },
    irons: { kit: 'Approach shots', title: 'Hit better irons', drills: [
      { name: 'Miss the towel', steps: ['Lay a towel about 4 inches behind the ball.', 'Make 10 half swings with a 9-iron.', 'Hit the ball, not the towel.'], count: 'clean hits' },
      { name: 'One target', steps: ['Pick a target about 100 yards away.', 'Hit 10 balls at it.', 'Close means within 10 big steps.'], count: 'balls that finish close' },
      { name: 'Smooth 7-iron', steps: ['Pick a target you can reach with a 7-iron.', 'Hit 10 balls with a smooth swing.', 'Close means within 15 big steps.'], count: 'balls that finish close' },
      { name: 'Switch clubs', steps: ['Hit 10 balls. Change clubs every time.', 'Pick a new target for each one.', 'Close means within 15 big steps.'], count: 'balls that finish close' }] },
    chipping: { kit: 'Chipping', title: 'Chip it closer', drills: [
      { name: 'Hit the towel', steps: ['Lay a towel 3 big steps away.', 'Chip 10 balls.', 'Land them on the towel.'], count: 'balls that hit the towel' },
      { name: 'Move the towel back', steps: ['Lay the towel 6 big steps away.', 'Chip 10 balls with the same club.', 'Land them on the towel.'], count: 'balls that hit the towel' },
      { name: 'Chip to a hole', steps: ['Pick a hole on the practice green.', 'Chip 10 balls to it.', 'Close means within 2 big steps.'], count: 'balls that finish close' },
      { name: 'Chip and one putt', steps: ['Drop a ball somewhere off the green.', 'Chip it, then try to make the putt.', 'Do it from 10 different spots.'], count: 'times you needed just one putt' }] },
    putting: { kit: 'Putting', title: 'Stop 3-putting', drills: [
      { name: 'Stop it close', steps: ['Pick a spot 5 big steps away.', 'Roll 10 balls to it.', 'Close means within one putter length.'], count: 'balls that stop close' },
      { name: 'Make the short ones', steps: ['Stand 4 feet from the hole. A cup works at home.', 'Hit 10 putts.', 'Take your time on each one.'], count: 'putts you make' },
      { name: 'Go long', steps: ['Pick a hole 10 big steps away.', 'Hit 10 putts to it.', 'Close means within one putter length.'], count: 'balls that stop close' },
      { name: 'Mix it up', steps: ['Hit 10 putts, each from a new spot.', 'Look, feel the speed, then putt.', 'In the hole or close both count.'], count: 'good putts' }] }
  };
  function valid(a) { return !!(a && PLANS[a.weak] && GOALS[a.score] && TIPS[a.club]); }
  return { KEY: KEY, QUESTIONS: QUESTIONS, GOALS: GOALS, TIPS: TIPS, PLANS: PLANS, valid: valid };
});
