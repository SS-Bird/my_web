# LLM Documentation: Building *Hurry Hard*

## Citation (Chicago style)

**Note:**

1. Claude Opus 5.5 (claude-opus-5-5), Anthropic, conversation with Sophie Bird in Claude Code (VS Code extension), November 13–15, 2026, while building the game *Hurry Hard*.

**Shortened note:**

2. Claude Opus 5.5, conversation, November 13–15, 2026.

**Bibliography:**

Anthropic. Claude Opus 5.5 (claude-opus-5-5). Conversation with Sophie Bird in Claude Code (VS Code extension), December 13–15, 2026. Record kept in "LLM documentation/conversation-record.md," *Hurry Hard* project files.

> The *Chicago Manual of Style* recommends citing AI-generated text in a note rather than in the bibliography, because the conversation can't be retrieved by readers. The bibliography entry above is for when a bibliography entry is required. It points readers to this record.

---

## Summary of what was achieved

Over a conversation spanning three days, Sophie Bird and Claude built *Hurry Hard*. It's a browser curling game where the player is the skip, and their sweepers only obey instructions given in a particular way. The game is plain HTML, CSS and JavaScript with no build step, so it opens directly in a browser and can be deployed to Vercel as a static site.

**Final features**

- **Menus:** a minimal opening screen with *Start game* and *Rules*. The player picks a single end or a game of 2 to 10 ends.
- **Rules:** a rules page that separates *rules of curling* from *rules of this game*.
- **Intro:** a click-through intro in which each sweeper explains, in their own voice, how they like to be spoken to.
- **Sheet and camera:** a vertical overhead sheet down the centre of the screen. The camera rests on the house while you aim, then follows each stone (yours and the opponent's) up the ice.
- **Throwing:** drag down to pull back an arrow. Its length sets the weight and its direction sets the line. Then drag the middle of the arrow sideways to add curl, and press *Throw*. The thrower adds a little human error.
- **Three faceless sweepers, colour-coded.** Two of the three, chosen at random, sweep each stone, and each has a chat panel on one side of the sheet:
  - **Jacques (blue)** only obeys French; typos are allowed. When he hears English, he suggests the French translation.
  - **Prudence (green)** obeys any call that includes "please" or "thank you".
  - **Lance (pink)** only obeys calls that sound dirty or like begging. He always stops when told, with a joke about consent. If the player misspells one of his words, he complains that their moaning is unintelligible and doesn't sweep, but a misspelled "stop" still stops him.
- **Sweeping modes:** *sweep* (further and straighter), *curl* (bends more, a rule of this game only) and *stop*. Sweeping has a large effect, because the thrower can't reach the house alone.
- **Chirps:** when the player does badly, the sweepers comment in character.
- **Curl reminder:** if the player hasn't asked for curl after two stones, a sweeper tells them how.
- **Opponent:** stones slide in along realistic curling paths and stop in the house, near the player's stones, or as guards. They never hit anything.
- **Standard curling rules:** alternating stones, hammer, scoring, hog-line and back-line violations, stones out off the side lines, the free guard zone (five-rock rule) and extra ends.
- **Scoreboard:** in the style of a TV broadcast, with a hammer icon, stones remaining, and a live provisional score for the current end. A shaded scoring circle and rings on the sheet show which stones are counting.
- **Broadcast booth:** a commentary panel in which two commentators, Dale and Marnie, describe the play from preset phrases and give the player tips on how to improve.
- **Background images:** images supplied by the user (two provincial coats of arms, maple leaves, the Unicorn of Scotland and a curling-beaver painting) occasionally drift across the background, turning slowly.

**Files:** `index.html`, `style.css`, `js/game.js` (game logic and drawing), `js/sweeps.js` (sweeper personalities and language rules), `js/broadcast.js` (commentary phrases), `js/floaters.js` (background images), `assets/` (images).

**How it was checked:** Claude tuned the physics with small Node.js simulations. After each change on December 13, it played the game automatically in headless Chrome and took screenshots to confirm that it worked and had no errors. Lance's typo replies (Prompt 13) were checked only by running sample messages through the code in Node.js, not in a browser.

---

## Record of the conversation

The user's prompts are reproduced exactly, including typos. Claude's responses are abbreviated.

### Prompt 1

> okay, I want to build a simple game. I want to make a curling game, where its an overhead view of the sheet and the player is the skip. The player has two places they can write in text at the bottom of teh screen. In the intro scene, the player learns their sweeps only respond to certain methods of instruction. One sweep will only respond to french, one will only respond if you say please and thank you, and the last will only respond if you make it sound dirty. Each throw, theres a random selection of two sweeps, and each text box connects to a sweep. The sweeps and their text boxes should be colour coded. The opposing team will have a rock generated somewhere in a radius of the center, around the players stones, or as a guard. Standard rules of curling apply unless specified elsewise. It needs to have an opening screen with a rules button and a start game button. The rules section should specify what is a rule of curling and what is a rule of the game. This opening screen should be very simple looking, keep it very minimal. The actual game should be simple too, just the sheet, a 'chat log' with the sweep per round+the sweeps name at the top, and score keeping at teh top center that looks like standard curling scorekeeping (with the hammer). The sweeps won't have a face at all and the names can be placeholders for now.
> Is there anything else you need to know before making a draft?

**Claude (abbreviated):** Asked seven questions before building:
1. How should a throw work?
2. What exactly do sweeping commands do?
3. How strict should each sweeper be about language?
4. How do the opponent's stones work?
5. How long is a game?
6. What format should the intro scene take?
7. What should it be built with?

Each question came with a proposed default.

### Prompt 2

> ideally, could the throw be opperated by throwing back an arrow whose distance will indicate strength, direction indicates aim and then the player can pin those two down and pull from the arrows middle to change curl. The rest yes.
>
> The sweep stuff yes, but can they have different modes to move the rock further vs curling the rock.
>
> The french should require exclusively french, but typos should be allowed (not a big deal if thats hard you can drop it). Polite needs both please and thank you. The dirty guys should require a little more than harder  or faster, but 'harder/faster baby' would work.
>
> Same number of stones, that sounds good.
>
> players can choose a half game or full game, so 4 or 8.
>
> The sweeps should just have text appear and that is highlighted in their colour, no circle.
>
> For building it, I expect I will host it on my private site deployed with vercel. It does not need to be python. You can pick the best, fairly standard, language to do this in.

**Claude (abbreviated):** Built the first draft in plain HTML, CSS and JavaScript, so Vercel can serve it with no build step.
- **Throwing:** a slingshot arrow that sets weight and line, with a draggable midpoint for curl.
- **Physics:** tuned with simulations so a draw takes about 20 seconds, which leaves time to type.
- **Sweeping:** three modes: sweep (further and straighter), curl and stop.
- **Sweepers** (placeholder names):
  - **Jacques** accepts only French, with a typo-tolerant word list.
  - **Prudence** needs a please, and then a thank you before the next call.
  - **Lance** needs innuendo; "harder" alone fails, "harder baby" works.
- **Rules and scoring:** a baseball-style scoreboard with a hammer icon, the hog-line, back-line, side-line and free guard zone rules, opponent stones that appear on the sheet, extra ends, and a half or full game.
- **Testing:** in headless Chrome. Fixed an awkward-looking arrow and a hammer icon that looked like a tick.

### Prompt 3

> show the animation of the opponents rock arriving.
>
> Arrange it veritcally, so you are talking to one skip on teh left, the rink is down teh center isle, then teh other skip on the right. Also, they should chirp you when you do bad

**Claude (abbreviated):** Took "skip" to mean the two sweepers and said so.
- **Layout:** three columns, with one sweeper's chat on the left, a vertical sheet in the centre and the other sweeper's chat on the right. A vertical sheet that fits on screen would make the stones tiny, so a camera now rests on the house while aiming and follows each stone up the ice.
- **Opponent stones:** now slide in along simulated curling paths that are checked so they never touch another stone.
- **Chirps:** added from the opposing skip.

### Prompt 4

> rather than putting the guidance down in the center bottom, put it at the top right above the chat. Move the score to teh top left above the chat

**Claude (abbreviated):** Moved the scoreboard above the left chat, and the guidance text and message feed above the right chat. The sheet became taller as a result.

### Prompt 5

> the chirps should come from the sweepers not the oppositon, and they should be thematic. Prudence should be supportive,  lance should be dirty, etc
>
> make the impact of the sweeping proportionally greater, like you can't throw that hard they must sweep
>
> add the theoretical score for the round that would be added if the round ended there

**Claude (abbreviated):**
- **Chirps:** moved into each sweeper's chat, in character: snooty French from Jacques, supportive lines from Prudence, innuendo from Lance.
- **Sweeping:** the strongest throw now stops just short of the house unswept, and each sweeper cuts friction by 38%, so the stone needs sweeping to reach the house.
- **Provisional score:** shown in grey in the current end's column, with the counting stones circled on the sheet.

### Prompt 6

> lance can respond to anything that sounds like begging "Harder god I need it" also he should stop when told to, but respond with a dirty joke no means no
>
> show a scoring circle where the stones are counting
>
> if jacque thinks he hear english can he suggest a translation
>
> there need to be a bit more room to pull back the arrow
>
> remove the guidance saying the amount of twist and distance

**Claude (abbreviated):**
- **Lance:** begging phrases now work ("god", "I need it", "I'm begging"…). "Stop" always works, answered with a consent joke ("No means no. Pulling out.").
- **Jacques:** now suggests the French for English commands (« Balayez plus fort s'il vous plaît ! »).
- **Scoring circle:** added a shaded circle centred on the button and reaching to the opponent's closest stone.
- **Aiming:** the aiming view now sits lower and the stone is drawn higher, leaving more room to pull back.
- **Readout:** removed the weight and curl text.

### Prompt 7

> change the top right so that it is the like the dialogue from a broadcast, compiled of preset phrases. So it can say what it is already saying, but also offer some guidance about how the player might improve. If the player hasn't asked the sweeps to curl it after 2 stones have the sweeps say something about how the player can ask for it.

**Claude (abbreviated):**
- **Broadcast booth:** replaced the top-right panel with a "LIVE" booth. Two placeholder commentators share it: Dale does the play-by-play and Marnie gives colour commentary and tips. The lines are drawn from a phrase bank in a new file, `js/broadcast.js`, and cover:
  - how to play (said once per game)
  - results of each stone
  - tips after bad stones
  - explanations when a sweeper ignores you
  - the current count
  - scores
- **Curl reminder:** if no curl has been requested after two stones, a sweeper explains, in character, how to ask for it.

### Prompt 8

> I added some assests, show them flying around in the background turning slowly. They should be kinda rare.

**Claude (abbreviated):** Added `js/floaters.js`. Every 25–50 seconds an image drifts across the background, turning slowly, with at most two on screen at once. Claude pointed out that two of the images were watermarked stock-photo previews, and that three had a fake checkerboard "transparent" background baked in. It recommended licensed, transparent replacements.

### Prompt 9

> they are replaced

**Claude (abbreviated):**
- Updated the image list to the new coat-of-arms PNGs and the Unicorn of Scotland SVG, and removed the clover.
- Blended the images into the page background so the white corners around the shields disappear.
- Deleted a test screenshot that had been saved into the project folder by mistake.

### Prompt 10

> move prudence to just please or thank you

**Claude (abbreviated):** Prudence now obeys any call containing "please" or "thank you", and no longer waits for a thank-you between calls. Updated her intro, the rules page and the booth tips to match.

### Prompt 11

> make the options either a single round or a game of x many rounds where the player can set it

**Claude (abbreviated):** Replaced the half/full options with *Single end* and *Game of N ends*. Small −/+ buttons set N from 2 to 10, and the button label updates as you go. Tested both options and updated the rules page.

### Prompt 12

> make a folder called LLM documentation and add a markdown folder that records this conversation. It should include a chicago style citation, then a summary of what was achieved, then a record of the conversation with my full prompts and you responses abreviated.

**Claude (abbreviated):** Created this file, `LLM documentation/conversation-record.md`.

### Prompt 13

> when you send a typo to lance, make him comment stuff about how your moaning is too uninteligible or smth.

**Claude (abbreviated):**
- **Typo replies:** Lance now quotes the misspelled word back and teases the player ("“swep”? Babe, your moaning is getting unintelligible."). He doesn't sweep on that call. There are six of these lines.
- **What counts as a typo:** a word one letter away from one Lance listens for. For short words, only swapped or doubled letters count ("bbay", "babby"), and a list of real words ("sweet", "father") is never flagged.
- **Misspelled "stop":** "stpo" or "sotp" now stops the sweeping, with its own replies. The user hadn't asked for this; Claude added it because Lance is meant to always stop when told.
- **Testing:** ran sample messages through the code in Node.js. Not tested in a browser. All changes are in `js/sweeps.js`.

### Prompt 14

> document it

**Claude (abbreviated):** Added Prompts 13 and 14 to this record, and updated the citation dates, the description of Lance and the note on testing.
