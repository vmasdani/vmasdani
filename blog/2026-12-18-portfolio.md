---
title: "A Portfolio That Lives in Your Browser"
description: "Some of my work is under NDA, so the portfolio on this site rebuilds the mechanics of it: an ERP, construction project control, smart-house IoT, a practical POS and a payment gateway, all running in your browser with fake data."
date: 2026-12-18
tags: [portfolio, erp, iot, pos, payments, svelte]
infographic:
    - "🔒 Some projects are under NDA"
    - "🧪 Demos rebuild the mechanics, with fake data"
    - "🌐 Everything runs in your browser"
    - "💾 Saved only in your own localStorage"
    - "🏭 ERP, construction, IoT, POS, payments"
    - "🪶 Static site, no backend, no sign-up"
---

# A Portfolio That Lives in Your Browser

**TL;DR:** Some of the projects I've worked on are under NDA, so I can't show their code, screenshots or client names. The [portfolio](/portfolio) on this site shows what they do instead: five small demos rebuilt from scratch with fake data, covering the kinds of systems I build. They run entirely in your browser.

---

## What's in it

The demos represent the areas I've spent the most time on:

- **[EPC ERP](/portfolio/erp):** jobs for a panel maker that flow through department templates (PPC, engineering, procurement, fabrication, assembly and wiring, QC and FAT, installation, closing) with weighted steps and a person in charge for each. A job × department progress matrix with deadlines, a Gantt timeline, a user directory shaped like an auth server's user API, and the supply chain behind it: bills of materials, purchase orders with an approval chain that grows with the amount, goods receipt, work orders and a stock ledger.
- **[Construction PPIC](/portfolio/construction):** a register of 150+ projects (search, filters, sorting, totals, CSV, 10/25/50/100 rows per page) with stage, payment and due status, a contractor's tender pipeline, contract value with PPN and final PPh, budget plan vs realization, and progress billing terms that unlock with physical progress.
- **[Smart house IoT](/portfolio/iot):** simulated sensors publishing to an MQTT-style topic bus, a garden valve with schedule, auto mode and manual override, alert rules and live charts.
- **[Practical POS](/portfolio/pos):** the counter of a small shop: cart, discount, PPN, quick cash tenders and change, shift close with cash count, and a printable 58 mm receipt. It keeps working offline.
- **[Payment gateway](/portfolio/payments):** a merchant aggregator with a transaction list, per-method fees, D+1 settlement batches and a QRIS-style checkout page. The QR code holds plain demo text, so no banking app can pay it.

The [portfolio page](/portfolio) also lists the projects behind them. Some are public on GitHub, and some are marked NDA and described only in general terms.

## Why it all runs in the browser

This site is a static site with no backend, and I wanted the portfolio to follow the same rule as the [utilities](/tools): no sign-up, no server, nothing sent anywhere.

- **Every demo is mechanically real.** The approval chain, BOM explosion, tax math, valve hysteresis, cash reconciliation and settlement batches are real code with unit tests. Only the data is fake.
- **Your data stays with you.** Changes are saved to your browser's localStorage, so you can come back to them later. "Reset demo" puts the sample data back.
- **It costs nothing to run.** The whole thing is prerendered HTML and JavaScript on a Cloudflare Worker with static assets only. There is no database to secure and no server to keep alive.

## What it is not

The demos are not the client systems and contain none of their code. A real ERP or payment gateway has authentication, audit trails, integrations, migrations and years of edge cases that a demo doesn't need. The demos show the shape of the work, not the work itself.

If one of them looks like something you need, my contact links are on the [home page](/).
