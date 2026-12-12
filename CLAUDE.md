# PickPackShip — Claude Code project handoff

## Context
Website: https://pickpackship.us. Owner: Mustafa Gerdan. Continue the existing website rather than rebuilding it. Original brief: premium Apple-inspired minimalist white design, mobile-first, fast, trustworthy, conversion-focused 3PL website. Original navigation: Home, Pricing, History, Insights, FAQ, About, Contact. Preserve current content, design, SEO, existing CTAs and Google Appointment/Typeform integrations. Inspect actual source first; current implementation and deployment configuration have not been verified.

## Next requested feature
Add a very slim, minimalist AI question input immediately ABOVE the existing hero CTA buttons. Match existing typography, colors and spacing. Suggested English placeholder: "Ask our AI about pricing, storage or fulfillment..." with send arrow and subtle AI icon. On first submission expand into an accessible conversational chat panel; support multi-turn questions, loading, errors, keyboard navigation, mobile layout and close/reopen. Do not replace existing hero or CTAs.

## Agent goals
Act as a transparent AI logistics sales assistant, answer approved service questions, ask relevant follow-ups, generate personalized estimated quotes, qualify leads, and offer existing booking/contact options. Default English; respond in customer's language when feasible. Do not invent rates, capacity, services, guarantees or discounts. Escalate unknown or nonstandard requests to human staff.

## Knowledge and pricing intake — NOT completed
Owner wants to teach the assistant through conversational written or voice explanations. Start by interviewing owner, one topic at a time: confirmed services and exclusions; storage units and billing periods; receiving; B2C/B2B pick/pack; FBA prep; shipping; returns; kitting; minimums and onboarding; volume discounts and thresholds; operational hours, SLAs, capacity, integrations and restrictions; sales tone and escalation. Ask clarifying questions, summarize rules and obtain approval. No actual rates have been approved. All earlier illustrative quotes are examples only. Never use them as production prices.

## Proposed architecture (not implemented)
- Provider-independent server-side AI API (OpenAI or Anthropic after owner choice), potentially Cloudflare Workers if compatible with existing hosting.
- Private, versioned knowledge base and deterministic pricing engine. AI extracts requirements and calls validated calculator; calculator handles currency, units, tiers, minimums, exclusions, rounding and effective dates. Ask for missing inputs; return itemized estimates and assumptions. No arbitrary discounts. Human review for exceptions.
- Private lead/conversation storage with appropriate disclosure, retention and access controls. Collect only necessary business contact details with consent.
- Later: authenticated admin training center where owner explains updates in natural language, AI proposes structured rule changes, owner reviews and publishes; maintain audit history and rollback. Review unanswered questions and propose corrections. Dashboard for leads, quotes and conversion metrics. Optional PDF/email proposals and future WMS integration are proposals, not implemented features.
- Keep all API keys, confidential rates, customer data and internal knowledge outside public repository and browser bundles. Use server-side secrets, rate limits, abuse protection, input validation, prompt-injection defenses, restricted tools and spending limits. Never expose private rules or admin functions to public chat.

## Implementation order
1. Inspect repository, existing hero, integrations, build/deployment and git status. Report findings and propose minimal diff.
2. Confirm owner knowledge and pricing requirements; design schema and tests. UI prototype can use clearly labeled mock data only.
3. Implement hero chat and secure backend in a development branch. Test responsive behavior and accessibility.
4. Implement approved knowledge retrieval and pricing calculator with boundary tests, missing inputs, unknown services and adversarial prompts.
5. Add lead capture and existing booking/contact handoff; then admin features if approved.
6. Preview and obtain owner approval before production deployment. Do not push unfinished customer-facing functionality to live site.

## Status
This is a handoff from the ChatGPT planning conversation, not evidence of completed implementation. No agent, pricing engine, admin panel or deployment has been verified. No API provider, actual pricing, budget or infrastructure has been finalized. Prior cost/timeline figures were illustrative, not commitments. Verify current provider prices before estimating. Preserve the existing live website.
