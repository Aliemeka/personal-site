---
layout: ../../layouts/Project.astro
title: "Onboard Direct"
description: "Receive cash through a crypto address. Crypto sent to a Direct address is converted automatically and paid straight into the linked bank account or mobile money wallet."
summary: "Receive cash via crypto addresses"
category: "Apps"
image:
  url: "/projects/onboard-direct.webp"
  alt: "The Onboard Direct app showing payout accounts and completed transactions"
pubDate: "2024"
author: "Emeka Allison"
rss: true
tags: ["React", "Crypto", "Payments", "Embeddable Widget"]
---

# Onboard Direct - Receive Cash via Crypto Addresses

Onboard Direct lets people receive cash through a crypto address. Each Direct account is linked to a payout destination, like an M-PESA wallet in Kenya or a bank account in Nigeria, and comes with its own deposit addresses. When crypto lands at one of those addresses, it's converted automatically and the cash is deposited straight into the linked account.

## The Problem

Cashing out crypto on a peer-to-peer exchange means waiting for a counterparty and negotiating a rate before any money moves. For people who just want their crypto to become cash in their account, that's a lot of friction.

## The Solution

Direct skips the P2P middleman entirely:

- Create a Direct account for each place you want to get paid, in your local currency
- Share its address and receive supported assets like USDT
- The crypto is converted and the cash is deposited automatically, with no counterparty to wait for
- Track every transaction as it moves from ongoing to completed (or failed)

## What I Worked On

I worked extensively on the Direct frontend, built with React: the flows for setting up payout accounts and the views for following transactions through to completion.

I also built the website widget, an embeddable iframe that let other websites offer Direct inside their own pages.

## Lessons

Working on money-moving software taught me a lot about idempotency, caching and why you should never do arithmetic on currency with floating point numbers. I wrote about it in [Thank you Onboard!](/blog/thank-you-onboard).

## Visit Onboard Direct

You can learn more at [onboard.xyz/direct](https://onboard.xyz/direct).
