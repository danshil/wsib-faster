# Manage profiles on the settings page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** List, add, edit, make default and delete providers and locations on the settings page, with one shared list component also used by saved medications.

**Architecture:** Pure list rules in `shared/profiles.ts` (tested). A generic `ManagedList` React component renders rows, tags, actions, in-row editor and "Add". Providers and locations plug in the side panel's own field components inside a react-hook-form `FormProvider`; medications move onto `ManagedList`.

**Tech Stack:** WXT 0.21, React 19, react-hook-form 7, Zod 4, Tailwind 4, sonner, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-16-manage-profiles-design.md`

## Global Constraints

- The side panel's behaviour does not change.
- Settings-page editing uses `ProviderSchema` / `LocationSchema` and the existing field components; no copied rules.
- Labels are unique per kind (case as typed, like the side panel); at most one default per kind.
- Explicit imports; Canadian spelling; sentence case; no personal data in code or tests (fictional values only); privacy sweep before each commit.
- Each task ends with `npm run check` and `npx vitest --run` passing.

## Review Focus

1. Renaming a profile to a label another profile already has: refused with a message; nothing changes.
2. Making a profile default, or saving one with "Default" ticked: every other profile of that kind loses default.
3. Deleting the default, then Undo: it comes back as the default and no other profile is default.
4. Editing a profile on the settings page while the side panel has it open: the side panel shows the new values (storage watch).
5. A restored profile that breaks a rule: listed with "Needs fixing"; opening Edit shows the field messages at once.

---

### Task 1: Profile list rules

**Files:**

- Create: `shared/profiles.ts`
- Test: `test/profiles.test.ts`

**Interfaces:**

- Produces (`P extends { profileName: string; isDefault: boolean }`):
  - `saveProfile<P>(list: P[], previousName: string | undefined, profile: P): { list: P[] } | { error: string }` — error `A profile labelled "<name>" already exists.` when another entry has that label; otherwise replaces `previousName` (or adds), clears other defaults if `profile.isDefault`, sorts by label (numeric, base).
  - `makeDefault<P>(list: P[], name: string): P[]`
  - `removeProfile<P>(list: P[], name: string): P[]`
  - `restoreProfile<P>(list: P[], profile: P): P[]` (via `mergeByName(list, [profile]).merged`)
  - `providerSummary(p: Provider): string` — `providerName · designation label` (designation label from `DesignationOptions`; "Other" shows `otherDesignation` when set); empty parts left out.
  - `locationSummary(l: Location): string` — `street, city PROV` (+ `, COUNTRY` when not CAN); empty parts left out.

- [ ] **Step 1: Failing tests:** each function above, including: rename onto an existing label → error and list unchanged; rename keeps position by sort; save with isDefault clears the other default; makeDefault leaves exactly one; remove + restore of the default gives back exactly one default; summaries for Physician, Other with and without otherDesignation, an Ontario and a US location, and a location with no street.
- [ ] **Step 2: Run** `npx vitest --run test/profiles.test.ts` → FAIL (module missing).
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS. Refactor `components/ProfileManager.tsx`'s submit to use `saveProfile` (same messages as before for the toast), whole suite passes.
- [ ] **Step 5: Commit** "Profile list rules shared by the side panel and settings".

### Task 2: Shared list component; medications move onto it

**Files:**

- Create: `components/ManagedList.tsx`
- Modify: `components/Medications.tsx`

**Interfaces:**

- `ManagedList<T>` props: `items: T[]`, `itemKey(item): string`, `title(item): ReactNode`, `summary?(item): ReactNode`, `tags?(item): string[]`, `actions?(item): ReactNode` (extra buttons before Edit), `renderEditor(item: T | undefined, close: () => void): ReactNode`, `onDelete(item): void`, `deleteLabel(item): string`, `addLabel: string`, `emptyText: string`. Internal state: which key is being edited, or "new". One editor open at a time.
- Tags render as small pills (`Default` in brand purple tint; `Needs fixing` in destructive tint).

- [ ] **Step 1:** Implement; move `Medications` onto it with "Add medication" (empty editor; same `EditRow`, saving a new one through `addMedication`).
- [ ] **Step 2:** `npm run check`, `npx vitest --run`, `npx wxt build` pass; screenshot the medications section (list, edit, add) — same look as before plus the Add button.
- [ ] **Step 3: Commit** "Shared list for managed data; add medications from settings".

### Task 3: Providers and Locations sections

**Files:**

- Create: `components/ProfileIdentityFields.tsx` (Profile label + "Set as default" controllers, moved out of `ProfileSelector.tsx`, which then renders it), `components/ProfileList.tsx`
- Modify: `components/ProfileSelector.tsx`, `components/Options.tsx`

**Interfaces:**

- `ProfileList<T extends Provider | Location>` props: `profileType: T["type"]`, `schema`, `storage: WxtStorageItem<T[]>`, `fields: ReactNode` (ProviderFields / LocationFields), `summary(item: T): string`, `emptyProfile: DefaultValues<T>`.
- Editor: `useForm({ resolver: zodResolver(schema), defaultValues })`, `trigger()` on open for existing profiles, `FormProvider` → `ProfileIdentityFields` + `fields`, Save / Cancel; on submit `saveProfile`; error → message under the buttons.
- Delete → `removeProfile`, toast `Deleted "<label>"` with Undo → `restoreProfile`. Make default → `makeDefault`, toast `"<label>" is now the default <type>`.
- Sections: "Providers" ("Used to fill in the Health Professional page."), "Locations" (same description), add labels "Add provider" / "Add location", empty "No providers yet." / "No locations yet.".

- [ ] **Step 1:** Extract `ProfileIdentityFields`; side panel renders identically (screenshot side panel before/after).
- [ ] **Step 2:** Implement `ProfileList`; place both sections in `Options.tsx`.
- [ ] **Step 3:** `npm run check`, `npx vitest --run`, `npx wxt build` pass.
- [ ] **Step 4:** Screenshots (light and dark): lists with a default and a needs-fixing profile, provider editor open, location editor open, empty state. Check the editor's labels line up and nothing overflows at 760 px.
- [ ] **Step 5:** Privacy sweep; commit "Manage providers and locations on the settings page"; push to `claude/adoring-bell-dc24qw`.
