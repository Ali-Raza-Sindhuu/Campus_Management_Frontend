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
      { type: 'mystery' },
    ]} />);
    expect(screen.getByText('Hello campus')).toBeTruthy();
    expect(screen.getByText('Wi-Fi')).toBeTruthy();
    expect(screen.getByRole('table')).toBeTruthy();
    expect(screen.getByText('Founded')).toBeTruthy();
  });
});
