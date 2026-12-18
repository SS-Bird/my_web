/* =====================================================================
   SWEEPERS
   Who they are, and how each one decides whether to listen to you.
   Names are placeholders: change them here.
   Each sweeper's respond(text, ctx) returns { reply, action }
   action is 'distance' | 'curl' | 'stop' | null
   ===================================================================== */

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

// Lowercase, strip accents, straighten apostrophes.
function norm(s) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’‘`]/g, "'");
}

/* ---------- English command parsing (used by polite + dirty) ---------- */
function englishIntent(raw) {
  let s = ' ' + norm(raw).replace(/'/g, '').replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ') + ' ';
  s = s.replace(/\b(dont|never|do not|dun) stop\b/g, ' keepgoing ');
  s = s.replace(/\bpull out\b/g, ' pullout ');
  if (/\b(stop\w*|off|whoa+|woah+|enough|quit|halt|pullout|cease|lift|nevermind|done|finish|hold up|ease up|easy|no+|nope)\b/.test(s)) return 'stop';
  if (/\b(curl\w*|bend\w*|turn\w*|twist\w*|curv\w*|swing\w*|spin\w*|hook\w*|wiggle)\b/.test(s)) return 'curl';
  if (/\b(sweep\w*|hard\w*|fast\w*|further|farther|more|go+|push\w*|pound\w*|keepgoing|brush\w*|scrub\w*|hurry|carry|deeper|rub\w*|work\w*|clean|yes+|longer|quick\w*)\b/.test(s)) return 'distance';
  return null;
}

/* ---------- French ---------- */
// Accent-stripped French vocabulary. Anything outside this list (allowing a typo) counts as "not French".
const FR_WORDS = `
je j tu il elle on nous vous ils elles me m te t se s le la les l un une des du de d au aux ce cet cette ces c ca cela ceci
mon ma mes ton ta tes son sa ses notre votre nos vos leur leurs moi toi lui eux
qui que qu quoi ou et mais donc car ni ne n pas plus moins tres trop bien mal bon bonne bons mauvais
oui non si y en a est es suis sont sommes etes etait sera ai as avons avez ont
fait faire faites fais va vas vais allez allons aller viens venez peux pouvez veux voulez dois devez faut
vite fort forte fortement doucement doux lentement rapidement encore toujours maintenant tout tous toute toutes
rien jamais ici voila voici merci plait sil svp stp alors ah oh eh hein bah ben bof allo
bravo super parfait magnifique genial excellent formidable incroyable
continue continuez continuer continuons
balaie balaye balaies balayes balayez balayer balayons balai balais
brosse brossez brosser brossons frotte frottez frotter frottons
pousse poussez pousser loin dur durement
courbe courbez courber tourne tournez tourner effet virage vire virez glisse glissez glisser
arrete arretez arreter arretons assez lache lachez lacher laisse laissez laisser halte stoppe stoppez
ralentis ralentissez attends attendez attention
pierre pierres galet maison bouton cible ligne glace equipe chef capitaine
ami amie amis cheri cherie mon monsieur madame mademoiselle
droit droite gauche haut bas devant derriere avant apres
quel quelle quels quelles comme comment pourquoi quand combien
un deux trois quatre cinq
avec sans pour par sur sous dans entre vers chez
beaucoup peu assez tellement vraiment
mon dieu zut mince putain merde
`.trim().split(/\s+/);
const FR_SET = new Set(FR_WORDS);

// Common English words (and curling calls) that should never pass as French.
const EN_BLACKLIST = new Set(`
sweep sweeping sweeps hard harder hardest fast faster go stop off whoa woah yes yeah yep no nope now up clean curl curling
please pls thanks thank you the and more line weight brush keep going hurry right left good great okay ok come let lets
turn spin push less stay hold easy enough bend it its is go get this that what baby nice wow
`.trim().split(/\s+/));

const FR_INTENT = {
  distance: `balaie balaye balaies balayes balayez balayer balayons brosse brossez brosser brossons frotte frottez frotter
             frottons pousse poussez pousser fort forte fortement vite rapidement loin continue continuez continuer continuons
             allez allons encore dur durement`,
  curl:     `courbe courbez courber tourne tournez tourner effet virage vire virez`,
  stop:     `arrete arretez arreter arretons assez lache lachez lacher laisse laissez laisser halte stoppe stoppez
             ralentis ralentissez attends attendez non`,
};
const FR_INTENT_OF = {};
for (const [k, list] of Object.entries(FR_INTENT)) for (const w of list.trim().split(/\s+/)) FR_INTENT_OF[w] = k;

// Optimal string alignment distance (Levenshtein + adjacent swaps).
function osa(a, b) {
  const d = [];
  for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  }
  return d[a.length][b.length];
}

// Returns the French word a token is (allowing typos), or null.
function asFrench(tok, extra) {
  if (FR_SET.has(tok) || extra.has(tok)) return tok;
  if (EN_BLACKLIST.has(tok)) return null;
  if (tok.length < 4) return null;
  const max = tok.length >= 8 ? 2 : 1;
  let best = null, bestD = 99;
  for (const w of FR_WORDS) {
    if (Math.abs(w.length - tok.length) > max) continue;
    const dd = osa(tok, w);
    if (dd <= max && dd < bestD) { best = w; bestD = dd; }
  }
  return best;
}

// Rough English -> French, so Jacques can suggest what you meant.
const EN_FR_PHRASES = [
  [/\b(dont|do not|never) stop\b/g, 'n’arrêtez pas'], [/\bkeep (going|sweeping)\b/g, 'continuez'], [/\bthank ?(you|u)\b|\bthanks\b/g, 'merci'],
  [/\bhurry hard\b/g, 'balayez fort'], [/\bhurry\b/g, 'vite'], [/\bcome on\b/g, 'allez'], [/\blets go\b/g, 'allez'],
];
const EN_FR_WORDS = {
  sweep: 'balayez', sweeping: 'balayez', brush: 'brossez', scrub: 'frottez', hard: 'fort', harder: 'plus fort', hardest: 'très fort',
  fast: 'vite', faster: 'plus vite', quick: 'vite', quickly: 'vite', more: 'plus', go: 'allez', push: 'poussez', further: 'plus loin',
  stop: 'arrêtez', off: 'arrêtez', whoa: 'halte', woah: 'halte', enough: 'assez', wait: 'attendez', easy: 'doucement', slow: 'doucement',
  curl: 'tournez', turn: 'tournez', bend: 'courbez', spin: 'tournez', curve: 'courbez', twist: 'tournez',
  please: 's’il vous plaît', now: 'maintenant', yes: 'oui', yeah: 'oui', no: 'non', good: 'bien', great: 'super', nice: 'bien',
  the: 'la', rock: 'pierre', stone: 'pierre', it: '', line: 'ligne', again: 'encore', very: 'très', little: 'un peu', bit: '',
};
function suggestFrench(raw) {
  let s = ' ' + norm(raw).replace(/'/g, '').replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const out = [];
  for (const [re, fr] of EN_FR_PHRASES) s = s.replace(re, ' __' + out.push(fr) + '__ ');
  const words = s.trim().split(' ').map((w) => {
    const m = w.match(/^__(\d+)__$/);
    if (m) return out[+m[1] - 1];
    if (w in EN_FR_WORDS) return EN_FR_WORDS[w];
    return FR_SET.has(w) ? w : '';
  }).filter(Boolean);
  if (!words.length) return null;
  const t = words.join(' ');
  return t.charAt(0).toUpperCase() + t.slice(1) + ' !';
}

function frenchParse(raw, names) {
  const toks = norm(raw).split(/[^a-z]+/).filter(Boolean);
  if (!toks.length) return { french: false, intent: null };
  const words = [];
  for (const t of toks) {
    const w = asFrench(t, names);
    if (!w) return { french: false, intent: null, offender: t };
    words.push(w);
  }
  const intents = new Set(words.map((w) => FR_INTENT_OF[w]).filter(Boolean));
  let intent = null;
  if (intents.has('stop')) {
    // "n'arrêtez pas" = don't stop = keep sweeping
    const negated = words.includes('pas') && (words.includes('ne') || words.includes('n'));
    intent = negated ? 'distance' : 'stop';
  } else if (intents.has('curl')) intent = 'curl';
  else if (intents.has('distance')) intent = 'distance';
  return { french: true, intent };
}

/* ---------- Dirty ---------- */
const SPICE = [
  /\bbab(y|e|es)\b/, /\bdaddy\b/, /\bmommy\b/, /\bpapi\b/, /\bmami\b/, /\bhoney\b/, /\bsugar\b/, /\btiger\b/, /\bstud\b/,
  /\bbig boy\b/, /\bsexy\b/, /\bnaughty\b/, /\bdirty\b/, /\bnasty\b/, /\bkinky\b/, /\bspank/, /\bride\b/, /\bmoan/,
  /\bo+h+ (yeah|yes|god)\b/, /\byes,? yes\b/, /\bm{3,}\b/, /\bo{2,}h*\b/, /\bdont stop\b/, /\bnever stop\b/,
  /\bright there\b/, /\bdeeper\b/, /\bpound (it|me|that)\b/, /\bgive it to me\b/, /\bjust like that\b/, /\bso good\b/,
  /\bfeels? (so )?good\b/, /\bwet\b/, /\bhot\b/, /\bsweaty\b/, /\bbeg\b/, /\bmake me\b/, /\bwhip/, /\bpull out\b/,
  /\bnice and slow\b/, /\bthrob/, /\bgrind/, /\bwork it\b/, /\bfreak/, /\bsweetheart\b/, /\bdarling\b/, /\bhunk\b/,
  /\bspicy\b/, /\bthirsty\b/, /\bunf+\b/, /\bfor daddy\b/, /\bnaughty\b/, /\bsweet cheeks\b/, /\bgood (boy|girl)\b/,
  // begging
  /\b(oh )?(my )?god\b/, /\bi (need|want|crave) (it|this|that|you|more)\b/, /\bneed it\b/, /\bbeg+(ing)?\b/, /\bple+a+s+e+ please\b/,
  /\bple{2,}a*s+e*\b/, /\bi cant take it\b/, /\bdont tease\b/, /\bso bad\b/, /\bgive (it to )?me\b/, /\bmore,? more\b/,
  /\bdesperate\b/, /\bi cant wait\b/, /\bjust a little more\b/, /\bfaster,? faster\b/, /\bharder,? harder\b/,
];
function isSpicy(raw) {
  const s = norm(raw).replace(/'/g, '').replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
  return SPICE.some((r) => r.test(s));
}

/* ---------- Typos (Lance mocks them) ---------- */
// Words Lance expects to hear. A near miss on one of these is a typo.
const LANCE_VOCAB = `
sweep sweeping sweeper hard harder faster fast deeper stop stopping curl curling bend twist spin turn
hurry brush scrub push pound more baby babe daddy please sexy naughty dirty spank moan right there
`.trim().split(/\s+/);
// Real words that sit one letter away from the vocab: never call these typos.
const LANCE_REAL = new Set(`
sweet sweat swept steep sheep sleep sleeper steeper sweeter weeping sleeping shopping stomping stooping
father master caster fasten foster easter taster harden header herder larder warder harper
keeper deepen pleas lease plead pleased paddy caddy laddy teddy hurray harry furry curry
blush brash crush shrub scrum twit round sound mound found bound wound hound pond hurling furling
sex dirt rights there their where three moon mean mown stoop
`.trim().split(/\s+/));

const isSwap = (a, b) => a.length === b.length && osa(a, b) === 1 && [...a].sort().join() === [...b].sort().join();
// "babby" -> "baby": one letter typed twice
const isDoubled = (t, w) => t.length === w.length + 1 && [...t].some((c, i) => i > 0 && c === t[i - 1] && t.slice(0, i) + t.slice(i + 1) === w);

// Returns [{ typo, meant }] for each garbled vocab word in the message.
function findTypos(raw, names) {
  const toks = norm(raw).replace(/'/g, '').split(/[^a-z]+/).filter((t) => t.length >= 3);
  const out = [];
  for (const t of toks) {
    if (LANCE_VOCAB.includes(t) || LANCE_REAL.has(t) || (names && names.has(t))) continue;
    if (englishIntent(t) || isSpicy(t)) continue; // already understood as-is
    for (const w of LANCE_VOCAB) {
      // short words: only a swapped or doubled letter counts (avoids "hand" -> "hard")
      const hit = w.length <= 4 ? isSwap(t, w) || isDoubled(t, w) : Math.abs(w.length - t.length) <= 1 && osa(t, w) === 1;
      if (hit) { out.push({ typo: t, meant: w }); break; }
    }
  }
  return out;
}

/* ---------- The three sweepers ---------- */
const SWEEPERS = [
  {
    id: 'french',
    name: 'Jacques',
    color: 'var(--french)',
    hex: '#2f6fd6',
    intro: `Bonjour, skip. Je balaie seulement quand tu me parles en français. Seulement en français.`,
    introNote: `Jacques only listens to French. Typos are fine. A single English word and he pretends you said nothing.`,
    chirps: {
      hog:       ['La ligne de hog, chef. Elle est là-bas.', 'Même ma grand-mère lance plus loin.'],
      through:   ['Trop fort ! On n’est pas au bowling.', 'Au revoir, la pierre.'],
      side:      ['C’est le mauvais côté, chef.', 'Tu vises la piste d’à côté ?'],
      fgz:       ['La règle des cinq pierres… tu connais ?', 'Interdit, chef. Totalement interdit.'],
      light:     ['Trop court. Comme ma patience.', 'C’est léger, ça.'],
      heavy:     ['Trop lourd. Beaucoup trop.', 'Doucement, chef, doucement.'],
      ignored:   ['Ha ! Même eux ne t’écoutent pas.', 'Personne ne t’écoute, chef.'],
      theyScore: ['Bravo. Pour eux.', 'Quelle catastrophe.'],
      lose:      ['C’est fini. Je rentre en France.'],
    },
    curlTip: ['Psst, chef. On peut aussi la faire tourner. Dis-moi « Tournez ! »', 'Tu sais, si tu veux plus d’effet, dis « Courbez ! ». En français, bien sûr.'],
    replies: {
      distance: ['Oui chef ! On balaie !', 'Plus fort ? Avec plaisir !', 'Allez, allez, allez !', "D'accord, je frotte !"],
      curl: ['Compris, on la fait tourner.', 'Je balaie pour l’effet !', 'Ça va courber, chef.'],
      stop: ['On arrête.', "D'accord, je lâche.", 'Stop… euh, pardon : halte !'],
      english: ['Pardon ? Je ne parle pas anglais.', 'Quoi ? En français, s’il te plaît.', '…', 'Hein ? Je ne comprends pas.', 'Désolé, c’est de l’anglais, ça.'],
      suggest: ['Pardon ? Tu veux dire : « %s »', 'Ah… je crois que tu voulais dire « %s »', 'En français, chef : « %s »', 'Non. On dit : « %s »'],
      unclear: ['Euh… balayer, tourner ou arrêter ?', 'Je comprends le français, mais pas l’ordre.'],
      noRock: ['La pierre ne bouge pas, chef.', 'Attends le lancer !'],
    },
    respond(text, ctx) {
      const p = frenchParse(text, ctx.names);
      if (!p.french) {
        const fr = suggestFrench(text);
        return { reply: fr ? pick(this.replies.suggest).replace('%s', fr) : pick(this.replies.english), action: null };
      }
      if (!p.intent) return { reply: pick(this.replies.unclear), action: null };
      if (!ctx.moving) return { reply: pick(this.replies.noRock), action: null };
      return { reply: pick(this.replies[p.intent]), action: p.intent };
    },
  },
  {
    id: 'polite',
    name: 'Prudence',
    color: 'var(--polite)',
    hex: '#2e9a57',
    intro: `Hello! I’m delighted to sweep for you. All I ask is a little courtesy: a please or a thank you.`,
    introNote: `Prudence needs a “please” or a “thank you” in every call.`,
    chirps: {
      hog:       ['Oh, that’s alright! The hog line is very far away.', 'Not to worry, dear. Warm-up throw!'],
      through:   ['A little enthusiastic! That’s okay.', 'Lots of energy! We can work with that.'],
      side:      ['Oops! Happens to the best of us.', 'That’s alright, the sides are very close.'],
      fgz:       ['Oh dear, I think there’s a rule about that. Don’t worry!', 'Silly rule anyway. You’re doing great.'],
      light:     ['Just a smidge short! Next one, I’m sure.', 'So close! I’m proud of you anyway.'],
      heavy:     ['A bit of extra oomph there! That’s okay.', 'Strong arm! We’ll fine-tune it.'],
      ignored:   ['Don’t take it personally, dear. Maybe try asking differently?', 'They’ll come around! Keep trying.'],
      theyScore: ['We’ll get them next end! Chin up.', 'That’s fine! Plenty of curling left.'],
      lose:      ['Win or lose, I had a lovely time. Thank you, skip.'],
    },
    curlTip: ['Just so you know, dear, we can sweep for curl too! Simply say “please curl it.”', 'If you’d like it to bend more, ask me to curl it. Politely, of course!'],
    replies: {
      distance: ['Certainly! Sweeping now.', 'Of course! Brooms down.', 'With pleasure!'],
      curl: ['Happily, I’ll coax it to curl.', 'Of course, a little more bend coming up.'],
      stop: ['Stopping now. Thank you for asking nicely.', 'Of course, brooms up.'],
      noPlease: ['I’m sorry, I didn’t catch the magic word.', 'Hmm? Did you forget something?', '…please?', 'Ask me nicely.'],
      welcome: ['You’re very welcome!', 'My pleasure!', 'Oh, you’re welcome!'],
      pleaseWhat: ['Please what, dear?', 'Happy to help, but with what?'],
      noRock: ['The stone isn’t moving yet, dear.', 'Once it’s thrown, I’d be glad to.'],
    },
    respond(text, ctx) {
      const s = norm(text);
      const please = /\b(ple+a*s+e*|pl[sz]+)\b/.test(s);
      const thanks = /\b(thank(s| you| u| ya)?|thx|ty)\b/.test(s);
      const intent = englishIntent(text);
      // either magic word will do
      if (!intent) return { reply: pick(thanks ? this.replies.welcome : please ? this.replies.pleaseWhat : this.replies.noPlease), action: null };
      if (!please && !thanks) return { reply: pick(this.replies.noPlease), action: null };
      if (!ctx.moving) return { reply: pick(this.replies.noRock), action: null };
      return { reply: pick(this.replies[intent]), action: intent };
    },
  },
  {
    id: 'dirty',
    name: 'Lance',
    color: 'var(--dirty)',
    hex: '#de4f99',
    intro: `Hey. I’ll sweep. But you’ve gotta make it sound good. Just “harder” won't do it. “Harder, baby”? Now we’re talking.`,
    introNote: `Lance only listens if it sounds dirty, or like begging. A plain command isn't enough. He always stops when told, though.`,
    chirps: {
      hog:       ['Didn’t even make it halfway? Happens to a lot of guys.', 'Premature release, skip.'],
      through:   ['Too hard, too fast. Pace yourself.', 'Whoa, finished way too early, huh?'],
      side:      ['Wrong hole, babe.', 'Missed the whole target. Bold.'],
      fgz:       ['Ooh, breaking the rules. Naughty.', 'Rules are hot, but you broke them.'],
      light:     ['Came up short, huh? It’s okay, it happens.', 'Couldn’t go the distance, skip?'],
      heavy:     ['Easy, tiger. Overshot it.', 'Too much, too soon.'],
      ignored:   ['They don’t respond to you like I do.', 'Maybe you just don’t know how to talk to them.'],
      theyScore: ['We just got scored on. And not the fun way.', 'Ugh. They got in before us.'],
      lose:      ['Lost. At least the after-party’s still on.'],
    },
    curlTip: ['You know I can make it bend for you, right? Just tell me “curl it, baby.”', 'Never asked me to curl it for you? Try “bend it for me, baby.” I don’t bite. Much.'],
    replies: {
      distance: ['Ohh, you like it hard? Sweeping!', 'Say less, baby.', 'Mmm, I’ll go all night.', 'Yes, skip. YES.'],
      curl: ['Mmm, I’ll make it bend for you.', 'Ooh, you want it curvy.', 'Twisting it just how you like it.'],
      stop: ['No means no. Pulling out.', 'Stopping. Consent is sexy, skip.', 'Safe word received. Brooms up.', 'You said stop, I stop. That’s just good manners in the bedroom AND on the ice.', 'Alright, alright. Respecting your boundaries, babe.'],
      boring: ['That’s it? Talk dirty to me.', 'Ugh, you sound like my accountant.', 'Say it like you mean it.', 'Boring. Try again, sweetheart.'],
      noIntent: ['Mmm… but what do you want me to DO?', 'I’m listening. Sweep, curl, or stop?'],
      noRock: ['Patience, tiger. Throw it first.', 'Nothing’s moving yet, babe.'],
      typo: [
        '“%s”? Babe, your moaning is getting unintelligible.',
        '“%s”… Use your words, skip. Real ones.',
        'Whoa, “%s”? I like it when you lose control, but I can’t understand you.',
        'Enunciate, baby. “%s” isn’t a moan, it’s a keyboard smash.',
        '“%s”? Slow down, I can’t make out a thing you’re moaning.',
        'Mmm, so worked up you forgot how to spell. “%s”?',
      ],
      typoStop: ['Couldn’t even spell it, but I know a stop when I hear one. Brooms up.', 'Garbled, but that sounded like a stop. Pulling out.'],
    },
    respond(text, ctx) {
      const intent = englishIntent(text);
      const spicy = isSpicy(text);
      // stop always works: no means no
      if (intent === 'stop') return ctx.moving ? { reply: pick(this.replies.stop), action: 'stop' } : { reply: pick(this.replies.noRock), action: null };
      const typos = findTypos(text, ctx.names);
      if (typos.length) {
        // a mangled "stop" still stops
        if (typos.some((t) => englishIntent(t.meant) === 'stop')) {
          return ctx.moving ? { reply: pick(this.replies.typoStop), action: 'stop' } : { reply: pick(this.replies.noRock), action: null };
        }
        return { reply: pick(this.replies.typo).replace('%s', typos[0].typo), action: null };
      }
      if (!spicy) return { reply: pick(this.replies.boring), action: null };
      if (!intent) return { reply: pick(this.replies.noIntent), action: null };
      if (!ctx.moving) return { reply: pick(this.replies.noRock), action: null };
      return { reply: pick(this.replies[intent]), action: intent };
    },
  },
];

if (typeof module !== 'undefined') module.exports = { SWEEPERS, englishIntent, frenchParse, isSpicy, norm, suggestFrench, findTypos };
