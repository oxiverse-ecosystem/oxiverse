import React from 'react'
import { Metadata } from 'next'
import Image from 'next/image'
import Navigation from '@/components/Navigation'
import Footer from '@/components/Footer'
import Button from '@/components/ui/Button'

export const metadata: Metadata = {
  title: 'About',
  description:
    'About Oxiverse Systems LLP — a small, India-based team building privacy-first, source-available tools including IntentForge Search.',
  alternates: {
    canonical: '/about',
  },
}

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-primary-800 retro-bg selection:bg-accent-300 selection:text-primary-950">
      <Navigation />
      <div className="pt-32 pb-24 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-12">
            <div className="inline-block border-2 border-primary-50 px-3 py-1 mb-6 bg-primary-950">
              <span className="font-mono text-xs uppercase tracking-widest font-bold text-accent-300">About</span>
            </div>
            <h1 className="font-display text-[3rem] md:text-[4.5rem] leading-[0.9] text-primary-50 tracking-tighter font-bold uppercase">
              Behind <span className="text-accent-300">Oxiverse.</span>
            </h1>
          </div>

          {/* Profile */}
          <div className="retro-box p-0 mb-8">
            <div className="retro-header-bar">
              <span>USER_PROFILE.DAT</span>
            </div>
            <div className="p-8 md:p-12 bg-primary-800 grid grid-cols-1 md:grid-cols-12 gap-8">
              <div className="md:col-span-3 flex flex-col items-center md:items-start">
                <div className="relative w-28 h-28 overflow-hidden border-2 border-primary-50 mb-4">
                  <Image
                    src="https://avatars.githubusercontent.com/u/254577690?v=4"
                    alt="Likhith"
                    fill
                    sizes="112px"
                    className="object-cover"
                  />
                </div>
                <h2 className="text-xl font-display text-primary-50 font-bold uppercase">Likhith</h2>
                <p className="text-xs uppercase tracking-widest text-primary-400 font-mono font-bold mt-1 mb-6">
                  Founder &bull; Developer
                </p>
                <div className="flex gap-3">
                  <Button href="https://github.com/oxiverse-ecosystem" target="_blank" size="sm">
                    GitHub
                  </Button>
                  <Button variant="outline" href="https://gitlab.com/oxiverse" target="_blank" size="sm">
                    GitLab
                  </Button>
                </div>
              </div>
              <div className="md:col-span-9">
                <div className="border-l-2 border-accent-300 pl-8">
                  <p className="text-primary-200 leading-relaxed text-lg mb-4">
                    Oxiverse is the brainchild of Likhith, a developer committed to creating privacy-first
                    alternatives to big tech products.
                  </p>
                  <p className="text-primary-300 leading-relaxed">
                    Every line of code is written with the belief that technology should serve users, not
                    exploit their data. Built on transparency, open practices, and an unwavering commitment
                    to privacy.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* What we are */}
          <div className="grid gap-6 md:grid-cols-3 mt-12">
            {[
              {
                title: 'Small team',
                body: 'Oxiverse is a small team working on the Oxiverse ecosystem and IntentForge Search. There is no support desk or ticket system — email is the fastest reliable route.',
              },
              {
                title: 'Based in India',
                body: 'Oxiverse is headquartered in India and operates as a global ecosystem dedicated to data autonomy. We are a digital-first operation and do not keep physical office hours.',
              },
              {
                title: 'Source available',
                body: 'The primary codebase is source-available. Self-hosting is free only when you release the full stack under OCL or an OSI-approved open source license; commercial closed-source self-hosting requires a paid Commercial License.',
              },
            ].map((item) => (
              <div key={item.title} className="retro-box p-0 group">
                <div className="retro-header-bar">
                  <span>WHO_WE_ARE</span>
                </div>
                <div className="p-6 bg-primary-800">
                  <h2 className="text-lg font-display text-primary-50 font-bold uppercase mb-3">{item.title}</h2>
                  <p className="text-sm text-primary-300 leading-relaxed">{item.body}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-wrap gap-3">
            <Button href="/contact" size="md">
              Contact us
            </Button>
            <Button variant="outline" href="/terms" size="md">
              Network Terms
            </Button>
            <Button variant="outline" href="/privacy" size="md">
              Privacy Protocol
            </Button>
          </div>

          <div className="p-6 border-2 border-accent-300/30 bg-primary-900/50 mt-16 shadow-retro-md text-center">
            <p className="text-sm m-0">
              &copy; 2026 Oxiverse Systems LLP.<br />
              All rights reserved for core branding and commercial use.<br />
              <a
                href="mailto:likhith@oxiverse.com"
                className="text-accent-300 hover:text-primary-50 underline decoration-accent-300/30 hover:decoration-accent-300"
              >
                likhith@oxiverse.com
              </a>
            </p>
          </div>
        </div>
      </div>
      <Footer />
    </main>
  )
}