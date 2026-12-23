import { ArrowDownIcon } from 'lucide-react';

import { facts, nameMorphs, profile } from '@/lib/content';
import { GlyphName } from '@/components/glyph-text';
import { GithubIcon } from '@/components/icons';
import { LinkButton } from '@/components/link-button';
import { Reveal } from '@/components/reveal';
import { Terminal } from '@/components/terminal';

export function Hero({ commitMessage }: { commitMessage: string | null }) {
  return (
    <section id="top" className="relative">
      <div
        aria-hidden
        className="ruled pointer-events-none absolute inset-x-0 top-0 h-144"
      />

      <div className="relative pt-16 pb-24 sm:pt-24">
        <Reveal trigger="load">
          <span className="mono-xs inline-flex items-center gap-2 text-muted-foreground">
            <span className="relative flex size-1.5">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-acid opacity-75" />
              <span className="relative inline-flex size-1.5 rounded-full bg-acid" />
            </span>
            available for collaboration
          </span>
        </Reveal>

        <Reveal trigger="load" delay={80}>
          <h1 className="display mt-6 text-[clamp(2.5rem,6vw,4.75rem)]">
            <GlyphName text={profile.name} words={nameMorphs} />
            <span className="display-soft mt-2 block text-balance text-muted-foreground">
              builds software that stays readable at scale.
            </span>
          </h1>
        </Reveal>

        <Reveal trigger="load" delay={160}>
          <p className="mt-8 max-w-xl text-lg leading-relaxed text-muted-foreground">
            {profile.intro}
          </p>
        </Reveal>

        <Reveal trigger="load" delay={220} className="mt-8 flex flex-wrap gap-2.5">
          <LinkButton href="#projects" size="lg" className="h-10 px-5 text-sm">
            See the work
            <ArrowDownIcon data-icon="inline-end" />
          </LinkButton>
          <LinkButton
            href={profile.github}
            external
            size="lg"
            variant="outline"
            className="h-10 px-5 text-sm"
          >
            <GithubIcon data-icon="inline-start" />
            GitHub
          </LinkButton>
        </Reveal>

        <Reveal trigger="load" delay={300} className="mt-16">
          <Terminal commitMessage={commitMessage} />
          <p className="mono-xs mt-3 text-muted-foreground">
            not a screenshot — try{' '}
            <span className="text-acid-ink">whoami</span> or{' '}
            <span className="text-acid-ink">neofetch</span>
          </p>
        </Reveal>

        <Reveal
          trigger="load"
          delay={380}
          as="dl"
          className="mt-16 grid grid-cols-2 border-t border-border/70 sm:grid-cols-4"
        >
          {facts.map((fact) => (
            <div
              key={fact.label}
              className="border-b border-border/70 py-4 pr-4 sm:border-b-0"
            >
              <dt className="mono-xs text-muted-foreground">{fact.label}</dt>
              <dd className="mt-1.5 text-sm">{fact.value}</dd>
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
