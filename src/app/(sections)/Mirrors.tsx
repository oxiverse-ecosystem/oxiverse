import React from 'react'
import Section from '@/components/ui/Section'

const mirrors = [
  {
    id: '01',
    name: 'GitHub',
    role: 'Primary',
    href: 'https://github.com/oxiverse-ecosystem',
    code: 'github.com/oxiverse-ecosystem',
    description: 'The source of truth. Issues, pull requests, releases and CI live here; every mirror is driven from this repo.',
  },
  {
    id: '02',
    name: 'GitLab',
    role: 'Mirror',
    href: 'https://gitlab.com/oxiverse',
    code: 'gitlab.com/oxiverse',
    description: 'Push mirror for every repo, with visibility matched to the source. Private repos stay private; branches and tags travel together.',
  },
  {
    id: '03',
    name: 'Twigpine',
    role: 'Public mirror',
    href: 'https://node.twigpine.com',
    code: 'node.twigpine.com',
    description: 'Signed, gossip-replicating mirror for public repos only. Private repositories are never published here.',
  },
]

export default function Mirrors() {
  return (
    <Section id="mirrors" className="border-y-2 border-primary-50/5 relative z-10">
      <div className="max-w-7xl mx-auto px-4 md:px-8 mb-16">
        <div className="inline-block border-2 border-primary-50 px-3 py-1 mb-6 bg-primary-950">
          <span className="font-mono text-xs uppercase tracking-widest font-bold text-accent-300">Distribution</span>
        </div>
        <h2 className="font-display text-[3rem] md:text-[4.5rem] leading-[0.9] text-primary-50 tracking-tighter font-bold uppercase">
          Same code, <span className="text-accent-300">three hosts.</span>
        </h2>
        <p className="mt-6 text-primary-300 max-w-2xl leading-relaxed">
          GitHub is primary. GitLab and Twigpine are push-only mirrors — nothing is authored or versioned anywhere but GitHub.
        </p>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 grid grid-cols-1 md:grid-cols-3 gap-4">
        {mirrors.map((mirror) => (
          <a
            key={mirror.id}
            href={mirror.href}
            target="_blank"
            rel="noopener noreferrer"
            className="retro-box p-0 group block"
          >
            <div className="retro-header-bar flex items-center justify-between">
              <span>MIRROR_{mirror.id}</span>
              <span className="text-accent-300">[{mirror.role}]</span>
            </div>
            <div className="p-6 bg-primary-800">
              <h3 className="text-xl font-display text-primary-50 mb-2 font-bold uppercase group-hover:text-accent-300 transition-colors">
                {mirror.name}
              </h3>
              <p className="text-primary-300 text-sm mb-6 leading-relaxed">{mirror.description}</p>
              <p className="text-xs font-mono text-accent-300 break-all">{mirror.code}</p>
            </div>
          </a>
        ))}
      </div>
    </Section>
  )
}