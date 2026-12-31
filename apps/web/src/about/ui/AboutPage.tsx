import { guidedTour } from '@bpaz/contracts';
import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { Circled } from '../../shared/ui/Circled.tsx';
import { ExternalLink } from '../../shared/ui/ExternalLink.tsx';
import { PartTitle } from '../../shared/ui/PartTitle.tsx';
import { ReadingPage } from '../../shared/ui/ReadingPage.tsx';
import { Postcard } from './Postcard.tsx';

import styles from './AboutPage.module.css';

/** What something was made with. */
function MadeWith({ tools }: Readonly<{ tools: readonly string[] }>) {
  return (
    <ul className={styles['with']}>
      {tools.map((tool) => (
        <li key={tool}>{tool}</li>
      ))}
    </ul>
  );
}

/** The light of the lighthouse goes to what is being read. See `blueprint/page.ts`. */
export function AboutPage() {
  const locale = useLocale();
  const { about, onThisPage } = useSiteText();
  const parts = [
    { id: 'way', text: about.way },
    { id: 'for-fun', text: about.forFun },
    { id: 'craft', text: about.craft },
    { id: 'toolbox', text: about.toolbox },
    { id: 'talk', text: about.talk },
  ];
  return (
    <ReadingPage view="land" parts={{ title: onThisPage, headings: parts }}>
      <div data-text className={styles['about']}>
        <h1>{about.title}</h1>
        <p className="lead">{about.lead}</p>
        <p>{about.drive}</p>
        <p>{about.team}</p>

        <PartTitle id="way">{about.way}</PartTitle>
        <p>
          <Link
            to="/$locale/world/{-$place}"
            params={{ locale, place: 'vigo' }}
            search={{ tour: guidedTour }}
          >
            {about.walk}
          </Link>
        </p>
        <ol className={styles['stages']}>
          {about.stages.map((stage) => (
            <li key={stage.title} data-spot={stage.shows} data-current={stage.current ?? false}>
              <Link to="/$locale/world/{-$place}" params={{ locale, place: stage.place }}>
                {stage.title}
              </Link>
              <span className={styles['when']}>{stage.when}</span>
              <Circled of="about">{stage.text}</Circled>
              {stage.did ? (
                <ol className={styles['did']}>
                  {stage.did.map((step) => (
                    <li key={step.title}>
                      <strong>{step.title}</strong>
                      {step.when ? <span className={styles['years']}>{step.when}</span> : null}
                      <span>{step.text}</span>
                    </li>
                  ))}
                </ol>
              ) : null}
              {stage.tools ? <MadeWith tools={stage.tools} /> : null}
              <Postcard of={stage.shows} />
            </li>
          ))}
        </ol>

        <PartTitle id="for-fun">{about.forFun}</PartTitle>
        <ul className={styles['projects']}>
          {about.projects.map((project) => (
            <li key={project.title} data-spot={project.shows}>
              {project.href ? (
                <ExternalLink href={project.href}>{project.title}</ExternalLink>
              ) : (
                <strong>{project.title}</strong>
              )}
              <span className={styles['years']}>{project.year}</span>
              <span>
                <Circled of="about">{project.text}</Circled>
              </span>
              <MadeWith tools={project.tools} />
            </li>
          ))}
        </ul>

        <section data-spot="plexus">
          <PartTitle id="craft">{about.craft}</PartTitle>
          <dl className={styles['habits']}>
            {about.habits.map((habit) => (
              <div key={habit.title}>
                <dt>{habit.title}</dt>
                <dd>{habit.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <figure className={styles['quote']}>
          <blockquote>{about.quote.text}</blockquote>
          <figcaption>{about.quote.author}</figcaption>
        </figure>

        <section data-spot="horreo">
          <PartTitle id="toolbox">{about.toolbox}</PartTitle>
          <p>{about.toolboxLead}</p>
          <dl className={styles['tools']}>
            {about.tools.map((tool) => (
              <div key={tool.title}>
                <dt>{tool.title}</dt>
                <dd>{tool.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section data-spot="harbour">
          <PartTitle id="talk">{about.talk}</PartTitle>
          <p>
            {about.talkText}{' '}
            <ExternalLink href="https://linkedin.com/in/borjapazr">LinkedIn</ExternalLink>
            {' · '}
            <ExternalLink href="https://github.com/borjapazr">GitHub</ExternalLink>
            {' · '}
            <ExternalLink href="https://x.com/borjapazr">X</ExternalLink>
          </p>
        </section>
      </div>
    </ReadingPage>
  );
}
