# PublishOps editorial roadmap

PublishOps should write about the operating model it is building: agents can do
the work, but authority remains explicit, inspectable, and human-owned.

## First six field notes

### 1. Own the state. Rent the pipes.

The origin story and product thesis. Own content, audience, approvals,
entitlements, and release history. Treat Resend, Stripe, and hosting as
replaceable adapters.

### 2. Approval is an interface

Human-in-the-loop is not a modal or a Slack message. It is a durable state
transition containing the actor, exact revision, decision, and timestamp.

### 3. Why agents should never have a Send button

An agent may research, draft, revise, and request a release. Sending is a
different authority. Probabilistic creation and deterministic authorization
should not be collapsed into one operation.

### 4. The newsroom has an API

What changes when editorial software is designed for agents first: structured
operations, discoverable capabilities, idempotency, provenance, and a dashboard
reserved for exceptions and judgment.

### 5. Your newsletter platform should be replaceable

If changing an email vendor means migrating the publication, the platform owns
too much. Define the portable core and the boundaries around delivery,
payments, and presentation.

### 6. We split the frontend and control plane on purpose

A build note on putting the public site on Vercel while keeping the API,
database, and operational authority on AWS. The architecture is a security and
ownership boundary, not infrastructure theatre.

## Social distribution system

Each field note should produce:

- one founder-thesis post;
- one sharp, contrarian sentence;
- one architecture diagram or four-panel carousel;
- three implementation lessons;
- one honest build-log post about what broke;
- one link post using the article's generated social card.

## Initial social cuts

> The dangerous part of an AI newsletter is not generation. It is authority.
> Drafting can be probabilistic. Sending cannot.

> Own the publication state. Rent delivery, billing, and compute.

> Human-in-the-loop is not a modal. It is a state machine with an actor,
> timestamp, and immutable revision.

> If changing email providers means migrating your publication, you do not own
> your newsletter.

> We put the public frontend on Vercel and the control plane on AWS. The split is
> the feature.

## Social-card policy

Every public issue automatically receives a 1200 × 630 Open Graph and X card
from its title, subtitle, publication identity, and publish date. Authors do not
upload a card for routine issues. A future optional art-direction field may
override the background treatment without making custom artwork a publishing
dependency.
