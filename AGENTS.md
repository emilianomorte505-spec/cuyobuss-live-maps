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

- Consumer passes are bound to a persistent device key so paid access survives reloads without requiring account login.
- Restore passenger auth through watchSavedSession before rendering sign-in; keep SDK-persisted credentials and refresh behavior intact so reopening cannot race session initialization or treat a network error as logout.
- Passenger-facing feedback uses plain language and visually distinct success or warning states because it must be understood quickly outdoors.
- Destination planning lives in a dedicated StopPage section with authenticated, submit-only Google Routes lookups; accept only journeys whose first bus boards at the current post and belongs to its lines, so another nearby stop is never presented as this stop.
- Passenger heading animations live in AnimatedText, preserve real text dimensions and accessible names, and respect reduced motion; payment effects activate only when the payment dialog is visible to avoid hidden playback.
- Keep trial duration and expiry arithmetic in the shared browser-safe trial module; server access and passenger notices must use the same elapsed-time rule without resetting the stored start.

- Service worker registers only on the published site and never caches /src, /@, /node_modules, /_serverFn or /api; why: a cached module kept stale server-function IDs and blanked the preview.
