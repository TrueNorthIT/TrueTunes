import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { DownloadButton } from './DownloadButton';
import type { SummaryModel } from '../cardTypes';
import type { ExportDeps } from './exportSummary';
import { labelInfo } from '../personal/personalCopy';

// Nothing here saves a file or reaches Sonos: the render and save seams are replaced, and art is left out.
const model: SummaryModel = {
  year: 2026,
  name: 'Alex Example',
  queues: 412,
  share: 15,
  rank: 3,
  of: 38,
  topTracks: [
    { title: 'Golden Hour', artist: 'Example Artist', imageUrl: null },
    { title: 'Blue', artist: 'Example Band', imageUrl: null },
    { title: 'Late Train', artist: 'Example Artist', imageUrl: null },
  ],
  topArtists: [
    { name: 'Example Artist', imageUrl: null },
    { name: 'Example Band', imageUrl: null },
  ],
  labelTitle: labelInfo('loyalist').title,
  labelEmoji: labelInfo('loyalist').emoji,
  tagline: labelInfo('loyalist').tagline,
  period: 'April to November 2026',
};

const png = new Blob(['x'], { type: 'image/png' });
const okDeps: ExportDeps = {
  render: () => Promise.resolve(png),
  env: () => ({ canDownload: true, canShareFile: true }),
  download: fn(),
  share: () => Promise.resolve(true),
};
const failDeps: ExportDeps = { ...okDeps, render: () => Promise.reject(new Error('canvas failed')) };

const meta = {
  title: 'Wrapped/DownloadButton',
  component: DownloadButton,
  args: { model, deps: okDeps, support: { export: true, share: false } },
} satisfies Meta<typeof DownloadButton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Idle: Story = {};
export const WithShare: Story = { args: { support: { export: true, share: true } } };
export const Exporting: Story = { args: { initialStatus: 'exporting' } };
export const ErrorState: Story = { args: { deps: failDeps, initialStatus: 'error' } };
/** Unsupported runtimes render nothing at all. */
export const Unsupported: Story = { args: { support: { export: false, share: false } } };

/** The real renderer on the same model, no mocks: click Download image to produce the PNG (used by the export check). */
export const RealExport: Story = {
  args: {
    deps: undefined,
    support: { export: true, share: false },
    model: { ...model, topArtists: [...model.topArtists, { name: 'Third Example', imageUrl: null }] },
  },
};

/** A very long name and a long track title: everything is shrunk or cut to fit the file cover. */
export const RealExportLongName: Story = {
  args: {
    ...RealExport.args,
    model: {
      ...model,
      name: 'Bartholomew Maximilian Example-Longname the Third of Somewhere',
      queues: 12345,
      rank: 22,
      topTracks: [
        {
          title: 'An Extremely Long Track Title That Just Keeps Going And Going',
          artist: 'The Example Orchestra and Choir',
          imageUrl: null,
        },
        { title: 'Blue', artist: 'Example Band', imageUrl: null },
        { title: 'Late Train', artist: 'Example Artist', imageUrl: null },
      ],
    },
  },
};
