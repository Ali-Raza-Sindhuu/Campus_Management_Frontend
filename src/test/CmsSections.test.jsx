import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CmsSections } from '@/portals/public/components/CmsSections';

describe('CmsSections', () => {
  it('renders every supported block type and ignores unknown ones', () => {
    render(<CmsSections sections={[
      { type: 'text', title: 'Intro', text: 'Hello campus' },
      { type: 'list', title: 'Perks', items: ['Wi-Fi'] },
      { type: 'table', title: 'Routes', columns: ['Route', 'Stops'], rows: [['R1', 'Gulberg']] },
      { type: 'timeline', items: [{ year: '1998', title: 'Founded', text: 'First building' }] },
      { type: 'feature', title: 'Living on campus', text: 'Two halls', image: '/media/site/a.jpg', points: ['Wardens'] },
      { type: 'gallery', title: 'Inside', items: [{ image: '/media/site/b.jpg', caption: 'Mess' }] },
      { type: 'cards', title: 'Centres', items: [{ title: 'AI centre', text: 'Urdu NLP', image: '/media/site/c.jpg' }] },
      { type: 'mystery' },
    ]} />);
    expect(screen.getByText('Hello campus')).toBeTruthy();
    expect(screen.getByText('Wi-Fi')).toBeTruthy();
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByText('Founded')).toBeTruthy();
    expect(screen.getByText('Wardens')).toBeTruthy();
    expect(screen.getByAltText('Mess')).toBeTruthy();
    expect(screen.getByText('AI centre')).toBeTruthy();
  });
});
