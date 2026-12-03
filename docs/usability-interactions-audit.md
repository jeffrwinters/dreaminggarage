# Browser usability audit and interaction fixes

December3,2026. Tested locally in Chrome at1138×900, with mobile follow-up planned. Scope follows the user's report that interactions are unintuitive, with existing questions/deploy/lean-test preferences retained.

## Confirmed observations

1. Fourteen top-level section buttons occupy about400px of sidebar before any controls. Important fields and Apply actions begin below the fold.
2. Add car → drag its selected model in3D: X/Y stay13/12 while camera rotates. The visual affordance implies movement but only plan dragging edits.
3. Selected item inspector displaces the catalog; Rotate/Duplicate/Delete and the note explaining plan-only movement sit below a long form.
4. Set Inside camera → Floor plan → Render returns to exterior hero. Mode switching silently resets the camera.
5. Render vs3D editing is not explained in-place; Render's object models look interactive, but dragging there only moves the camera.
6. Loft creation can leave the result hidden by an exterior roof; current item selection can remain unrelated to the loft controls.

## Targeted plan

- [x] Group existing controls into compact Build/Arrange/Style/Views/Save navigation with contextual subsections. Keep every feature accessible.
- [x] Drag items directly in3D on their floor plane; drag empty space or use pan tool for camera. Doors remain on their wall. Retain snap, locks, one undo transaction and cancel behavior.
- [x] Put selected-item quick actions and return-to-catalog controls first. Add a persistent Apply footer for the active editing form, including changed/not-applied feedback and revert.
- [x] Preserve camera/plan zoom and pan across view switches; explicit Fit still resets. Make render preview vs editing modes clear and give a clear Edit layout action.
- [x] Reveal a new loft in roof-off3D and clear unrelated selection.
- [x] Re-run browser tasks desktop/mobile, existing suite and a few focused regressions. Record remaining friction and deploy after verification.

No wholesale editor rewrite, new rendering features, cloud service or account work. Further direct manipulation in the realistic GPU preview, draggable loft footprint handles, live field application and broader keyboard-only navigation remain follow-up candidates.

## Retest results and delivered changes

- Compact Build/Arrange/Style/Views/Save tabs with contextual sections reclaim roughly250px above the form in the tested desktop layout. Groups remember their most recent subsection. Mobile shows dimension inputs and Apply together without the old icon menu occupying most of the drawer.
- Dragged a newly added car from2/24ft to13/25ft directly in3D; the camera stayed fixed and Undo restored the move. A named car intentionally placed inside the lift footprint remained the selected dragged object, moving24→36ft instead of moving the lift. Lift picking now uses actual frame polygons; a selected object's hit area wins over overlapping objects.
- New objects search for a non-overlapping footprint, including loft stair/post avoidance. They switch out of camera-only modes for placement, and reveal themselves immediately on mobile. If the model is full, placement still needs manual adjustment.
- Selected item actions appear first: Place on canvas, Rotate, Duplicate, Delete and Add another item. Exact fields remain available below.
- The active form's Apply action stays at the bottom of the sidebar. Browser verified Changes not applied feedback and Revert restoring44ft after a46ft draft. Inline duplicate submit buttons are hidden; locked item forms retain disabled controls.
- Preview clearly states camera-only behavior and offers Edit layout. Inside→Floor plan→Preview retains the interior composition. Plan/3D zoom and pan are maintained separately; Fit is the explicit reset.
- Disable loft→Exterior→Add loft switches to roof-off3D and clears unrelated selection, so the result is visible immediately. Browser checked the resulting view and status.
- Independent review found interrupted drags could later be saved by unrelated edits. Cancellation now restores the original document for mode changes, Escape and blur, while ordinary pointerup still commits one history entry.

Automated checks: **153 pass**, including only **4 new focused usability regressions** (direct drag/Undo/cancel/locks, mode zoom retention, initial placement and interruption safety). Syntax/whitespace checks pass. Chrome desktop1138×900 and mobile390×844 scenario checks above passed with no application errors in the final pass. This was a task-oriented agent usability inspection, not a study with recruited users.

## Remaining UX work

- The realistic GPU preview remains camera-only; Edit layout is now explicit. Editing objects directly there would remove another mode boundary.
- Loft footprint editing uses fields and level previews; canvas drag/resize handles would be more direct.
- Fields still require Apply. Drafts are not retained across different control panels; a visible note/revert control and clearing notice make that behavior explicit. Live field application or persistent drafts deserves a separate pass.
- Broader keyboard/screen-reader focus behavior, real on-screen keyboards, device hardware performance and first-time onboarding remain to audit.
