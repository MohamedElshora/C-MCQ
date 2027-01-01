# C# MCQ Quiz: summary of changes (1 Jan 2027)

- **Language popup:** on the first visit, after the startup animation and before the tutorial, you choose العربية or English. It doesn't return once a language is saved.
- **Tutorial:** new first step showing the language button. Fixed the "Practice or Exam" step, which was skipped in Arabic.
- **PC default theme:** Fusion Dark (was Fusion). A theme picked by hand is kept. Phones are unchanged.

# C# MCQ Quiz: summary of changes (30 Dec 2026)

## Fonts
- **Space Grotesk** for the whole interface, replacing Sora, Manrope and Fraunces.
- **JetBrains Mono** for code views.
- Both are self-hosted in `fonts/` with their licences, so they work offline. Google Fonts now only supplies the Arabic font.
- Italic styling was removed.

## New theme: Fusion Dark
- AMOLED black, neon white and glass cards, using the Fusion layout.
- Added beside the original Fusion. Both are in the theme menu.
- Glow on the headline, main buttons, logo, switched-on toggles and selected topic.
- Lite graphics turns off the blur and most of the glow.

## Design cleanup
**Fusion and Fusion Dark**
- Removed the concentric rings, giant `{ }`, diamond dividers, stacked card edges and corner ornaments.

**All themes**
- More consistent corner radius.
- Press feedback on buttons and answer options.
- Theme and search popups are solid or nearly solid, so text behind them doesn't show through.
- Removed decorative emoji from labels, the install button and result messages.

**Midnight, Daylight, Light, Dark, AMOLED Black**
- Same colours and layout.
- "All Topics" now spans the grid; lecture cards are more compact, with the question count under a divider.
- Removed the card tilt and spotlight effect, and the coloured glows on selected cards and buttons.
- Quieter header buttons and resource links.
- Softer background colour in Daylight.
- Answer options no longer slide on hover; the explanation panel has a neutral background.
- The flat themes use borders instead of drop shadows.
- The phone header is more opaque, so scrolled text doesn't show through.

## Fixes after first use
- **"Your quiz" panel:** it now fits the window beside the topic list, so Start quiz stays reachable. On short windows the code preview is hidden to save space. At large text sizes the panel scrolls on its own.
- **Bottom bars on phones:** frosted blur on glass themes at Full graphics, nearly solid otherwise.
- **Question map:** starred questions now show a star in every theme (before, only Fusion drew it).
- **Starred questions:** gold outline in every theme.
- **Dialogs and notices:** nearly solid, so they stay readable.
- **Fusion header with animations off:** now has a solid backing.

## Fewer themes
- Removed Aurora, Ocean and Classic Indigo Slate, leaving Fusion, Fusion Dark, Midnight, Daylight, Light, Dark and AMOLED Black.
- A saved Aurora or Ocean choice moves to Midnight, and Classic Indigo moves to Dark.
- The "site is lagging" prompt on desktop now offers Dark.
- Settings, dialogs and the theme menu are solid, with no glass or transparency.

## Files
| File | Change |
|---|---|
| `refine.css` | New: fonts, design cleanup, Fusion Dark colours |
| `fonts/` | New: font files and licences |
| `app.js` | Fusion Dark, font loading, emoji removal |
| `index.html` | Fusion Dark on startup, font preload, new stylesheet, build number |
| `app.css`, `fusion.css`, `extras.css` | Font and italic changes |
| `sw.js` | Offline cache includes the new files |
| `scripts/build_offline.py` | Embeds the fonts and `refine.css` |
| `dist/cs-quiz-offline.html` | Rebuilt |

## Testing
- A 10-question quiz, search and the shortcuts panel behaved the same before and after in the themes that remain, and worked in Fusion Dark.
- No sideways scrolling at phone widths in every theme.
- The offline file loads with the new fonts.
- Not tested on a real phone, and the Arabic web font couldn't load in the test environment.

## Design guidance used
Three skills listed on skills.sh: frontend-design (Anthropic), web-design-guidelines (Vercel) and emil-design-eng (Emil Kowalski).

## When uploading
Include `fonts/` and `refine.css`. The default themes are unchanged: Fusion on desktop, Light on phones.

## Update: Settings button and light Fusion (30 Dec 2026, build 20261230-b)

### Settings button while answering
- A gear button now sits to the right of the progress ring in the quiz header and opens Settings in one click.
- The Settings button inside the progress ring menu is still there.
- To fit it on phones, the header is tighter on narrow screens and the timer no longer wraps.

### Fusion is now a light theme
- Fusion now uses the Daylight colours, making it the light version of Fusion Dark. It replaces the old navy Fusion; no theme was added.
- Includes the background colour blobs, code colouring, warning text, startup screen and browser bar colour.
- Layout, animations and features are the same. Fusion Dark keeps its colours.
- Anyone with Fusion saved, including the desktop default, now sees the light version.

### Files changed
| File | Change |
|---|---|
| `app.js` | Gear button, Fusion swatch and browser colour, background colours |
| `refine.css` | Light Fusion colours, header spacing |
| `index.html` | Light startup colour, build and version numbers |
| `sw.js` | Offline cache version raised |
| `dist/cs-quiz-offline.html` | Rebuilt |

### Testing
- Checked in a headless browser at desktop and phone sizes: home, quiz, Settings, theme menu, search, question map and results.
- Quiz header checked at 320px and 360px in Fusion, Fusion Dark, Daylight and Light.
- Not tested on a real phone.

## Update: softer colours (30 Dec 2026, build 20261230-c)
- Purple and indigo accents are now a muted slate blue in Fusion, Daylight, Midnight, Light, Dark and AMOLED Black. Fusion Dark already had none.
- Fusion and Daylight also have a more neutral background, softer colour blobs and grey-blue text instead of navy.
- The theme menu dots, intro, sound prompt and tutorial highlight use the new colours.
- Code colouring keeps the Visual Studio palette.
- Layout, animations and features are unchanged.
- Files: `refine.css`, `fusion.css`, `app.css`, `extras.css`, `app.js`, `index.html`, `sw.js` and the rebuilt offline file.
- Checked in a headless browser on the desktop home screen in the six changed themes.

## Update: clearer quiz setup, Practise buttons (30 Dec 2026, build 20261230-d)

### "Set up your quiz" panel
- The code preview shows on laptop screens again, and the panel is compact enough to fit with its Start button.
- It names the chosen topic and says where to change it.
- "Mode" is now "Show answers": Practice (after each question) or Exam (at the end).
- "Number of questions" is now "How many questions".
- The Start button says what will happen, for example "Start exam · 20 questions". The phone bottom bar says "Start practice" or "Start exam".

### Practise under every topic
- Midnight, Daylight, Light, Dark and AMOLED Black now have a Practise button under each topic, as Fusion does.
- It uses the panel's answer timing, question count and shuffle settings.

### Phone quiz header (redone)
- Buttons are back to a comfortable tap size. On very narrow screens the topic name is hidden to make room.

### Design guidance used (from skills.sh)
- impeccable (clarify and distill guides), emilkowalski/skills (break-ui) and Vercel's web interface guidelines.

### Testing
- Panel fit checked in a headless browser at window heights from 600 to 950 px in Fusion, Fusion Dark, Daylight and Dark.
- Not tested on a real phone.

## Update: lecture dropdown, All Lectures, focus ring (30 Dec 2026, build 20261230-e)
- Sanfoundry is no longer under "Question banks". The heading is now "From the web, not our course", and its card says it is from sanfoundry.com.
- "Set up your quiz" has a Lecture dropdown with "All lectures" and each lecture. Sanfoundry, Claude and Gemini are not listed.
- "All Topics" is now "All Lectures" everywhere: 634 course questions, without Sanfoundry, Claude or Gemini. Those still have their own cards.
- The hand-drawn jagged focus outline (Tab key) is replaced by a plain ring in every theme.
- Files: `app.js`, `app.css`, `fusion.css`, `refine.css`, `index.html`, `sw.js` and the rebuilt offline file.
- Checked in a headless browser in Fusion, Fusion Dark and Daylight: dropdown, question counts, Tab focus and starting a quiz.

## Update: exam confetti, smoother intro skip (30 Dec 2026, build 20261230-f)
- Exam mode: a right answer on the first pick gets a bigger confetti burst. Wrong picks and changed answers get none.
- Exam mode: the 25/50/75/100% progress confetti is off, so confetti only ever means a right answer. The text banner stays.
- Skipping the startup animation fades its sound out and plays the closing chime, instead of cutting to silence.
- Files: `app.js`, `index.html`, `sw.js` and the rebuilt offline file.

## Update: shuffle off by default (30 Dec 2026, build 20261230-g)
- Questions and answers keep their original order unless shuffle is switched on.
- Returning visitors also start with it off once; a choice made from now on is remembered.
- Files: `app.js`, `index.html`, `sw.js` and the rebuilt offline file.

## Update: accent colour wheel (30 Dec 2026, build 20261230-h)
- Settings has a colour wheel that changes the blue in every theme, with an "Original blue" button.
- Only the hue changes; lightness and strength stay as designed. Greens, reds, ambers and code colouring are unchanged.
- Files: `app.js`, `refine.css`, `index.html`, `sw.js` and the rebuilt offline file.

## Update: tutorial (30 Dec 2026, build 20261230-i)
- New steps for Practice or Exam (including the confetti) and the accent colour wheel.
- The Start step now says shuffle is off unless switched on.
- People who already finished the tutorial can replay it from Settings.
- Files: `app.js`, `index.html`, `sw.js` and the rebuilt offline file.

## Update: teal default, solid bottom bar (31 Dec 2026, build 20261231-a)
- The default accent is now teal (hue 289 on the wheel). "Original blue" still switches to blue.
- Visitors who never picked a colour move to teal once; a picked colour is kept.
- Fixed the see-through bottom bar in Fusion Dark on Balanced graphics, where question numbers showed through it.

## Update: phone default and heavy-theme warning (31 Dec 2026, build 20261231-b)
- Phones now start on Light, or AMOLED Black when the phone is in dark mode, and follow that setting until a theme is picked.
- Phones saved on Light (the old default) follow the new rule too.
- Switching to a heavier theme (flat to glass or Fusion, glass to Fusion) shows a large warning first. Keeping the current theme is the highlighted choice.
- The lag prompt on phones offers the same theme as the default.

## Build 20270101-a: English / Arabic

- New button in the top bar (**ع** / **EN**) and a **Language** row in Settings. The choice is remembered. English is the default.
- Arabic translates the site's own text (menus, buttons, dialogs, tutorial, results, stats, messages) and lays the page out right-to-left.
- Left as written: questions, options, code, explanations, lecture titles, topic-set names and the "C# MCQ Quiz" name.
- In Arabic, "next" is on the left, so the arrow keys and swipe direction mirror too.
- New files: `i18n.js` (all Arabic wording; edit it there), `fonts/cairo-arabic.woff2` + licence, so Arabic also works offline.
- When app.js gets new on-screen text, add its Arabic line to `i18n.js`, otherwise it shows in English.
