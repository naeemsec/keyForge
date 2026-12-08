# KeyForge

**A free, adaptive touch typing tutor that runs entirely in your browser.**

KeyForge teaches touch typing lesson by lesson, the way classic tutors like TypingMaster do, but it also watches how you are doing. When you struggle it gives you easier words. When you improve it makes things a little harder. There is no account, no backend and no build step. Your progress is saved in your browser.

> Live demo: _add your link here after deploying_

---

## Features

- **14 lessons**, from the home row to capitals, numbers, special marks and the numeric keypad.
- **Three difficulty levels** (Beginner, Medium, Professional) that change how strict the unlock rules are. You pick one on first launch and can change it any time in Settings.
- **Adaptive difficulty.** Five modes from Very easy to Hard. The tutor moves up and down by itself, based on your accuracy, speed and how often you get stuck.
- **Real words, not random letters.** Text is built from real words that only use the keys you have unlocked. Words you often get wrong come back more often.
- **Old keys are never forgotten.** About 30% of the words in every lesson use only older keys, starting with the ones you are weakest on.
- **Timed practice** (3, 4 or 5 minutes) with extra words for your newest keys. When time is up, typing locks and you see a summary with speed, accuracy, mistakes, your speed graph and what is still missing to unlock the next lesson. Then you can continue with the same timer or practice freely.
- **Unlimited practice of earlier lessons.** Go back to any unlocked lesson as long as you like. Fresh words every time.
- **Unlock celebration.** When a new lesson unlocks, a dialog shows the new keys and lets you start practicing them straight away.
- **Speed graph per lesson.** One point per paragraph, filled dots for passed paragraphs, a dashed goal line. The graph starts fresh when a new lesson unlocks.
- **Unlock checklist.** You can always see exactly what is still missing (stars, passes in a row, mode, clean hits on new keys).
- **On-screen keyboard** that highlights the next key, the correct Shift side, and how well you know each key. Includes a separate numeric keypad layout.
- **Daily goal and streak**, warm-up lessons after a break of 3 days or more, and a break reminder after 20 minutes of typing.
- **Profile page** with your letters, weak words, slowest letter pairs and recent lessons.
- **Settings:** themes (light, dark, midnight, forest, sunset, mono), text size, lesson length, on-screen keyboard on or off, difficulty level, and switches to hide parts of the practice screen so you only see the text and the keyboard.
- **SEO ready:** meta tags, Open Graph and Twitter cards, JSON-LD and a sitemap.

## Quick start

There is nothing to install.

```bash
git clone https://github.com/<your-user>/keyforge.git
cd keyforge
```

Then either open `index.html` in a browser, or serve the folder with any static server:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

To deploy, upload the folder to any static host (GitHub Pages, Netlify, Cloudflare Pages, and so on).

## How it works

### Lessons

| # | Lesson | New keys |
|---|--------|----------|
| 1 | Home Row | `a s d f j k l ;` |
| 2 | E and I | `e i` |
| 3 | R and U | `r u` |
| 4 | T and O | `t o` |
| 5 | Shift and Capitals | `Shift` |
| 6 | Q W Y P | `q w y p` |
| 7 | G and H | `g h` |
| 8 | V N , . | `v n , .` |
| 9 | C and M | `c m` |
| 10 | Z X B / | `z x b /` |
| 11 | ' - ? ! | `' - ? !` |
| 12 | Numbers | `1 2 3 4 5 6 7 8 9 0` |
| 13 | Special Marks | `@ # $ % ^ & * ( ) _ + = { } [ ] \ \| : " < >` |
| 14 | Numeric Keypad | keypad layout |

### Passing a paragraph and unlocking the next lesson

A paragraph is **passed** when your accuracy and speed both reach the targets. The speed goal starts at 10 WPM in lesson 1 and grows by 2 WPM per lesson, up to 35 WPM. The goal is scaled by the current mode and by the difficulty level.

The next lesson unlocks when **all** of these are true:

1. You have enough **stars** (one per passed paragraph).
2. You have enough **passes in a row** (one failed paragraph resets this counter).
3. The mode is **Normal or above**.
4. Every new key has enough **clean, timed hits**.

| | Beginner | Medium | Professional |
|---|---|---|---|
| Accuracy to pass | 85% | 90% | 95% |
| Stars needed | 3 | 4 | 5 |
| Passes in a row | 2 | 2 | 3 |
| Clean hits per new key (letters) | 12 | 20 | 30 |
| Speed goal | 60% | 80% | 100% |

For the Numbers, Special Marks and Keypad lessons the required hits are scaled the same way from their own base values (15, 4 and 80).

### Adaptive difficulty

The difficulty dial has five modes: Very easy, Easy, Normal, Challenge, Hard.

- A paragraph counts as **bad** when accuracy is below 85%, speed drops 30% under your recent average, you get stuck on one key (3 wrong presses on the same character), or you press `Esc` in the middle. Two bad paragraphs in a row move you one mode down. Accuracy below 70% moves you down at once.
- In **Easy** modes the words are short, there is less punctuation and fewer capitals, and words you struggle with rest for a while. Two passes in a row take you back to Normal.
- In **Normal**, three great paragraphs in a row (accuracy 97% or more and the speed goal reached) move you one mode up. Challenge and Hard use longer words and more punctuation and capitals.

### Text generation

Words come from a word list filtered to the keys you have unlocked. Each word has a weight. Words you got wrong recently, words with your weakest key, words with the keys of the current lesson and (in Challenge and Hard) longer words are picked more often. Keys that still lack clean hits for unlocking get extra practice words, so rare letters do not block you. Numbers, special marks and keypad lessons use generated tokens instead of words.

### Timer

The timer counts **typing time only**. It pauses after 3 seconds without typing. Press `Enter` or click the timer to start or stop it. Timed practice counts down typing time, not wall-clock time.

### Where your data is stored

Everything stays in your browser's `localStorage`. Nothing is sent anywhere.

| Key | Content |
|-----|---------|
| `typemaster` | Progress: key stats, unlocked keys, stars, lesson history, weak words, streak |
| `keyforgeLevel` | Chosen difficulty level (`beginner`, `medium`, `pro`) |
| `keyforgeShow` | Which parts of the practice screen are visible |
| `keyforgeCfg` | Theme, text size, lesson length, keyboard on or off |

Clearing site data resets everything. "Reset progress" on the Profile page deletes progress but keeps your level and settings.

## Project structure

```
index.html              Page layout, dialogs, SEO tags
style.css               All styles and themes
words.js                Word lists and drills (data only)
settings.js             Themes, text size, lesson length, keyboard toggle, icons
levels.js               Lesson list, key order, goals, difficulty dial, Levels page
track.js                Letter pair stats, weak words, lesson history, speed graph
app.js                  Core: typing, text generation, timer, adaptive loop, unlocks, dialogs
learn-touch-typing.html SEO article page
robots.txt, sitemap.xml, favicon.svg, og-image.png
```

Scripts load in this order: `words.js`, `settings.js`, `levels.js`, `track.js`, `app.js`.

## Customizing

The main knobs are at the top of `app.js` and in `levels.js`:

- `DIFFS` in `app.js`: the three difficulty levels (accuracy, stars, passes in a row, hits per key, speed goal). Add or change a level here.
- `TARGET_WPM`, `IDLE_MS`, `DAILY_MS`, `BREAK_MS`, `WARM_DAYS`, `GOOD_BACK`: speed ceiling, idle pause, daily goal, break reminder, warm-up trigger, passes needed to leave Easy mode.
- `LESSONS` in `levels.js`: lesson names and keys. Keys unlock in the order they appear.
- `adapt()` in `app.js`: when the dial moves up or down.
- `words.js`: add or replace words. Words may only use letters from the lessons.

## Before you publish

- Replace `YOUR-DOMAIN.com` with your real domain in `index.html`, `learn-touch-typing.html`, `robots.txt` and `sitemap.xml`.
- Finish the article in `learn-touch-typing.html`.
- After going live, add the site to Google Search Console and submit `sitemap.xml`.
- Add a `LICENSE` file (for example MIT) and say so here.

## Roadmap

- Spaced revision of older keys.
- Timed practice based on wall-clock time as an option.
- More word lists and languages.

## Contributing

Issues and pull requests are welcome. The project is plain HTML, CSS and JavaScript, so there is nothing to set up beyond a browser.