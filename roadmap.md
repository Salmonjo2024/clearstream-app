# Shipment and CS workflow
- [ ] Apply security migration: admin-only customer association/invitations, staff shipment updates/server status, append-only files/documents, trigger audit, atomic versioned PIB, HTTPS links and cross-customer access tests.
- [x] Rename the application to CustomLink Enterprise and replace PIB & Customs demo rows with persisted PIB/workflow Aju records; four focused tests pass and signed-in empty list/portal link verified without runtime errors.
- [ ] Match the Incustoms listaju display and automatically receive created PIB/Aju — blocked: reference requires login; user must supply a screenshot and official integration documentation/access. Local rows are explicitly marked unsynchronized.
- [x] Persist Create Shipment and its two upload groups; open external portals without claiming automatic delivery.
- [x] Replace CS demo columns with shipment/PIB/AI-driven queues and final document uploads.
- [x] Add authenticated PDF comparison with persisted results and seven passing workflow tests; live PDF tests confirm matching and mismatching BL data.
- [ ] Verify signed-in create/upload/PIB end-to-end — blocked: existing accounts have customer role but no customer association or CS/PIB role. Signed-in empty queues and upload controls verified.
- [x] Apply required package update and verify preview.
- [ ] Automatic portal delivery — blocked by unavailable official API documentation.