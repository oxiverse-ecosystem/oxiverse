'use client'

import React from 'react'
import { motion } from 'framer-motion'

export default function PrivacyContent() {
  const fadeIn = {
    initial: { opacity: 0, y: 20 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6 }
  }

  return (
    <div className="pt-32 pb-24 px-4 md:px-8">
      <div className="max-w-4xl mx-auto">
        <motion.div
          initial="initial"
          animate="animate"
          variants={fadeIn}
          className="mb-16"
        >
          <h1 className="text-5xl md:text-7xl font-black font-display text-primary-50 mb-6 uppercase tracking-tighter">
            Privacy <span className="text-accent-300 font-outline-2">Protocol</span>
          </h1>
          <div className="h-2 w-24 bg-accent-300 shadow-retro-sm mb-8" />
          <p className="text-xl text-primary-300 font-mono leading-relaxed max-w-2xl border-l-4 border-primary-700 pl-6">
            Our commitment to radical transparency and zero-knowledge architecture.
            Oxiverse is built on the principle that your data belongs to you, and only you.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3, duration: 0.8 }}
          className="prose prose-invert prose-primary max-w-none font-mono text-primary-100 
            prose-headings:font-display prose-headings:uppercase prose-headings:tracking-widest
            prose-h2:text-2xl prose-h2:text-accent-300 prose-h2:border-b prose-h2:border-primary-700 prose-h2:pb-2
            prose-p:text-primary-200 prose-p:leading-loose
            prose-strong:text-primary-50 prose-strong:font-bold
            prose-ul:list-square prose-li:marker:text-accent-300"
        >
          <section className="mb-12">
            <h2>Data Retention</h2>
            <p>
              We operate under a strict <strong>Zero-Persistence Policy</strong>. We never store, cache, or archive the data
              you send to us. When you interact with our services, your data exists only in volatile memory for the
              duration of the request and is immediately purged upon completion.
            </p>
          </section>

          <section className="mb-12">
            <h2>Search & Discovery</h2>
            <p>
              Oxiverse does not log search queries. We do not maintain a history of your activity, nor do we
              link search patterns to specific users. Your intent remains private, even from us.
            </p>
          </section>

          <section className="mb-12">
            <h2>IP Addresses &amp; Logging</h2>
            <p>
              Like most websites, our servers receive technical information about each request, including the
              IP address used to connect to us. We use it only to operate the service, keep it secure, and
              detect abuse. <strong>We do not store IP addresses in our application data.</strong> We do not use
              IP addresses to identify you, build profiles, or target advertising.
            </p>
            <ul>
              <li>Request and application logs are not retained. They are processed in memory to operate the service and detect abuse, then discarded — no IP address is written to disk, kept in application data, or available for a retention window. We do not retain IP addresses.</li>
              <li>We do not use tracking pixels, fingerprinting, or cross-site identification.</li>
              <li>We do not use cookies for analytics, advertising, or affiliate attribution.</li>
            </ul>
          </section>

          <section className="mb-12">
            <h2>Tor Routing & What It Means For You</h2>
            <p>
              Our backend uses <strong>Tor routing</strong> when querying upstream data sources. This is a
              server-side infrastructure decision — it has no direct effect on your connection to Oxiverse.
            </p>
            <ul>
              <li>Tor is used <strong>between our servers and external sources</strong>, not between you and us.</li>
              <li>We do not expose your traffic to the Tor network, nor do we route your requests through Tor exit nodes.</li>
              <li>We do not operate a .onion hidden service at this time.</li>
              <li>Your privacy is enforced through our zero-logging architecture — Tor is simply a backend tool for source access stability.</li>
            </ul>
            <p>
              If you wish to access Oxiverse over Tor yourself, you are free to do so using the Tor Browser.
              We do not block or discriminate against Tor exit node traffic.
            </p>
          </section>

          <section className="mb-12">
            <h2>Browser Environment & Cookies</h2>
            <p>
              Cookies used by Oxiverse are strictly for <strong>Preferences and Customizations</strong>. This
              includes settings like display themes (Light/Dark mode) and age-filtering preferences.
            </p>
            <ul>
              <li>Cookies reside exclusively on your local device.</li>
              <li>Cookies <strong>never leave your browser</strong>—they are never transmitted to our servers or third-party endpoints.</li>
              <li>We do not use tracking pixels, fingerprinting, or cross-site identification technologies.</li>
            </ul>
          </section>

          <section className="mb-12">
            <h2>Third-Party Links &amp; Affiliate Networks</h2>
            <p>
              Our search results may link to external e-commerce platforms. Clicking these links directs you
              to third-party websites governed by their own privacy policies and cookie practices. Oxiverse
              does not control and is not responsible for the data practices of these third parties.
            </p>
            <p>
              When you use affiliate-linked results, Oxiverse participates in affiliate programmes. The link carries
              an affiliate identifier, a programme identifier, and a per-click token. Our server records the
              click — the affiliate, the programme, the token, the time, the destination, and, where a merchant
              programme requires it, a coarse country — so that commissions can be calculated and disputes
              resolved. <strong>We do not store your IP address, cookies, device fingerprints, or any end-user
              identifier, and we do not create profiles of users.</strong> We do not sell or share click data
              with affiliate partners. Some merchant programmes may require Oxiverse to pass specific parameters
              to the merchant; those parameters are limited to what the merchant's programme requires and do
              not include your identity.
            </p>
            <p>
              If you believe a click record is incorrect, or want to know what is recorded, contact us and we
              will respond as described in our Terms.
            </p>
          </section>

          <section className="mb-12">
            <h2>Analytics &amp; Tracking</h2>
            <p>
              We do not use third-party analytics, advertising pixels, or behavioural tracking — no Google
              Analytics, no Meta Pixel, no ad pixels, and no cross-site tracking. We do <strong>not</strong> build
              profiles of you, target advertising at you, or sell your data. Our success is measured by utility,
              not by harvesting user metrics.
            </p>
            <p>
              Our affiliate click records are separate: they contain no IP address, cookie, device fingerprint,
              or end-user identifier, as described above.
            </p>
          </section>

          <section className="mb-12">
            <h2>Information Security</h2>
            <p>
              We only use our own results and direct federated data sources. By eliminating middle-man
              data aggregators, we reduce the surface area for potential data leaks or unauthorized access.
            </p>
          </section>

          <div className="p-6 border-2 border-accent-300/30 bg-primary-900/50 mt-16 shadow-retro-md">
            <p className="text-sm m-0">
              Last updated: 26 December 2026
              <br />
              Removed third-party analytics tooling; clarified what affiliate click records contain and that
              IP addresses are not stored.
              <br />
              Previously: April 2026.
              <br /><br />
              For infrastructure-specific privacy inquiries, the technical details live in the
                            <a href="https://docs.oxiverse.com" className="text-accent-300 hover:text-primary-50 ml-1">documentation</a>.
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
