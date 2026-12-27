import { Link } from '@tanstack/react-router';

import { useLocale, useSiteText } from '../../shared/i18n/use-locale.ts';
import { ExternalLink } from '../../shared/ui/ExternalLink.tsx';
import { Sheet } from '../../shared/ui/Sheet.tsx';

import styles from './AboutPage.module.css';

export function AboutPage() {
  const locale = useLocale();
  const { about, making } = useSiteText();
  return (
    <div className={styles['about']} data-view="land">
      <Sheet>
        <h1>{about.title}</h1>
        <p className="lead">{about.lead}</p>
        <p>{about.drive}</p>

        <h2>{about.way}</h2>
        <ol className={styles['stages']}>
          {about.stages.map((stage) => (
            <li key={stage.title} data-current={stage.current ?? false}>
              <Link to="/$locale/world/{-$place}" params={{ locale, place: stage.place }}>
                {stage.title}
              </Link>
              <span className={styles['when']}>{stage.when}</span>
              {stage.text}
            </li>
          ))}
        </ol>

        <h2>{about.forFun}</h2>
        <ul className={styles['projects']}>
          {about.projects.map((project) => (
            <li key={project.href}>
              <ExternalLink href={project.href}>{project.title}</ExternalLink>
              {project.text}
            </li>
          ))}
        </ul>

        <figure className={styles['quote']}>
          <blockquote>{about.quote.text}</blockquote>
          <figcaption>{about.quote.author}</figcaption>
        </figure>

        <h2>{about.toolbox}</h2>
        <dl className={styles['tools']}>
          {about.tools.map((tool) => (
            <div key={tool.title}>
              <dt>{tool.title}</dt>
              <dd>{tool.text}</dd>
            </div>
          ))}
        </dl>

        <h2>{about.talk}</h2>
        <p>
          {about.talkText}{' '}
          <ExternalLink href="https://linkedin.com/in/borjapazr">LinkedIn</ExternalLink>
          {' · '}
          <ExternalLink href="https://github.com/borjapazr">GitHub</ExternalLink>
          {' · '}
          <ExternalLink href="https://x.com/borjapazr">X</ExternalLink>
        </p>
        <p className="note">
          <Link to="/$locale/making" params={{ locale }}>
            {making}
          </Link>
        </p>
      </Sheet>
    </div>
  );
}
