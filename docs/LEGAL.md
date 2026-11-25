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

This project has no verified written Riot license or app-specific Riot API key.
It must therefore not be published with Riot card data, text or art. Adding the
required fan-project notice does not itself provide a license or approval.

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
Riot's separate license/key and asset-source requirements. Publication remains
blocked.

Source checked: <https://rifthunt.com/terms/> (effective 2026-10-23).

## Synthetic demonstration alternative

If Riot authorization cannot be verified, a publishable technical demo can
replace all card names, rules text, identifiers and artwork with an original
synthetic catalogue and synthetic images. The existing catalogue decoding,
search, parser, deck CRUD, OCR, IndexedDB cache, Supabase isolation and E2E
flows can be exercised against that fixture. This alternative is documented
only; implementing it or changing the product name requires separate scope.

## OCR

OCR licensing and provenance are recorded in
[`../THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md). Those permissive OCR
licenses do not grant rights to input images or recognized Riot content.
