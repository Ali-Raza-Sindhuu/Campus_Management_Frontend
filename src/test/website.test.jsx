import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { fromLocalInput, toLocalInput } from '@/features/website/api';
import { BlockEditor, blockTitle, BLOCKS, moveItem } from '@/features/website/components/BlockEditor';
import { TextEditor } from '@/portals/admin/pages/WebsitePostPage';

afterEach(cleanup);
const wrap = (node) => render(<QueryClientProvider client={new QueryClient()}>{node}</QueryClientProvider>);

describe('Website editor', () => {
  it('times are typed in Pakistan time and sent with their offset', () => {
    expect(toLocalInput('2027-01-21T04:30:00.000Z')).toBe('2027-01-21T09:30');
    expect(new Date(fromLocalInput('2027-01-21T09:30')).toISOString()).toBe('2027-01-21T04:30:00.000Z');
    expect(fromLocalInput('')).toBe('');
  });
  it('moves items without going past the ends', () => {
    expect(moveItem(['a', 'b', 'c'], 2, 0)).toEqual(['c', 'a', 'b']);
    expect(moveItem(['a', 'b'], 0, -1)).toEqual(['a', 'b']);
  });
  it('names a block by its heading, numbers or years', () => {
    expect(blockTitle({ type: 'text', title: 'Labs' })).toBe('Labs');
    expect(blockTitle({ type: 'stats', items: [{ value: '120+' }, { value: '9' }] })).toBe('120+, 9');
    expect(blockTitle(BLOCKS.text.start())).toBe('Nothing written yet');
  });
  it('adds a block, edits it, and marks the one that has a mistake', () => {
    const seen = vi.fn();
    function Host() { const [blocks, setBlocks] = useState([]); seen(blocks); return <BlockEditor blocks={blocks} onChange={setBlocks} errors={{ 'sections.0.text': 'Write the text' }} />; }
    wrap(<Host />);
    fireEvent.click(screen.getByRole('button', { name: 'Add a block' }));
    fireEvent.click(screen.getByRole('button', { name: /Heading and text/ }));
    fireEvent.change(screen.getByLabelText(/^Heading/), { target: { value: 'Our labs' } });
    expect(seen.mock.lastCall[0]).toEqual([{ type: 'text', title: 'Our labs', text: '' }]);
    expect(screen.getByText('Something is missing')).toBeTruthy();
    expect(screen.getByText('Write the text')).toBeTruthy();
  });
  it('a table keeps its rows as wide as its columns', () => {
    const seen = vi.fn();
    function Host() { const [blocks, setBlocks] = useState([BLOCKS.table.start()]); seen(blocks); return <BlockEditor blocks={blocks} onChange={setBlocks} />; }
    wrap(<Host />);
    fireEvent.click(screen.getByRole('button', { name: /Nothing written yet/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Add column' }));
    fireEvent.click(screen.getByRole('button', { name: 'Add row' }));
    const [table] = seen.mock.lastCall[0];
    expect([table.columns.length, ...table.rows.map((row) => row.length)]).toEqual([3, 3, 3]);
  });
  it('the toolbar writes marks around the selection and keeps list lines apart from the paragraph', () => {
    function Host() { const [value, setValue] = useState('Open until midnight'); return <TextEditor value={value} onChange={setValue} />; }
    wrap(<Host />);
    const area = screen.getByLabelText('Text');
    area.setSelectionRange(11, 19); fireEvent.click(screen.getByRole('button', { name: 'Bold' }));
    expect(area.value).toBe('Open until **midnight**');
    area.setSelectionRange(area.value.length, area.value.length); fireEvent.click(screen.getByRole('button', { name: 'List' }));
    expect(area.value).toBe('Open until **midnight**\n\n- First line');
  });
});
