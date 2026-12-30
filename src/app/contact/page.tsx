import React from 'react'
import { Metadata } from 'next'
import Navigation from '@/components/Navigation'
import Footer from '@/components/Footer'

export const metadata: Metadata = {
  title: 'Contact',
  description:
    'Contact Oxiverse Systems LLP — support, licensing, security, and privacy inquiries for IntentForge Search and the Oxiverse ecosystem.',
  alternates: {
    canonical: '/contact',
  },
}

const topics = [
  {
    title: 'Support & help',
    body: 'Questions about search results, account access, or anything not covered in the FAQ. We reply to the address below.',
  },
  {
    title: 'Licensing & commercial',
    body: 'Commercial use of the source code, paid Commercial Licences, API access, or integrations outside the terms of OCL.',
  },
  {
    title: 'Privacy & data',
    body: 'Questions about what is recorded, click records, or how your data is handled. See the Privacy Protocol for the details first.',
  },
  {
    title: 'Security',
    body: 'A vulnerability or a security concern you have found in our infrastructure or software. Please tell us before publishing it.',
  },
]

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-primary-800 retro-bg selection:bg-accent-300 selection:text-primary-950">
      <Navigation />
      <div className="pt-32 pb-24 px-4 md:px-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-5xl md:text-7xl font-black font-display text-primary-50 mb-6 uppercase tracking-tighter">
            Contact <span className="text-accent-300 font-outline-2">Us</span>
          </h1>
          <div className="h-2 w-24 bg-accent-300 shadow-retro-sm mb-8" />
          <p className="text-xl text-primary-300 font-mono leading-relaxed max-w-2xl border-l-4 border-primary-700 pl-6">
            Oxiverse is a small team working on the Oxiverse ecosystem and IntentForge Search. There is no
            support desk and no ticket system — email is the fastest reliable route.
          </p>

          <div className="mt-12 grid gap-6 md:grid-cols-2">
            <div className="p-6 border-2 border-accent-300/30 bg-primary-900/50 shadow-retro-md">
              <p className="text-xs font-mono uppercase tracking-widest text-accent-300 mb-3">Email</p>
              <a
                href="mailto:likhith@oxiverse.com"
                className="text-xl text-primary-50 hover:text-accent-300 transition-colors break-all"
              >
                likhith@oxiverse.com
              </a>
              <p className="text-sm text-primary-400 mt-3 leading-relaxed">
                Put the topic in the subject line and anything that helps us reproduce the issue (page, query,
                time, and what you expected). Replies can take a few days depending on volume.
              </p>
            </div>

            <div className="p-6 border-2 border-primary-700 bg-primary-900/30 shadow-retro-md">
              <p className="text-xs font-mono uppercase tracking-widest text-accent-300 mb-3">Other</p>
              <p className="text-sm text-primary-300 leading-relaxed mb-3">
                Oxiverse is headquartered in India. We are a digital-first operation and do not keep
                physical office hours.
              </p>
              <a
                href="https://wa.me/919491484790"
                target="_blank"
                rel="noopener noreferrer"
                className="retro-btn retro-btn-seafoam !py-1.5 !px-4 !text-xs !shadow-retro-sm"
              >
                WhatsApp
              </a>
              <a
                href="sms:+919491484790"
                className="retro-btn !py-1.5 !px-4 !text-xs !shadow-retro-sm"
              >
                SMS
              </a>
              <p className="text-[10px] text-primary-600 font-mono uppercase tracking-tight mt-3">
                WhatsApp or SMS to +91 94914 84790
              </p>
            </div>
          </div>

          <div className="mt-12">
            <h2 className="text-2xl font-display uppercase tracking-widest text-accent-300 border-b border-primary-700 pb-2 mb-6">
              What to send
            </h2>
            <div className="space-y-4">
              {topics.map((topic) => (
                <div key={topic.title} className="border-l-4 border-primary-700 pl-4">
                  <p className="font-bold text-primary-50 mb-1">{topic.title}</p>
                  <p className="text-sm text-primary-300 leading-relaxed">{topic.body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="p-6 border-2 border-accent-300/30 bg-primary-900/50 mt-16 shadow-retro-md">
            <p className="text-sm m-0">
              <strong className="text-primary-50">Before you write:</strong> most common questions are answered on
              the <a href="/faq" className="text-accent-300 hover:text-primary-50 underline decoration-accent-300/30 hover:decoration-accent-300">System FAQ</a>,
              and what we record is described in the <a href="/privacy" className="text-accent-300 hover:text-primary-50 underline decoration-accent-300/30 hover:decoration-accent-300">Privacy Protocol</a>.
              For licensing, the <a href="/license" className="text-accent-300 hover:text-primary-50 underline decoration-accent-300/30 hover:decoration-accent-300">OCL License</a>
              {' '}is the reference.
            </p>
          </div>

          <div className="p-6 border-2 border-accent-300/30 bg-primary-900/50 mt-16 shadow-retro-md text-center">
            <p className="text-sm m-0">
              &copy; 2026 Oxiverse Systems LLP.<br />
              All rights reserved for core branding and commercial use.<br />
              <a href="mailto:likhith@oxiverse.com" className="text-accent-300 hover:text-primary-50 underline decoration-accent-300/30 hover:decoration-accent-300">likhith@oxiverse.com</a>
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </main>
  )
}