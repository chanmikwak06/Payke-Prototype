# Dynamic Island: what the HIG allows (read 2026-12-11)

Source: developer.apple.com/design/human-interface-guidelines/live-activities (page dated Oct 13, 2026). Paraphrased.

## Native: Live Activities (the only way an app puts content in the Island)
- **Presentations the app must supply:** Compact (leading + trailing of the camera, when one activity runs), Minimal (when several run; attached or detached circle/oval), Expanded (touch and hold), Lock Screen banner; StandBy reuses minimal → Lock Screen ×2.
- **For tasks with a beginning and an end**, short to medium, **≤ 8 h**. After it ends it leaves the Island at once; Lock Screen keeps it ≤ 4 h (custom dismissal 15–30 min usual).
- **Island background is black and opaque, not customisable.** Brand shows through bold colour in text/objects and the key line tint.
- **Animations ≤ 2 s**; content-replace, scale/opacity/move; animate existing elements to new positions; none on dimmed Always-On.
- **Interactivity:** simple and direct, preferably one control; tapping must deep-link to the right place in the app.
- **Don't:** ads or promotions, sensitive information, alerts for non-essential updates, duplicate pushes.
- **Limited width:** compact/minimal should fit a 28 pt circle (landscape): use a glyph or short abbreviation.
- Logo mark without a container, not the app icon. Medium-weight or heavier text.

## The rule that matters most for Payke
> "Don't add elements to your app that draw attention to the Dynamic Island." (HIG, Live Activities, best practices)

So **in-app transitions that animate *into* the Island are against the guideline** (the Island can show other apps' activities while Payke is open). Directions that use the Island as an in-app stage are marked as such, scored down on feasibility/platform-fit, and each one is paired with the native Live Activity it would ship as.

## What fits Payke
A Payke answer takes seconds, not minutes: too short to justify a Live Activity on its own. Live Activities fit Payke when a task outlives the screen:
- a **shopping run** ("Find these 4 at Matsukiyo": list progress, next item, store distance),
- a **long research answer / compare of many items** while the traveller switches to Maps or the camera,
- **tax-free counter / queue** reminder (time-boxed).
