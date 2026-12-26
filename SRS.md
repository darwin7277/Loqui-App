# Loqui: Software Requirements Specification

| | |
|---|---|
| Version | 0.1 (draft) |
| Date | 26 December 2026 |
| Status | For review by the product owner |
| Companion document | `SPEC.md`: exact behaviour and timings of the call, whiteboard and paywall |

This document says **what** Loqui must do. `SPEC.md` says **how** the three hardest parts behave in detail. If they disagree on timings or screen behaviour, `SPEC.md` wins.

---

## 1. Introduction

### 1.1 Purpose

Define the requirements for Loqui, a mobile app that helps French speakers learn English by talking with an AI tutor. It is meant for whoever builds, tests or reviews the app.

### 1.2 Scope

Loqui gives short spoken lessons with an AI tutor, shows useful phrases on a whiteboard, remembers the learner between lessons, and helps them review vocabulary. It is sold by subscription, with a limited free trial.

Not in scope: other language pairs, lessons with human teachers, group calls, a full web app, certification.

### 1.3 Definitions

| Term | Meaning |
|---|---|
| Call | A live spoken lesson with the tutor |
| Memory lesson | The main daily lesson, adapted to what the tutor remembers |
| Course lesson | A lesson with a fixed goal and steps |
| Roleplay | A scenario where the learner and the tutor each play a part |
| Whiteboard | The card that shows a phrase, a choice or a quiz during a call |
| Hold to speak | The learner holds a button while talking |
| Hands-free | The app detects when the learner starts and stops talking |
| Recap | The summary shown after a call |
| Paid user | A user with an active subscription or premium trial |

### 1.4 How to read the requirements

- **Must**: needed for the first public release. **Should**: important, can follow shortly after. **Could**: optional.
- **Built**: works in the current code. **Partial**: exists but incomplete. **To do**: not started.
- **TBD** marks a decision that is still open. All are listed in section 8.
- "Built" means checked by automated tests or in a browser. Nothing has been verified on a real phone yet.

---

## 2. Overall description

### 2.1 Users

| User | Description |
|---|---|
| Learner, free | French speaker, any level, limited by the trial |
| Learner, paid | Full access |
| Administrator | Internal account with full access, for testing and support |

Learners are the general public. The app must not assume technical skill, a quiet room, or good English reading.

### 2.2 System parts

```
Mobile app (Expo, React Native)
   |-- lesson and account data --> Loqui backend --> database
   |-- live audio and events ----> Loqui backend --> voice AI provider
   |-- purchases ----------------> App Store / Google Play, through RevenueCat
   '-- usage events, crashes ----> analytics and error reporting
```

Only the mobile app exists today. A scripted demo tutor replaces the backend and does not listen to the learner.

### 2.3 Environment and constraints

- C-1: Android 7.0 (API 24) or later. Minimum iOS version is the one supported by the Expo SDK in use.
- C-2: Built with Expo and TypeScript, one codebase for both platforms.
- C-3: Digital subscriptions are sold through the stores' own billing.
- C-4: AI provider keys stay on the backend and never ship in the app.
- C-5: Names, characters, images, sounds, reviews and lesson text must be original or licensed.

### 2.4 Assumptions

- A-1: Learners have a stable internet connection during a call. There is no offline lesson.
- A-2: The voice AI provider supports English and French speech, interruptions, and tool calls. To confirm when choosing it.
- A-3: The cost of a 10-minute call allows a profitable subscription. Not yet measured.

---

## 3. Functional requirements

### 3.1 Onboarding and account

| ID | Requirement | Priority | Status |
|---|---|---|---|
| ONB-1 | Ask for level, reason for learning, daily goal and first name before the first lesson | Must | To do |
| ONB-2 | Do not ask which language to learn: it is always English, from French | Must | To do |
| ONB-3 | Ask for notification permission only after explaining its use. Refusing must not block anything | Should | To do |
| ONB-4 | Sign in with Google or Apple | Must | To do |
| ONB-5 | Keep the learner signed in between uses, and allow signing out | Must | To do |
| ONB-6 | Let the learner delete their account and data from inside the app | Must | To do |

### 3.2 Home and navigation

| ID | Requirement | Priority | Status |
|---|---|---|---|
| NAV-1 | Four tabs: Home, Plan, Review, Progress | Must | To do |
| NAV-2 | Home shows the next memory lesson and starts it in one tap | Must | Partial: temporary list of three demo lessons |
| NAV-3 | An interrupted lesson can be offered again as "resume" | Should | To do |
| NAV-4 | The Review tab shows how many items are waiting | Should | To do |

### 3.3 Lessons

| ID | Requirement | Priority | Status |
|---|---|---|---|
| LES-1 | Offer three lesson types: memory lesson, course lesson, roleplay | Must | Partial: demo scripts only |
| LES-2 | Plan shows course units and lessons in order | Must | To do |
| LES-3 | Browse roleplays by category | Must | To do |
| LES-4 | Create a custom lesson or roleplay from a short description | Should | To do |
| LES-5 | Prepare the next memory lesson from the tutor's notes on the learner | Must | To do |
| LES-6 | Past calls can be reopened, with their transcript and recap | Should | To do |

### 3.4 Call

Details: `SPEC.md`, section 1.

| ID | Requirement | Priority | Status |
|---|---|---|---|
| CALL-1 | The lesson starts by itself after the tap. The clock starts when the tutor is first heard | Must | Built |
| CALL-2 | Hold to speak, release to send, slide away to cancel | Must | Built |
| CALL-3 | Releasing the button must not cut the learner's last word | Must | Built, needs a phone test |
| CALL-4 | The tutor understands the learner's speech and answers it by voice | Must | To do: needs the backend |
| CALL-5 | Hands-free mode, off by default | Should | To do |
| CALL-6 | Optional voice interruptions in hands-free mode, off by default | Should | To do |
| CALL-7 | Help button with three ready phrases: slower, explain, repeat | Must | Built |
| CALL-8 | Subtitles that follow the tutor's voice, on or off | Must | Built |
| CALL-9 | Transcript of the call, with French translation | Must | Partial: the learner's words are not transcribed |
| CALL-10 | Tap a word to see its meaning and hear it slowly | Should | To do |
| CALL-11 | Calls last 10 minutes. Remaining time is always visible | Must | Built |
| CALL-12 | Paid users may extend once by 3 minutes. Free users may not | Must | Built |
| CALL-13 | Ask for confirmation before leaving when the lesson would be lost or unfinished | Must | Built |
| CALL-14 | Reconnect automatically after a network drop, without restarting the lesson | Must | To do |
| CALL-15 | If microphone access is refused, explain how to allow it and offer a retry | Must | Built |
| CALL-16 | Keep the screen on during a call | Must | Built |
| CALL-17 | Remember the subtitle and whiteboard choices between calls | Should | Built |
| CALL-18 | A phone call or an audio device change must not leave the lesson stuck | Must | To do |

### 3.5 Whiteboard

Details: `SPEC.md`, section 2.

| ID | Requirement | Priority | Status |
|---|---|---|---|
| WB-1 | Four board types: repeat, answer, choose, quiz | Must | Built |
| WB-2 | Show the French translation, and let the learner hide it (always shown in quizzes) | Must | Built |
| WB-3 | Play any phrase aloud | Must | Built, with the phone's voice |
| WB-4 | A quiz answer cannot be read or heard before it is revealed | Must | Built |
| WB-5 | Hide the board while the tutor speaks. If the learner hid it, show a dot when content is waiting | Must | Built |
| WB-6 | Swipeable suggestions in roleplays | Must | Built |
| WB-7 | The tutor decides what to show, and when | Must | To do: needs the backend |

### 3.6 After the call

| ID | Requirement | Priority | Status |
|---|---|---|---|
| REC-1 | Show a recap: outcome, number of answers, duration, phrases seen | Must | Built |
| REC-2 | No recap when the learner barely spoke (limits in `SPEC.md` 1.1) | Must | Built |
| REC-3 | A personal note and tips from the tutor | Should | To do |
| REC-4 | Save the call's new phrases for review | Must | To do |
| REC-5 | Update the daily streak once per day | Should | To do |
| REC-6 | Ask for a store rating at most once, after a completed lesson | Could | To do |

### 3.7 Tutor memory

| ID | Requirement | Priority | Status |
|---|---|---|---|
| MEM-1 | Remember useful facts about the learner, their level and their mistakes between lessons | Must | To do |
| MEM-2 | Let the learner read and delete what the tutor remembers | Must | To do |
| MEM-3 | Let the learner choose the tutor's voice | Should | To do |
| MEM-4 | Let the learner describe the tutor's personality, up to 1,000 characters | Could | To do |

### 3.8 Review and progress

| ID | Requirement | Priority | Status |
|---|---|---|---|
| REV-1 | Schedule each phrase with spaced repetition (FSRS or equivalent) | Must | To do |
| REV-2 | Flashcard practice, marking phrases as learning or mastered | Must | To do |
| REV-3 | Speaking practice of up to 9 phrases, in rounds of 3: listen and repeat, translate, complete the sentence | Should | To do |
| REV-4 | Let the learner add words by topic | Could | To do |
| PRO-1 | Show streak, activity, and phrases learned | Must | To do |
| NOT-1 | Daily reminder, which the learner can turn off | Should | To do |

### 3.9 Subscription

Details: `SPEC.md`, section 3.

| ID | Requirement | Priority | Status |
|---|---|---|---|
| PAY-1 | Free trial of a limited size (TBD), enforced by the backend, not only by the app | Must | To do |
| PAY-2 | Open the paywall when a free user starts a lesson after the trial is used up, and once after each recap | Must | To do |
| PAY-3 | Offer an annual and a monthly plan, with prices read from the store | Must | To do |
| PAY-4 | Buy, cancel, and restore purchases, with a clear message on failure | Must | To do |
| PAY-5 | Give access right after a purchase, and remove it when the subscription ends | Must | To do |
| PAY-6 | Let subscribers see their plan and switch from monthly to annual | Should | To do |
| PAY-7 | Show a countdown or a discount only if the store price really changes | Must | To do |
| PAY-8 | Show ratings, user numbers and reviews only if they are real | Must | To do |

---

## 4. External interfaces

### 4.1 User interface

- UI-1: Interface in French, using "tu". Lesson content in English with French help.
- UI-2: Usable from 360 px wide, in portrait.
- UI-3: Every icon button in the call has a visible or spoken label.

### 4.2 Hardware

- HW-1: Microphone, needed for lessons. Loudspeaker, wired and Bluetooth headsets.
- HW-2: Vibration, used if present.

### 4.3 Tutor interface

The app talks to a tutor only through `TutorSession` (`src/call/types.ts`). The backend must provide:

| Direction | Messages |
|---|---|
| App to tutor | Start, audio chunk, end of turn, cancel turn, text message, board revealed, interrupt, stop |
| Tutor to app | Connected, speech started (text and translation), speech progress, speech finished, board, end of call |

Microphone audio is PCM 16-bit, mono, 24 kHz. The backend must also send the tutor's audio and the learner's transcript. Neither is in the interface yet.

### 4.4 Other services

| Service | Use | Status |
|---|---|---|
| Voice AI provider | Speech in, speech out, tool calls | TBD |
| Backend and database | Accounts, lessons, memory, access rights | TBD (Supabase suggested) |
| RevenueCat | Subscriptions | Suggested |
| Analytics and error reporting | Usage events, crashes | TBD |
| Google and Apple sign-in | Accounts | To do |

---

## 5. Data

| Data | Content | Notes |
|---|---|---|
| Learner | First name, email, level, reason, goal, settings | |
| Lesson | Type, title, goal, steps or scenario | |
| Call | Lesson, start, duration, outcome, transcript | |
| Memory | Tutor's notes on the learner | Readable and deletable by the learner |
| Vocabulary item | English, French, source call, review state, next review date | |
| Entitlement | Role, plan, trial usage | Decided by the backend |

- DAT-1: Do not store raw voice recordings unless the learner has agreed to it. **Must**
- DAT-2: Set a retention period for transcripts (TBD). **Must**

---

## 6. Non-functional requirements

The figures below are **proposed targets**, to confirm with real measurements.

| ID | Requirement | Target |
|---|---|---|
| PERF-1 | Time from the end of the learner's turn to the tutor's first sound, on 4G | 1.5 s for half of turns, 3 s for 95% |
| PERF-2 | Time from tapping a lesson to the tutor's first sound | Under 5 s for 95% of calls |
| PERF-3 | A call must stay smooth for 13 minutes on a mid-range Android phone | No visible freeze or overheating warning |
| REL-1 | Sessions without a crash | 99.5% |
| REL-2 | A network drop of 10 s or less must not end the lesson | Always |
| SEC-1 | All traffic is encrypted | Always |
| SEC-2 | The app gets short-lived session credentials only | Always |
| SEC-3 | Learners can reach only their own data, enforced on the server | Always |
| ACC-1 | Works with VoiceOver and TalkBack, including speaking without a long press | All call functions |
| ACC-2 | Text contrast | WCAG AA |
| MNT-1 | Call rules stay separate from audio and screens, and are unit tested | Always |
| COST-1 | Cost of a 10-minute call | Below a limit TBD, measured before setting prices |

### 6.1 Legal and safety

To be reviewed by a lawyer before release.

- LEG-1: Follow the GDPR: legal basis, privacy policy in French, access, export and deletion.
- LEG-2: Tell learners clearly that they are talking to an AI.
- LEG-3: Decide the minimum age and how to handle minors.
- LEG-4: Agreements with each provider must cover voice data and forbid uses the learner was not told about.
- LEG-5: Show price, period, renewal and how to cancel before purchase.
- SAF-1: The tutor must refuse harmful content, and learners can report a bad answer.

---

## 7. Acceptance and release order

A requirement is done when its behaviour is tested, and any part using audio has been checked on a real iPhone and a real mid-range Android phone. Detailed checklists for the call, whiteboard and paywall are in `SPEC.md` (1.11, 2.6, 3.8).

| Step | Content | Leaves us with |
|---|---|---|
| 1 | Current demo tested on a phone | Microphone, sound and gestures confirmed |
| 2 | Backend and real tutor: CALL-4, CALL-14, WB-7 | A real conversation, and a known cost per call |
| 3 | Accounts, memory, recap: ONB, LES-1, LES-5, MEM-1, MEM-2, REC-4 | A learner can come back every day |
| 4 | Courses, roleplays, review, progress | The complete learning loop |
| 5 | Trial and subscription | Something that can be sold |
| 6 | Legal review, private beta, store release | First public version |

---

## 8. Open decisions

| # | Decision | Blocks |
|---|---|---|
| 1 | Voice AI provider and model | CALL-4, COST-1 |
| 2 | Backend and database | Everything after step 1 |
| 3 | Size of the free trial | PAY-1 |
| 4 | Prices | PAY-3. Depends on COST-1 |
| 5 | Who writes and checks the lessons | LES-2, LES-3 |
| 6 | Transcript retention, and whether voice is ever stored | DAT-1, DAT-2 |
| 7 | Minimum age | LEG-3 |
| 8 | Final app name and package name | Store release. "Loqui" has not been checked for trademarks |
