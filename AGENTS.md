<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Load shipment, document, PIB and workflow records through the authenticated workspace query; Customer Service queues derive from persisted workflow rather than demo arrays.
- Keep AI document comparison in server-only modules using the shared Responses helper; only server-validated results may update workflow checking state.
- Store uploads in private shipment-scoped storage and register their destination and batch in document metadata, so corrections replace the comparison batch without deleting audit history.
- External portal links are manual handoffs until official API contracts are supplied; never simulate successful transmission.
- Build PIB workspace rows from the authenticated query's latest persisted PIB and workflow Aju, never demo records or invented external sync; this keeps the workspace traceable to accessible records.
- Register documents and versioned PIB drafts through the service-only transactional RPC after caller-scoped file validation; this keeps documents, workflow and trigger audit atomic and preserves immutable upload history.
- Change shipment status and send invitations only through authenticated server functions with database-backed role checks; direct user writes must not bypass these boundaries.
- Run database access tests with `bun test --timeout 120000 src/lib/database-security.test.ts`; these exercise disposable authenticated accounts and real private uploads, not simulated RLS or changes to existing user roles.
- Keep future schema changes additive and compatible with existing readers/writers; adding nullable/defaulted replacements and backfilling avoids interrupting deployed workflows.
- Keep agent (MCP) server logic in `src/lib/mcp`, one `defineTool` per file, and let the Vite plugin own its generated routes; caller identity comes only from the verified OAuth token so row-level security decides what an assistant may read.
- Preserve the consent `next` return path through every sign-in method, so a pending agent authorization completes instead of landing on the home page.
