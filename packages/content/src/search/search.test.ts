import { describe, expect, it } from 'vitest';

import { siteTexts } from '../site/index.ts';
import { answerFromSearch, search } from './search.ts';

const library = [
  {
    id: 'a',
    title: 'Modelos abliterados',
    text: 'Qué pasa cuando un modelo no puede decir que no',
    href: '/a',
  },
  { id: 'b', title: 'El hórreo', text: 'Guarda código en pies de piedra', href: '/b' },
  { id: 'c', title: 'Vigo', text: 'Sistemas multiagente y agentes antes de la moda', href: '/c' },
];
const texts = { found: 'found', nothing: 'nothing', manners: siteTexts.es.jen.manners };

describe('what Jen finds by herself', () => {
  it('ignores accents and plurals', () => {
    expect(search('horreos', library)[0]?.id).toBe('b');
    expect(search('agente', library)[0]?.id).toBe('c');
  });

  it('understands short words that matter and ignores the empty ones', () => {
    const short = [{ id: 'ai', title: 'IA', text: 'Productos con IA', href: '/ia' }];
    expect(search('¿qué haces con la IA?', short)[0]?.id).toBe('ai');
    expect(search('¿qué es lo que hay?', library)).toEqual([]);
  });

  it('puts a match in the title first', () => {
    expect(search('modelo abliterado', library)[0]?.id).toBe('a');
  });

  it('does not get distracted by the name of the owner of the site', () => {
    const his = [{ id: 'him', title: 'Borja', text: 'Arquitecto', href: '/him' }, ...library];
    expect(search('¿Qué hizo Borja en Vigo?', his)[0]?.id).toBe('c');
    expect(search('¿Quién es Borja?', his)[0]?.id).toBe('him');
  });

  it('tells where from how, and who from everything else', () => {
    const work = [
      { id: 'how', title: 'Cómo trabajo', text: 'Con pruebas', href: '/', otherWords: 'cómo' },
      { id: 'where', title: 'Inditex', text: 'Arteixo', href: '/', otherWords: 'dónde trabaja' },
      { id: 'him', title: 'Borja', text: 'Curioso', href: '/', otherWords: 'quién es' },
    ];
    expect(search('¿Dónde trabaja?', work)[0]?.id).toBe('where');
    expect(search('¿Cómo trabaja?', work)[0]?.id).toBe('how');
    expect(search('¿Quién es?', work)[0]?.id).toBe('him');
  });

  it('shows how each source begins, without breaking a word', () => {
    const long = [{ id: 'l', title: 'Largo', text: 'palabra '.repeat(60), href: '/l' }];
    const excerpt = answerFromSearch('largo', long, texts).citations[0]?.excerpt;
    expect(excerpt).toMatch(/palabra…$/);
    expect(excerpt?.length).toBeLessThan(182);
  });

  it('says so when there is nothing', () => {
    expect(answerFromSearch('paella', library, texts)).toEqual({
      text: 'nothing',
      citations: [],
      source: 'search',
    });
  });
});
