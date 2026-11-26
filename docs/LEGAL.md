# Legal and publication status

Review date: 2026-11-25. This is a technical review, not legal advice.

## Riot Games and Riftbound

Riftbound Deck Manager is an unofficial fan project. It is not endorsed,
sponsored or approved by Riot Games. The required notice is displayed in the
application footer:

> Riftbound Deck Manager was created under Riot Games' "Legal Jibber Jabber"
> policy using assets owned by Riot Games. Riot Games does not endorse or
> sponsor this project.

Riot's Riftbound documentation says that a Riftbound app needs either a
written license or a valid app-specific Riot API key. Deck builders and card
libraries are examples of use cases that may be approved, not an automatic
authorization. The Riftbound policy also requires products serving players to
be registered even if they do not use an official documented API, and says
Riftbound cards/assets may only come from the Riot API.

Authorization remains pending: this project has no verified written Riot
license or app-specific Riot API key. Riot has not approved this application.
The technical readiness of a build, CI run or deployment is separate from its
legal authorization; passing the Speed Paradigm assessment does not supply a
license. Adding the required fan-project notice does not itself provide a
license or approval.

Sources checked:

- <https://developer.riotgames.com/docs/riftbound>
- <https://developer.riotgames.com/policies/riftbound>
- <https://www.riotgames.com/en/legal>

## RiftHunt

RiftHunt's terms allow its API without a key, including project use, while
requiring considerate traffic: use bulk data, download it no more than daily,
respect cache headers, remain below roughly 10 requests per second and send an
identifying User-Agent. They also say Riot's rights travel with card data and
that RiftHunt does not grant rights in Riot's names, text or art.

The application now accesses the fixed RiftHunt bulk and card-detail endpoints
through constrained same-origin Next.js handlers. The server sends an
identifying User-Agent, applies shared 24-hour Next fetch caching matching the
upstream `s-maxage=86400`, exposes cacheable responses, validates card IDs, and
limits request rate, duration and response size. It is not an open proxy.
Images are fetched on demand only for viewed cards and remain cached in local
IndexedDB.

The current User-Agent identifies the project as a pre-publication build. A
reachable project URL or contact must be added before any future authorized
public use; this local task does not invent or publish contact details.

RiftHunt permits the API access pattern, but that permission does not satisfy
Riot's separate license/key and asset-source requirements. Any deployment
before Riot responds retains that acknowledged legal and terms risk and must
not be described as authorized by Riot.

Source checked: <https://rifthunt.com/terms/> (effective 2026-10-23).

## Provider withdrawal switch

The application remains the original Riftbound tool; it does not include a
generic mode or fictional catalogue. If Riot requests removal of its resources,
set `NEXT_PUBLIC_CARD_PROVIDER_ENABLED=false` in every Vercel environment and
redeploy. Both fixed server routes then return a non-cacheable 503 without
contacting RiftHunt, and the browser prevents new catalogue or image downloads.
Unknown non-empty values fail closed. Existing IndexedDB decks, catalogue and
image cache remain on each user's device and are not erased remotely; users
must clear site data themselves if removal of those local copies is required.
Re-enabling requires the explicit value `true` (or removing the variable) and a
new deployment. Operational steps are in [D03 delivery](D03_DELIVERY.md).

## OCR

OCR licensing and provenance are recorded in
[`../THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md). Those permissive OCR
licenses do not grant rights to input images or recognized Riot content.
