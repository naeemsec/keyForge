/* KeyForge words. Add your own words and letter combinations here, any time.
   The app only uses words whose letters are ALL unlocked in the current level. */

const toList = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v.split(/\s+/)]));

/* Words that help practice each letter (focus sessions use these first) */
const LETTER_WORDS = toList({
  e: "tea eat ate teen tent neat net ten tote tenet eaten nineteen seen sheet street retreat",
  t: "tin ton tan tot tat tent taint tone note intent notion tenant attain attention total start state",
  a: "ant ante anti oat aeon antenna attain nation innate taint tenant annotate eat tea air art area",
  o: "one ion ton toe not noon onion notion tone note intone tonne annotate iron zoo moon soon",
  i: "in it tin tie nit nine ion intent intone onion notion inane innate taint anti tire iron",
  n: "an in on no nine noon nation nineteen tenant antenna tent net ten intent innate not",
  s: "sat set sit sin son sea see so is as seat east nest nose stone stain tension season station assist insist sonnet tennis assent",
  r: "ear are ore oar roe rat rot rate rote tear art air rain rein rise rose rest rent star store train trait retain senior treat restore ration ratio iron siren",
  h: "the this that than then thin hat hit hot hen her his hear heat earth north shine share shore shirt short shot shoe hint horn horse honest hoist tenth thorn there three their other another heart sheet throne thirst",
  l: "let lit lie lot line lone lost list least listen silent little letter late later alert alter lane lean learn lens lion loan lose sale tale tall tell hall hill hello rail real role roll still steal stale island aisle",
  d: "dad did den dot done door dear deal dial date dine drain dirt dread delete red rod ride side slide hide solid aid end and odd old hand hold held load lead land tide trade trend stand sand send noted",
  c: "can car cat cot cone coin core care case cast clean clear close cold city nice ice rice price slice scene since science cotton action section station creation reaction election direction contain cent center central circle",
  u: "use user used sun run sure our out sound round found ground around hound under until unit unite tour hour route house mouse soul cure cute cut nut hut tune unless cause clause caution auction",
  m: "man men more most move make made name same time team room moment minute number summer mind mine mouth mother music much must moon mean meat mate metal mile mild mail main mist mention mission mountain monitor",
  f: "for from first form found four free friend front full future fast fine fire fish food foot fact fan far fat fit after often safe life left forest finish fashion factor famous fortune fault fund",
  p: "people place plan play point power problem paper part pass past pay pen pet pin pit pot put pure paint plant plate press price print prove public pull push spot step stop speak spend sport support option portion operation partner perform pattern purpose",
  g: "give go good great ground group green get got going again against gone game gain gate gather glad glass ghost girl grand grass guide guard guess guest gun gas gold age agent danger orange strange single signal sign string strong spring nothing morning during gentle target garden",
  w: "we what when where which while white who whole why will with word work world would write water way walk want warm watch week well were west win wind window wish woman wonder wait wall wash waste wave wear weather weight winter new now how own row saw law low show snow slow down town brown crown power tower flower answer",
  y: "you year yes yet your young yellow yard day say way may any many only story study party city copy happy money today early easy really family system yours youth typical years layer player type style stay play pay dry try",
  b: "be big bit black blue body book both boy break bring build business but buy by bad bag ball band bank base bath bear beat bed bell best bill bird boat bone born boss bottom brother brown busy able table number remember member bee bet bin bus bush brain brave bread breath bridge bright",
  v: "very view voice visit value village have give live love move over ever even every never river seven level heavy drive drove dive above serve save wave valley various vote van vast vital vision event invite invest advice venture",
  k: "keep kind king know knew kitchen key kid make take look book work walk talk think thank back black check clock rock stick street stock speak week break bank drink market kept kick kill kiss kite knee knife knock knot skin sky skill risk task desk park dark mark milk silk sink ask ink link lake wake weak",
  x: "box fix six next text exact expect example explain extra expert mix relax exit fox tax axe taxi exercise explore express except excuse excite exam exist index complex sixty oxygen toxic",
  j: "just job join joy jump jet joke journey jacket jam jar jaw judge juice july june jungle junior major enjoy project subject object reject eject inject adjust jeans",
  q: "quick quite question quiet quote quality quarter queen quit quest quickly require square equal sequence request quota squad squid squash",
  z: "zero zone size lazy crazy freeze zoo amaze zebra zip zinc zeal zest prize seize breeze sneeze dozen frozen citizen horizon organize realize maze haze razor daze gaze blaze glaze quiz jazz buzz fizz fuzz"
});

/* Letter combinations (used only in focus sessions as short drills) */
const COMBOS = toList({
  e: "er ed es en ea ee re ent", t: "th ti te ta to tion ter", a: "an ar at ac al ay ate", o: "on or of ou ow oo ion",
  i: "in it is io ie ing ion", n: "nt nd ng ne na ion ing", s: "st se sh so ss ist", r: "re ra ri ro er ar ir",
  h: "th he ha hi ho sh ch", l: "le la li lo ll ly", d: "de di da do ed ld nd", c: "ch co ce ca ci ck",
  u: "un ur us ou ue ul", m: "me ma mi mo mm em", f: "fo fi fa fe ft of", p: "pe pa pi po pr pl",
  g: "ge gr gi go ng gh", w: "wh wa we wi wo ow", y: "ye ya yo ay ey ly", b: "be ba bi bo br bl",
  v: "ve va vi vo ev ov", k: "ke ki ka ck sk ok", x: "ex xt xp ix ax ox", j: "ja je jo ju", q: "qu que qua quo qui",
  z: "ze za zi zo zz"
});

const EARLY_WORDS = "ad add ads adds alas alfalfa all as ask asks dad dads fad fads fall falls flak flask flasks lad lads lass sad salad salads sass aside asked desk desks disk disks deal deals dial dials die dies fake false feed feel feels field fields file files fled flies idea ideas ideal jade jail kid kids kill kills kiss lake lakes lead leaf leak lies life like liked likes seed sees side sides sleek slide slides skid skis skill fur furs sure lure rude rule rules ruler user used rise risk ride rides rider fire fires drill drills ruse rural read real rear red rid raid rail sail sale sell seal dress tool tools took look looks door doors floor floods stood stool roof soft sort store story tour tours oil oils old odd oak foot food fool fort frost sofa solo total toast told tile tiles title titles tried trial trust root roots riot";
const PUNCT_WORDS = "it's don't can't isn't that's let's won't didn't she's he's we're you're they're well-known so-so first-class twenty-one mid-day and/or yes/no his/her he/she on/off";

/* Short drills for each lesson (used when the word pool is small, and in focus sessions) */
const LESSON_DRILLS = toList({
  1: "asdf jkl; fjfj dkdk slsl a;a; fdsa ;lkj jf kd ls a; ff jj dd kk ss ll aa sad; ask; fall; jak; lad; flask;",
  2: "ed de ik ki ei ie eik die fed kid lie sea see lei ids elk ilk fee",
  3: "fr rf ju uj ur ru rur uru fur jur rue sue lure rule",
  4: "ft tf jo oj ko ok lo ol tot oft dot lot sot tit tie toe",
  5: "AS DF JK Ask Dad Sal Jake Lisa Kate Fred Jill Ida Todd Eli Lou Ted Rita",
  6: "qu qa wa wq ya yp py pq quit quite quiet quad sway wipe pay paw yap wasp spy yaw quip",
  7: "gh hg fg gf jh hj gag hag dig sigh high fight light eight right night sight height",
  8: "fv jn vn nv f, j. n, v. van vine nine. even, never. seven, over. line, vent.",
  9: "cm mc ck mk cl ml cam cod clam comic comb mice come cream dome",
  10: "zx xz bz zb x/ /z b/ az ax zinc zone box fix text next size zeal buzz fizz and/or",
  11: "it's don't can't ?! a-b-c well-known what? stop! really? wow!"
});

/* Short common words (always allowed) */
const COMMON = "at to it an in on no is as so we be by".split(" ");

/* All words together, without duplicates */
const WORDS = [...new Set([...COMMON, ...EARLY_WORDS.split(/\s+/), ...PUNCT_WORDS.split(/\s+/), ...Object.values(LETTER_WORDS).flat()])];