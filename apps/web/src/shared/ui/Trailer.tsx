import { useState } from 'react';

import { useLocale, useSiteText } from '../i18n/use-locale.ts';
import { onPhone } from './on-phone.ts';
import posterTallSmall from './pictures/poster-tall-small.avif';
import posterTall from './pictures/poster-tall.avif';
import posterWideSmall from './pictures/poster-wide-small.avif';
import posterWide from './pictures/poster-wide.avif';

import styles from './Trailer.module.css';

/** Each one twice: in AV1, which weighs less than half, and for whoever cannot play it. */
const film = {
  wide: {
    light: '/trailer/trailer.av1.mp4',
    codecs: 'av01.0.08M.10',
    plain: '/trailer/trailer.mp4',
    poster: posterWide,
    posters: `${posterWideSmall} 1000w, ${posterWide} 1600w`,
  },
  tall: {
    light: '/trailer/trailer-tall.av1.mp4',
    codecs: 'av01.0.05M.10',
    plain: '/trailer/trailer-tall.mp4',
    poster: posterTall,
    posters: `${posterTallSmall} 720w, ${posterTall} 1080w`,
  },
} as const;

interface Playing {
  readonly film: keyof typeof film;
  /** The picture that they had in front, which is already here. */
  readonly poster: string;
}

/**
 * The film of the site: a picture of it until somebody asks for it, because it weighs more than all the
 * rest together. Without JavaScript the picture leads to the file. A phone gets the one that is as tall as it.
 */
export function Trailer({
  isFirst = false,
}: Readonly<{
  /** It is what is seen when the page opens, so its picture does not wait for its turn. */
  isFirst?: boolean;
}>) {
  const locale = useLocale();
  const { trailer } = useSiteText();
  const [playing, play] = useState<Playing | null>(null);
  return (
    <figure className={styles['trailer']} data-wide data-playing={playing?.film}>
      {playing === null ? (
        <a
          className={styles['way']}
          href={film.wide.plain}
          aria-label={trailer.play}
          onClick={(event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            const which =
              onPhone() && matchMedia('(orientation: portrait)').matches ? 'tall' : 'wide';
            const seen = event.currentTarget.querySelector('img')?.currentSrc;
            play({ film: which, poster: seen ?? film[which].poster });
          }}
        >
          <picture>
            <source
              media="(width <= 760px) and (orientation: portrait)"
              srcSet={film.tall.posters}
              sizes="90vw"
            />
            <img
              src={film.wide.poster}
              srcSet={film.wide.posters}
              sizes="(width <= 1100px) 90vw, 60vw"
              alt=""
              width={1920}
              height={1080}
              loading={isFirst ? 'eager' : 'lazy'}
              fetchPriority={isFirst ? 'high' : 'auto'}
            />
          </picture>
          <span className={styles['play']}>
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <path d="M50 4C76 3 97 22 96 50C97 77 77 97 50 96C22 97 3 76 4 49C3 23 23 4 50 4Z" />
              <path d="M52 6C79 6 95 25 95 52C95 78 74 95 48 95C24 95 5 75 6 48C6 25 26 6 52 6Z" />
              <path d="M40 30L72 50L40 70Z" />
            </svg>
            <span className={styles['words']}>{trailer.play}</span>
          </span>
        </a>
      ) : (
        // It plays because somebody has just pressed the button, and with its music: that is what they have asked for
        // oxlint-disable-next-line react-doctor/no-autoplay-without-muted
        <video
          controls
          autoPlay
          playsInline
          // The same picture that was there, so nobody sees black while the film arrives
          poster={playing.poster}
          ref={(video) => {
            video?.focus({ preventScroll: true });
            video?.scrollIntoView({ block: 'center' });
            // The big words of the picture are in Spanish: who reads another language has them in the captions, without
            // asking. Safari does not listen to `default`, it only looks at what the computer says
            if (video && locale !== 'es')
              for (const track of video.textTracks) track.mode = 'showing';
          }}
          aria-label={trailer.title}
        >
          <source
            src={film[playing.film].light}
            type={`video/mp4; codecs="${film[playing.film].codecs}, mp4a.40.2"`}
          />
          <source src={film[playing.film].plain} type="video/mp4" />
          <track kind="captions" src={`/trailer/${playing.film}.${locale}.vtt`} srcLang={locale} />
        </video>
      )}
      <figcaption className="visually-hidden">{trailer.shows}</figcaption>
    </figure>
  );
}
