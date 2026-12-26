# SPEC: call, whiteboard, paywall

Product: French speakers learning English, by talking to an AI tutor. Everyone, not only professionals.
Reference: Tenmin for Android 1.1.16. This file describes how that app behaves, in our own words.

**How to read it**

- Plain statements were read in the reference app's client code.
- **[server]** means the client only shows the edge of it. The logic runs on their backend, so we have to design it ourselves.
- **[ours]** means a change or choice made for our app. There are few, and section 5 lists them.
- Timings are the reference values. Keep them in one config file so they can be tuned.
- Do not reuse Tenmin's code, name, mascot, images, sounds, reviews or lesson text.

---

## 1. Call

### 1.1 Lesson types

| Type | What it is | Subtitles by default | Min. user messages for a recap |
|---|---|---|---|
| `MEMORY_MODE` | The main daily lesson, in chapters, built from what the tutor remembers | Off | 1 |
| `WHITEBOARD` | A course lesson with a goal and steps | Off | 2 |
| `CLASSIC_ROLEPLAY` | A scenario: user role, AI role, situation | On | 2 |

The large whiteboard card (section 2) is used by `MEMORY_MODE` and `WHITEBOARD`. Roleplay uses the hint carousel instead.

### 1.2 Starting

1. The user taps a lesson. The app asks the server for a session, then opens `/call/:session_id`.
2. If the server answers "free trial limit exceeded", open the paywall (3.2). For any other error, show a 3 s toast: the lesson couldn't start, try again.
3. On the call screen: disable swipe-back and the Android back button, and keep the screen awake.
4. Get the speaker and microphone ready **before** starting. Hold the audio engine for the whole call.
5. Send `START_CALL` once, automatically. There is no start button. If audio setup fails, reset and show an error so it can be retried.
6. Hold the tutor's first audio until 200 ms after it arrives, so the loading animation can finish.
7. **The lesson clock starts when the tutor's first audio plays**, not when the connection opens.

### 1.3 Connection

- One WebSocket carries JSON events and binary audio. Microphone audio is PCM 16-bit, 24 kHz, in 100 ms chunks.
- Statuses: `CONNECTING`, `CONNECTED`, `ENDED`, `BACKEND_DISCONNECTED`.
- If the socket drops, reconnect automatically. Wait 250 ms, double each time, cap at 10 s, and reset to 250 ms after success.
- If the server closes on purpose (`_DISCONNECT`), do not reconnect.
- If the voice model has to recover before the first audio plays, show a message that changes with the wait:

| Waiting for | Message |
|---|---|
| 0 s | Getting ready |
| 4 s | Taking a little longer |
| 10 s | Server issues, still trying |

- Recovery in mid-call: let audio that is already playing finish, then show the tutor as thinking. If nothing is playing, wait 250 ms first, so short recoveries stay invisible. Clear it when the tutor speaks again.
- **[server]** How the model session is resumed after a drop.

### 1.4 Turn-taking: hold to speak (default)

- Press and hold the orb to record. Release to send.
- Drag more than 0.7 × the orb's size from its centre: show "Release to cancel", with a light vibration. Releasing there discards the recording. Dragging back resumes normally.
- Held for less than 500 ms: show "Hold while speaking" for 2 s.
- **Release grace**, so the last word isn't cut: if voice was heard in the last 50 ms, keep recording until there are 75 ms of quiet, up to 150 ms. Pressing again during the grace continues the same recording.
- First-ever use: after the tutor's first message, show "Hold to Speak" with an arrow. Hide it for good once the user has recorded.
- Events sent: `PTT_PRESSED`, `STREAM_PCM`, then `PTT_RELEASED` or `PTT_CANCELLED`.

### 1.5 Turn-taking: hands-free (setting, off by default)

- The microphone opens when the server says it is listening. The orb is no longer used to record; tapping it stops the tutor's audio and gives the turn to the user.
- Speech detection is Silero VAD. If it fails to load or crashes, fall back to a plain volume threshold.

| Setting | Value |
|---|---|
| Minimum loudness | -50 dBFS |
| Silence that ends the turn | 384 ms |
| Same, while the tutor is speaking and interruptions are on | 64 ms |
| VAD start / stop score | 0.40 / 0.25 |
| Minimum speech frames | 5 (32 ms each) |

- If the user starts again within 10 s of stopping, and the tutor hasn't started speaking, treat it as the **same turn**.
- Echo cancellation (voice processing) is on in this mode.

**Voice interruptions (second setting, off by default)**

- Off: speech over the tutor is not acted on. If the user is still talking when the tutor finishes, their turn starts then.
- On: when the user speaks over the tutor, lower the tutor to 30% volume (120 ms fade). After 540 ms of continued speech, confirm the interruption and stop the tutor. If the user stops sooner, restore the volume and carry on.
- For the first 2 s of the tutor's first message, interruptions are ignored.

### 1.6 What the screen shows

Top bar: logo, remaining-time ring, transcript button.
Middle: whiteboard or hint card, then the orb. The orb shrinks to 80% when a card is visible.
Bottom: one status line and four buttons.

| Button | Action |
|---|---|
| Whiteboard | Show or hide. Shows a dot when hidden content is waiting |
| Help (hold to speak) | Opens three phrases. Tapping one stops the tutor and sends it as a text message |
| Mute (hands-free) | Replaces Help |
| Subtitles | On or off |
| End | See 1.8 |

- Help phrases: "Can you say that slower?", "Can you explain?", "Can you repeat that?"
- Whiteboard and subtitle choices are saved on the device and reused in the next call. Toggling shows "Subtitles On", etc. for 1.5 s.
- Status line priority: toggle message, then "Muted", then "Listening…".
- Orb states: loading, idle, pressing, listening, thinking, speaking, waiting.
- Subtitles follow the audio: words appear as they are spoken.
- Tapping a word opens its meaning, with slow audio playback.
- Transcript panel: all messages, translation, replay. In roleplay, also corrections.

### 1.7 Tutor tools

The tutor can call: `Whiteboard`, `hint_student_what_to_say`, `pronunciation_rating`, `lesson_generation`, `end_call`.

- A tool call is attached to a character position in the tutor's sentence. When speech reaches it, the interface reacts.
- For slow tools (`lesson_generation`): speech pauses there and the orb shows thinking for at least 2 s **and** until the result arrives. Then speech continues.
- **[server]** Tutor prompt, choice of model, when tools are called, how memory is written.

### 1.8 Time limit

- 10 minutes for everyone.
- Tapping the ring shows "7 minutes left", then "Less than a minute left", then "Time is up", with a note that lessons are kept short for quality.
- At zero, **paying users** get a sheet offering "Extend by 3 min" or "End lesson". It can't be swiped away. The extension is offered **once**; the next zero ends the lesson.
- At zero, **free users** go straight to the recap, with no offer.

### 1.9 Ending

| Situation | Result |
|---|---|
| End tapped, course or roleplay, fewer than 2 user messages | "Leave lesson?" dialog. Leaving exits with no recap |
| End tapped, course or roleplay, 2 or more | Straight to the recap, no dialog |
| End tapped, memory lesson, tutor hasn't said goodbye | Dialog. Leaving gives a partial recap if the user spoke at least once, otherwise exits |
| Memory lesson, tutor calls `end_call` | The goodbye plays to the end, then 500 ms, then the recap |
| Time runs out | Recap, or exit if below the minimum messages |

On every ending: cancel timers, send `STOP_CALL` (with `cancelled` true or false), release the audio engine, and refresh vocabulary and progress 2 s later.

Outcome logged: `exited`, `partial` or `completed`, with lesson type, duration and number of user messages.

### 1.10 After the call

1. Recap: a title depending on type and outcome ("Lesson complete", "Roleplay completed", "Good progress" when partial), then stats.
2. Course and memory lessons: store rating (once ever), streak (only if not already active today), then vocabulary (skipped if there are no words).
3. Roleplay: streak if needed, then feedback.
4. **Free users see the paywall once here** (3.2). After closing it they go home. Paying users go back to where they were.

### 1.11 Done when

- [ ] A lesson starts by itself after the tap, and the clock starts on the first tutor audio.
- [ ] Airplane mode for 5 s in mid-call: the app reconnects without a restart.
- [ ] Hold to speak: the last word is never cut, and drag-to-cancel sends nothing.
- [ ] Hands-free with a phone speaker in a quiet room: the tutor does not interrupt itself.
- [ ] A cough shorter than 540 ms does not stop the tutor when interruptions are on.
- [ ] The extension appears once for paying users and never for free users.
- [ ] Every row in 1.9 gives the stated result and logs the right outcome.
- [ ] Tested on a real iPhone and a real mid-range Android, with speaker and Bluetooth.

---

## 2. Whiteboard

### 2.1 Data

The server sends the current board. The client displays it.

```ts
type Board = {
  boardType: "repeat" | "answer" | "choose" | "quiz" | null; // null = repeat
  suggestions: string[];       // English text; several for "choose" or hints
  translations: string[];      // French
  transliterations: string[];  // unused for English [ours]
  wordForWord: { original: string; translation: string; transliteration: string | null }[][];
  boardTexts: string[];        // display version, may hold ___ or [[hidden]]
  boardTranslations: string[]; // same, in French
  minimized: boolean;
};
```

### 2.2 Board types

| Type | Shows | User does |
|---|---|---|
| `repeat` | One phrase, tappable words | Listens and repeats |
| `answer` | "You could say", with a phrase where `___` is a blank | Says it, filling the blank |
| `choose` | Two or more options as buttons | Taps to hear one, says their choice |
| `quiz` | Text where `[[...]]` parts are masked | Tries to say it, taps to reveal |

- `quiz`: tapping the text, translation or "Tap to reveal" uncovers everything and sends `REVEAL_BOARD`, so the tutor knows. The audio button is disabled while the English is masked, so it can't give the answer away.
- `choose` with only one option displays as a normal phrase.
- Buttons under the card: play/stop (spinner while loading) and translation on/off. `choose` has no play button, because each option plays itself. `quiz` always shows its translation line.
- **[server]** Which type to use and when.

### 2.3 When it appears

- Hold to speak: after the tutor finishes speaking, until the user's turn is sent.
- Hands-free: after the tutor finishes speaking. It **stays while the user talks**, then leaves 750 ms after they stop, or when the tutor starts. Speaking again within 750 ms keeps it.
- Never while the tutor is speaking.
- If the user has hidden it, keep it hidden and show the dot on the button. Their saved choice wins over the server's `minimized`.
- New content resets the reveal and goes back to the first item.
- Card height is about 240 px, scaled to the screen. It opens in 150 ms.

### 2.4 Hints in roleplay

- Swipeable cards: phrase, French translation, play button, dots when there are several.
- "Swipe to see more hints" disappears after the first swipe. A close button hides the cards.

### 2.5 Vocabulary

Words shown through hints are collected for the recap: every option of `choose`, the main phrase for `repeat` and `quiz`, nothing for `answer`. Duplicates are removed, ignoring case and punctuation.

### 2.6 Done when

- [ ] All four types render from a fixed JSON sample, with no server.
- [ ] A quiz cannot be heard before it is revealed.
- [ ] The hide choice survives closing the app.
- [ ] In hands-free, the phrase stays readable while the user says it.
- [ ] A 60-character phrase fits a 360 px wide screen.

---

## 3. Paywall

### 3.1 Who has access

| Role | Access |
|---|---|
| `USER`, `PREMIUM_TRIAL`, `ADMIN` | Paid |
| `TRIAL` | Free, until the server says the trial is used up |

- The server decides, twice: `is_trial_exceeded` for the interface, and a refusal when a lesson is started. The client check alone is not enough.
- An active store subscription overrides `is_trial_exceeded`.
- After a purchase, refresh user data right away.
- **[server]** What the free trial contains. **We must choose this number.**

### 3.2 When it opens

| Source label | Trigger |
|---|---|
| `onboarding_end` | End of onboarding, only for users assigned "no trial" |
| `home` | Starts the daily lesson, trial used up |
| `course` | Opens or starts a course lesson, trial used up |
| `roleplay` | Opens or starts a roleplay, trial used up |
| `cards` | From the add-words sheet in Review. Exact condition not traced |
| `after_memory_lesson`, `after_course_lesson`, `after_roleplay` | End of the recap, any free user, once per recap |
| `pro_banner` | Taps the Pro banner in the profile |
| `subscription_lapsed` | Subscription found expired while the subscription sheet is open |

If the user already subscribes, show the subscription sheet (3.6) instead.

### 3.3 Loading

- Prices always come from the store through RevenueCat. Never hard-code them.
- Show a skeleton while loading. On error, retry after 0.5, 1 and 2 s. After that, or after 10 s in total, show an error with Retry, Restore and Close.
- The close button fades in after 2.5 s, or at once on error.
- Wait up to 2 s for the A/B variant, then use the default. Don't change variant while the screen is open.

### 3.4 Content

Top to bottom: title "Speak English with …", illustration, two stats, offer pill, plans, three benefits, reviews, "Restore purchases". Fixed footer: reassurance line and "Continue".

- Two plans: annual (selected by default) and one shorter plan, monthly or quarterly depending on the variant.
- Saving = `1 - annual / (short plan × periods per year)`, rounded. Shown as a badge on annual, with the yearly cost of the short plan crossed out.
- Benefits: unlimited lessons, a personalised path, flashcards and voices.
- "Continue" becomes "Connecting to store…" while buying. Everything is disabled, including close.

Variants differ only in layout (cards side by side or stacked), short plan (monthly or quarterly), and which price is large (per month or as billed). The server assigns one by app version and country, with weights. If the quarterly offer is missing from the store, fall back to monthly.

**[ours]** Launch with one layout: annual and monthly, side by side, billed price large. Keep the `variant` field in the logs so tests can be added later.

### 3.5 Closing and buying

- First tap on close: a sheet asks if they want to leave the saving behind, with "Claim my discount" (returns to the plans) and "No thanks".
- "No thanks" also returns to the plans. The **next** tap on close really closes. The sheet appears once per opening.

| Purchase result | Behaviour |
|---|---|
| Success | Update access and close |
| Cancelled by user | No message, stay on the page |
| Failed | "Purchase failed. Please try again." |
| Restore finds something | Update access and close |
| Restore finds nothing | "No previous purchases found to restore." |

### 3.6 Subscription sheet

- Shows the current plan. Refreshes when the app returns to the foreground.
- Monthly and quarterly subscribers see the saving and "Switch to yearly". Yearly subscribers only see a thank-you.

### 3.7 Events

`premium_modal_opened` (source), `paywall_viewed` (once, when prices are visible), `paywall_load_failed`, `premium_modal_purchase_started`, `_completed`, `_cancelled`, `_failed`, `premium_modal_closed`. All paywall events except open and close carry variant, test and source.

### 3.8 Done when

- [ ] A user past the trial can't start a lesson, even by calling the API directly.
- [ ] Buy, cancel, fail and restore all tested in the App Store and Play sandboxes.
- [ ] Prices show in the store's own currency and format.
- [ ] With no network, the error screen appears within 10 s and can be closed.
- [ ] After an expired subscription, access stops and the paywall opens.

---

## 4. Decisions we still have to make

These are not visible in the app.

1. Free trial size (number of lessons, or minutes).
2. Which voice model, and the cost per 10-minute lesson. This sets the price and the trial size.
3. Tutor prompt, and rules for when each board type is used.
4. What the tutor remembers between lessons, and how the user can delete it.
5. Prices.

## 5. Where we differ from the reference

1. **Language.** Interface, translations and explanations in French, lessons in English. No language picker, no romanisation.
2. **Offer countdown and coupon: not copied.** The reference shows "Special offer ends in…" for 24 h after sign-up, and tapping it announces an activated coupon. In the client code, the tap only selects the annual plan and the countdown changes no price. Presenting that as an expiring discount risks being a misleading commercial practice under French and EU consumer law. Only show a countdown if a real store offer ends at that time. The exit sheet follows the same rule: talk about the annual saving, not a discount that may disappear.
3. **Stats and reviews.** Rating, user count and reviews must be our own real ones. Leave the block out until we have them.
4. **One paywall layout at launch**, as in 3.4.
