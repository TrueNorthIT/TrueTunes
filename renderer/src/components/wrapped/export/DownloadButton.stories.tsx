import type { Meta, StoryObj } from '@storybook/react-vite';
import { fn } from 'storybook/test';
import { DownloadButton } from './DownloadButton';
import type { SummaryModel } from '../cardTypes';
import type { ExportDeps } from './exportSummary';
import { labelInfo } from '../personal/personalCopy';
import { covers, portrait } from '../../../../.storybook/fixtures';

// Nothing here saves a file or reaches Sonos: the render and save seams are replaced, and art is left out.
const model: SummaryModel = {
  year: 2026,
  name: 'Alex Example',
  queues: 412,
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
    model: {
      ...model,
      topTracks: [
        { ...model.topTracks[0], imageUrl: covers.sunset },
        { ...model.topTracks[1], imageUrl: covers.ocean },
        { ...model.topTracks[2], imageUrl: null },
      ],
      topArtists: [
        { ...model.topArtists[0], imageUrl: portrait },
        { ...model.topArtists[1], imageUrl: covers.forest },
        { name: 'No Photo Example', imageUrl: null },
      ],
    },
  },
};

/** Same, with different art, so the background colours visibly follow the artwork. */
export const RealExportGreen: Story = {
  args: {
    ...RealExport.args,
    model: {
      ...model,
      labelTitle: labelInfo('explorer').title,
      labelEmoji: labelInfo('explorer').emoji,
      tagline: labelInfo('explorer').tagline,
      topTracks: [
        { ...model.topTracks[0], imageUrl: covers.forest },
        { ...model.topTracks[1], imageUrl: covers.neon },
        { ...model.topTracks[2], imageUrl: null },
      ],
      topArtists: [
        { ...model.topArtists[0], imageUrl: covers.ocean },
        { ...model.topArtists[1], imageUrl: portrait },
      ],
    },
  },
};
