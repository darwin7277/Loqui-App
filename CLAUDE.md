# Loqui

App for French speakers learning English by talking to an AI tutor. Expo (React Native) + TypeScript.

- `SRS.md` lists all requirements and their status. `SPEC.md` is the source of truth for detailed behaviour. Update them in the same commit as the code.
- Interface text is in French, with "tu", and a non-breaking space before `? ! : ;`.
- `src/call/machine.ts` holds the call rules as a pure reducer: no timers, audio or UI. Test new rules there.
- `src/call/config.ts` holds every timing.
- `TutorSession` in `src/call/types.ts` is the only link to a tutor. `demoTutor.ts` is a script and does not listen.
- Add Expo libraries at the version listed in `node_modules/expo/bundledNativeModules.json` (`npx expo install` does this).

Checks: `npm run typecheck`, `npm test`.
