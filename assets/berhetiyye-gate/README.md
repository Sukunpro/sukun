# Berhetiyye gate · r1080

The gate is a decorative, symbolic entrance to the existing Berhetiyye UI. Its guardian, concealed mechanism and Istanbul-inspired setting are fictional art direction, not a historical or religious authenticity claim.

- `portal-r1080.js/css`: independent dialog and motion state machine; no entitlement is stored by the presentation.
- `access-r1080.js`: since r1315 the default device mode has no password. The guardian shows a declaration of responsibility (Turkish/English); entry opens only after the visitor ticks it. The declaration (version + date) is kept on the device as `sukun.berhetKabul.v1`; locking the door hides the section again without deleting it, and “Withdraw my declaration” deletes it. An explicitly configured authoritative HTTPS provider still takes precedence. The legacy `KLT_AC` PIN API remains only for backward compatibility.
- `entry-r1080.js/css`: one card in Readings, hidden in contemplation.
- `audio-r1080.js`: independently owned procedural wooden, mechanical, airy and ney-like effects, enabled by touch. No copyrighted music or recitation samples are used for these effects.
- Six WebP assets are optimized copies of generated portal/guardian/wheel art and the application's palace artwork.
- `invitation-tr.mp3`: generated with Higgsfield Seed Audio using the user-selected preset voice. Text: “Gel, gel… Hoş geldin. Sarayın kapısı sana açık.” 6.84 seconds (latest selected voice). This local Turkish invitation is played only by the explicit listen control, independently of the app's speech-synthesis queue.

Opening the threshold does not select or play a dhikr. Only **Enter the palace** calls the existing session selection authority. **Lock the door and leave** preserves the device password and parks private queue entries; it does not erase an access right. Optional provider deployment requirements and limitations are in `integration/berhet-access/README.md`. No remote membership server is configured in the default release.
