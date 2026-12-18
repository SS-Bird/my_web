/* =====================================================================
   BROADCAST BOOTH
   The top-right panel. Two commentators, built from preset phrases.
   {placeholders} are filled in by the game. Names are placeholders.
   ===================================================================== */

const CASTERS = {
  pbp: 'Dale',     // play-by-play: says what happened
  color: 'Marnie', // colour commentary: tips on how to do better
};

const BROADCAST = {
  /* ---- start of game / end ---- */
  coin:        ['Coin toss is done, and {hammer} will start with the hammer.', 'Welcome to the broadcast, folks. {hammer} has the hammer to start.'],
  endStart:    ['Here we go, end {end}.', 'End {end} is underway.', 'On to end {end}.'],
  extraStart:  ['We’re all square, so it’s an extra end!'],
  hammerNote:  ['{hammer} with the hammer this end.', 'Hammer belongs to {hammer} here.'],

  /* ---- how to play, said once per game ---- */
  howAim:      ['For the folks at home: the skip drags down on the sheet to pull back. Length is weight, direction is line.'],
  howCurl:     ['And now they can drag the middle of that arrow sideways to put some curl on it.'],
  howSweep:    ['Remember, this thrower can’t get it to the house alone. Those sweepers have to work.'],

  /* ---- red's stone ---- */
  brooms:      ['{a} and {b} on the brooms for this one.', 'It’ll be {a} and {b} sweeping.', '{a} and {b} get the call.'],
  release:     ['And there’s the release.', 'Away it goes.', 'Skip makes the call, and it’s released.'],
  sweepOn:     ['Brooms are down!', '{name} is sweeping hard.', 'There goes {name}!'],
  curlOn:      ['{name} is sweeping for curl.', '{name} is working on the curl.'],
  sweepOff:    ['{name} lifts the broom.', 'Brooms up for {name}.'],

  resButton:   ['Right on the button!', 'Oh, that’s on the button!'],
  resFour:     ['Into the four-foot. Lovely.', 'That’s in the four-foot.'],
  resHouse:    ['That’ll sit in the house.', 'Into the rings.'],
  resGuard:    ['Stops out front. That’s a guard.', 'Comes up short of the rings. Guard.'],
  resBehind:   ['Comes to rest behind the tee line, outside the rings.', 'Drifts through to the back.'],
  resHitOut:   ['Makes contact, and the shooter rolls away.', 'A hit, but the shooter doesn’t stay.'],
  resOut:      ['That one’s gone. Out of play.', 'And it’s off the sheet.'],
  resHog:      ['Ooh, that won’t clear the hog line. It comes off.', 'Hogged it. That stone’s removed.'],
  resFgz:      ['Oh no, that’s a free guard zone violation. Everything goes back.'],

  /* ---- tips (colour commentator) ---- */
  tipHog:      ['Start the brooms earlier. This thrower needs help from the hog line.', 'Pull the arrow back further, and get the sweepers going sooner.'],
  tipLight:    ['Just short. Keep them sweeping a bit longer next time.', 'A few more seconds of sweeping and that’s in.'],
  tipHeavy:    ['Too much sweep there. Call them off as it reaches the top of the house.', 'The stop call needs to come a little earlier.'],
  tipThrough:  ['They swept it right through. Call them off sooner.', 'Two sweepers all the way is takeout weight. Save that for a hit.'],
  tipSide:     ['Aim closer to the centre line, or take some curl off.', 'That line was too wide. Pull the arrow straighter.'],
  tipFgz:      ['Before the sixth stone you can’t remove their guards. Draw around it instead.'],
  tipNoSweep:  ['Nobody swept that one. Without the brooms it’s always going to be a guard.', 'Got to get those brooms on it if you want the house.'],
  praise:      ['Great communication with the front end there.', 'That’s how you call a shot.', 'Textbook.'],

  /* ---- a sweeper ignored the call ---- */
  ignoredFrench: ['{name} only answers to French. A quick « Balayez ! » would do it.', 'It has to be French for {name}. Not a word of English, skip.'],
  ignoredPolite: ['{name} needs a please or a thank you, skip.', 'Manners! {name} won’t move without a please or a thank you.'],
  ignoredDirty:  ['{name} needs it to sound a little more… suggestive. Or desperate.', 'You have to sell it to {name}. A “baby” or a bit of begging goes a long way.'],

  /* ---- yellow's stone ---- */
  oppRelease:  ['Yellow to throw.', 'Here’s the yellow stone.'],
  oppGuard:    ['Yellow puts up a guard.', 'A centre guard for yellow.'],
  oppNear:     ['Yellow tucks one in right beside the red.', 'Nice placement by yellow, buried next to red.'],
  oppHouse:    ['Yellow draws into the house.', 'In the rings for yellow.'],
  oppFour:     ['Yellow draws into the four-foot.', 'Great draw by yellow, into the four-foot.'],
  oppMiss:     ['Yellow’s stone sails through. Nothing there.'],

  /* ---- the count ---- */
  sitting:     ['{team} sitting {n} right now.', 'As it stands, {team} would score {n}.', 'Count it up: {team} is lying {n}.'],
  nobody:      ['Nothing in the rings at the moment.'],

  /* ---- end / game ---- */
  scoreRed:    ['Red scores {n}!', 'That’s {n} for red.'],
  scoreYellow: ['Yellow puts up {n}.', '{n} for yellow.'],
  steal:       ['And that’s a steal!', 'Stolen, without the hammer!'],
  blank:       ['A blank end. {hammer} keeps the hammer.'],
  tipAfterLoss:['Red wants more stones in the rings next end. Sweep earlier, stop later.', 'Use the curl sweep to get around those guards.'],
  win:         ['And that’s the game! Red takes it {score}!', 'Red wins it, {score}. What a performance.'],
  lose:        ['That’ll do it. Yellow wins, {score}.', 'Yellow takes this one, {score}.'],
  loseTip:     ['Next time: earlier brooms, and talk to each sweeper the way they like.'],
};

const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'];
