# QSI interaction audit and remaining parity gaps

Chrome audit: December 2, 2026. Reference: https://qsi.custom3dbuilder.com/?id=uydcNnmeHTYMwe4&dt=2026-07-16. These are observed controls and workflows, not a claim of complete feature parity. The DOM exposes collapsed controls; only visible/interactive checks below are treated as behavior evidence.

## Confirmed behavior

- Opening Walls reveals independent enclosure and wainscot checkboxes for all four walls, a shared wainscot-height field and left/right sidelights. Our global shell and wainscot controls cover only part of this experience.
- The supplied design opens as a 40×80×12 ft gabled shell with a right-side enclosed lean-to. The large model stays visible while controls expand on the right.
- Save opens an email-and-optional-notes dialog headed “Nice looking building!”. No email or quote was submitted. A local library does not reproduce this hosted save workflow.
- Earlier interactive passes verified orbiting, selection and inside/cutaway transitions. Direct object movement in the 3D view is an outstanding parity target; our precise movement currently uses the plan and numeric inspector.

## Controls discovered for follow-up verification

| Priority / ID | Gap | Acceptance direction |
|---|---|---|
| Next / UX-23 | Wall assemblies and enclosure | Independently open/enclose walls; per-wall wainscot; sidelights. Persist with history/share and reflect in collisions and openings. |
| Next / UX-24 | Roof edge and accessory controls | Independent front/back gable and left/right eave overhangs; cupolas and weather vanes. Confirm constraints and roof-type compatibility. |
| Next / UX-25 | Opening variants and handing | Slider/single-hung windows; solid/9-lite/Dutch walk doors; panel/window/ribbed overhead, sliding/crossbuck, bi-fold and hydraulic doors. Precise feet/inches, handing, operable states, selection and unobstructed controls. |
| Next / UX-26 | Direct 3D manipulation | Drag selected items and wall openings with plane/wall constraints, precise feedback, touch handling, cancel and one undoable transaction. |
| Later / UX-27 | Extension detail | Asymmetric left/right cuts; partially enclosed lean-tos; gable-side extensions; wrap hip porch options. Current symmetric inset and simple corner roof are a subset. |
| Rendering / R-02,04 | Interior assemblies | Perimeter steel/wood/drywall and ceiling finishes; room topology and upper levels required by the supplied image target. |
| Later / UX-28 | Expanded scale catalog | Airplane/RV/UTV/jet ski/camper/semi; household and bathroom fixtures; farm equipment. Prioritize useful licensed, dimensioned assets. |
| Existing / UX-20 | Hosted save/share | Email saved-design flow and short portable links need a configured backend, retention/privacy and delivery rules. Current named snapshots are device-local. |

Roof Options, extension variants, opening catalog and interior finish options were discovered in the reference control tree. Their full constraint behavior and every geometry variant still need interactive testing before claiming a match. Save/share/quote must remain distinct actions; public URL snapshots and local saves should clearly communicate their scope.

## Source research

See [public source and rendering references](reference-source-research.md). No public repository for the exact QSI project was found; that does not prove none exists. Smart Carport, Aedifex and Blueprint3D offer domain/editor patterns with different licenses and maturity. No external implementation or assets were incorporated in this batch.
