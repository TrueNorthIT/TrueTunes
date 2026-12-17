import { contextBridge, ipcRenderer } from 'electron';
import type { AudioClipRequest, FetchRequest, FetchResponse, AttributionMap, AttributionEvent } from './types';
import type { EntraUser } from './auth-entra';

type VoidCallback = () => void;
type Unsubscribe = () => void;

export interface SonosAPI {
  getVersion: () => Promise<string>;
  isNewVersion: () => Promise<boolean>;
  openExternal: (url: string) => Promise<void>;
  setQueueId: (queueId: string) => Promise<void>;
  loadContent: (payload: Record<string, unknown>) => Promise<unknown>;
  playAudioClip: (clip: AudioClipRequest) => Promise<{ playerId: string; result: unknown }[] | { error: string }>;
  fetchImage: (url: string) => Promise<{ data: string; mimeType: string } | { error: string }>;
  onAuthReady: (cb: VoidCallback) => Unsubscribe;
  onAuthExpired: (cb: VoidCallback) => Unsubscribe;
  /** The main process could not get a Sonos session from our server. */
  onAuthFailed: (cb: VoidCallback) => Unsubscribe;
  /** Retry button: sign in again if need be and refetch the Sonos session. Failure arrives as onAuthFailed. */
  retrySonosAuth: () => Promise<void>;
  fetch: (request: FetchRequest) => Promise<FetchResponse>;
  onWsMessage: (cb: (header: unknown, payload: unknown) => void) => Unsubscribe;
  onWsReady: (cb: VoidCallback) => Unsubscribe;
  onWsGroups: (cb: (groups: unknown[]) => void) => Unsubscribe;
  getActiveGroup: () => Promise<string | null>;
  setGroup: (groupId: string) => Promise<{ ok?: boolean; error?: string }>;
  setGroupVolume: (volume: number) => Promise<unknown>;
  openWsMonitor: () => Promise<void>;
  openHttpMonitor: () => Promise<void>;
  openDevTools: () => Promise<void>;
  openMiniPlayer: () => Promise<void>;
  closeMiniPlayer: () => Promise<void>;
  refreshPlayback: () => Promise<void>;
  resync: () => Promise<void>;
  setPlayModes: (modes: Record<string, unknown>) => Promise<unknown>;
  play: () => Promise<unknown>;
  pause: () => Promise<unknown>;
  skipNext: () => Promise<unknown>;
  skipPrev: () => Promise<unknown>;
  skipToTrack: (trackNumber: number) => Promise<unknown>;
  seek: (positionMillis: number) => Promise<unknown>;
  reorderQueue: (fromIndices: number[], toIndex: number, queueLength: number) => Promise<unknown>;
  removeFromQueue: (indices: number[]) => Promise<unknown>;
  clearQueue: () => Promise<unknown>;
  // Attribution / office presence
  getDisplayName: () => Promise<string | null>;
  setDisplayName: (name: string) => Promise<{ error: string } | null>;
  getQueueDockedWidth: () => Promise<number>;
  setQueueDockedWidth: (width: number) => Promise<void>;
  publishQueued: (item: {
    eventType: 'track' | 'album';
    uri: string;
    trackName: string;
    artist: string;
    serviceId?: string;
    accountId?: string;
    artistId?: string;
    album?: string;
    albumId?: string;
    imageUrl?: string;
  }) => Promise<void>;
  onAttributionMap: (cb: (map: AttributionMap) => void) => Unsubscribe;
  onAttributionEvent: (cb: (event: AttributionEvent) => void) => Unsubscribe;
  refreshAttribution: () => Promise<void>;
  fetchStats: (period: string, userId?: string, count?: number) => Promise<unknown>;
  fetchDailyGame: (date?: string) => Promise<unknown>;
  submitGameScore: (input: {
    gameId: string;
    userName: string;
    guesses: { main: Array<'left' | 'right'>; bonus: string[] };
  }) => Promise<unknown>;
  fetchGameLeaderboard: (date?: string) => Promise<unknown>;
  fetchMusicStats: () => Promise<unknown>;
  fetchWrapped: (year: number) => Promise<unknown>;
  reportTrackMeta: (tracks: Array<{ uri: string; durationMs?: number; explicit?: boolean }>) => Promise<unknown>;
  fetchGameDates: (userName: string) => Promise<unknown>;
  fetchMyScore: (gameId: string, userName: string) => Promise<unknown>;
  fetchGameStats: (date?: string) => Promise<unknown>;
  fetchPolls: () => Promise<unknown>;
  answerPoll: (input: { pollId: string; choice: number }) => Promise<unknown>;
  pollAdminList: () => Promise<unknown>;
  pollAdminCreate: (input: { question: string; choices: string[] }) => Promise<unknown>;
  pollAdminUpdate: (id: string, input: { question: string; choices: string[] }) => Promise<unknown>;
  pollAdminDelete: (id: string) => Promise<unknown>;
  pollAdminReorder: (orderedIds: string[]) => Promise<unknown>;
  fetchRecentlyPlayed: (userId: string) => Promise<unknown>;
  fetchDjSet: (opts?: { users?: string[]; limit?: number; excludeUris?: string[] }) => Promise<unknown>;
  fetchOfficePresence: () => Promise<unknown>;
  djAutoplay: (body: unknown) => Promise<unknown>;
  geniusDescription: (trackName: string, artistName: string) => Promise<string | null>;
  geniusArtist: (artistName: string, trackHint?: string) => Promise<unknown>;
  geniusAlbumYear: (albumName: string, artistName: string) => Promise<number | null>;
  geniusArtistAlbums: (artistName: string) => Promise<Array<{ name: string; year: number | null }>>;
  geniusAlbumAbout: (albumName: string, artistName: string) => Promise<unknown>;
  trackEvent: (name: string, properties?: Record<string, string>) => Promise<void>;
  fetchPlaylists: (filter: { owner?: string; member?: string }) => Promise<unknown>;
  fetchPlaylist: (id: string) => Promise<unknown>;
  createPlaylist: (name: string, isPublic: boolean, tracks?: unknown[]) => Promise<unknown>;
  updatePlaylist: (playlistId: string, patch: { name?: string; isPublic?: boolean }) => Promise<unknown>;
  deletePlaylist: (playlistId: string) => Promise<unknown>;
  addTrackToPlaylist: (playlistId: string, track: unknown) => Promise<unknown>;
  removeTrackFromPlaylist: (playlistId: string, uri: string) => Promise<unknown>;
  reorderPlaylistTracks: (playlistId: string, fromIndex: number, toIndex: number) => Promise<unknown>;
  joinPlaylist: (playlistId: string, action: 'join' | 'leave') => Promise<unknown>;
  uploadPlaylistImage: (playlistId: string, data: ArrayBuffer, mimeType: string, userName: string) => Promise<unknown>;
  ensureFavourites: () => Promise<unknown>;
  fetchUsers: (includeSelf?: boolean) => Promise<unknown>;
  fetchUserProfile: (userName: string) => Promise<unknown>;
  uploadProfileImage: (userName: string, data: ArrayBuffer, mimeType: string) => Promise<unknown>;
  getEntraUser: () => Promise<EntraUser | null>;
  entraSignOut: () => Promise<void>;
  entraReLogin: () => Promise<void>;
  onEntraReady: (cb: (user: EntraUser) => void) => Unsubscribe;
  renameUser: (oldName: string, newName: string) => Promise<{ ok?: boolean; error?: string }>;
  submitFeedback: (
    type: 'bug' | 'feature',
    title: string,
    description: string
  ) => Promise<{ url: string } | { error: string }>;
  updateNowPlayingSmtc: (data: {
    title?: string;
    artist?: string;
    album?: string;
    artworkUrl?: string;
  }) => Promise<void>;
  minimizeWindow: () => Promise<void>;
  maximizeWindow: () => Promise<void>;
  closeWindow: () => Promise<void>;
  isWindowMaximized: () => Promise<boolean>;
  onWindowMaximized: (cb: (maximized: boolean) => void) => Unsubscribe;
  onUpdateDownloaded: (cb: (version: string) => void) => Unsubscribe;
  installUpdate: () => Promise<void>;
}

// Buffer early IPC events that may fire before React mounts and registers listeners.
let _authReady = false;
let _authFailed = false;
let _wsReady = false;
let _wsGroups: unknown[] | null = null;
let _attributionMap: AttributionMap | null = null;
let _entraUser: EntraUser | null = null;

ipcRenderer.on('auth:ready', () => {
  _authReady = true;
  _authFailed = false;
});
ipcRenderer.on('auth:expired', () => {
  _authReady = false;
});
ipcRenderer.on('auth:failed', () => {
  _authFailed = true;
});
ipcRenderer.on('ws:ready', () => {
  _wsReady = true;
});
ipcRenderer.on('ws:groups', (_e, groups: unknown[]) => {
  _wsGroups = groups;
});
ipcRenderer.on('attribution:map', (_e, map: AttributionMap) => {
  _attributionMap = map;
});
ipcRenderer.on('auth:entra-ready', (_e, user: EntraUser) => {
  _entraUser = user;
});

contextBridge.exposeInMainWorld('sonos', {
  getVersion: () => ipcRenderer.invoke('app:version'),
  isNewVersion: () => ipcRenderer.invoke('app:isNewVersion'),
  openExternal: (url: string) => ipcRenderer.invoke('app:openExternal', url),
  onAuthReady: (cb: VoidCallback): Unsubscribe => {
    if (_authReady) cb();
    const listener = () => cb();
    ipcRenderer.on('auth:ready', listener);
    return () => ipcRenderer.removeListener('auth:ready', listener);
  },
  onAuthExpired: (cb: VoidCallback): Unsubscribe => {
    const listener = () => cb();
    ipcRenderer.on('auth:expired', listener);
    return () => ipcRenderer.removeListener('auth:expired', listener);
  },
  onAuthFailed: (cb: VoidCallback): Unsubscribe => {
    if (_authFailed) cb();
    const listener = () => cb();
    ipcRenderer.on('auth:failed', listener);
    return () => ipcRenderer.removeListener('auth:failed', listener);
  },
  retrySonosAuth: () => ipcRenderer.invoke('auth:retrySonos'),
  fetch: (request: FetchRequest): Promise<FetchResponse> => ipcRenderer.invoke('api:fetch', request),
  onWsMessage: (cb: (header: unknown, payload: unknown) => void): Unsubscribe => {
    const listener = (_e: unknown, [h, p]: [unknown, unknown]) => cb(h, p);
    ipcRenderer.on('ws:message', listener);
    return () => ipcRenderer.removeListener('ws:message', listener);
  },
  onWsReady: (cb: VoidCallback): Unsubscribe => {
    if (_wsReady) cb();
    const listener = () => cb();
    ipcRenderer.on('ws:ready', listener);
    return () => ipcRenderer.removeListener('ws:ready', listener);
  },
  onWsGroups: (cb: (groups: unknown[]) => void): Unsubscribe => {
    if (_wsGroups !== null) cb(_wsGroups);
    const listener = (_e: unknown, groups: unknown[]) => cb(groups);
    ipcRenderer.on('ws:groups', listener);
    return () => ipcRenderer.removeListener('ws:groups', listener);
  },
  setQueueId: (queueId: string) => ipcRenderer.invoke('queue:setId', queueId),
  loadContent: (payload: Record<string, unknown>) => ipcRenderer.invoke('playback:loadContent', payload),
  playAudioClip: (clip: AudioClipRequest) => ipcRenderer.invoke('audioClip:play', clip),
  fetchImage: (url: string) => ipcRenderer.invoke('image:fetch', url),
  getActiveGroup: () => ipcRenderer.invoke('group:getActive'),
  setGroup: (groupId: string) => ipcRenderer.invoke('group:set', groupId),
  setGroupVolume: (volume: number) => ipcRenderer.invoke('volume:group:set', volume),
  openWsMonitor: () => ipcRenderer.invoke('debug:openWsMonitor'),
  openHttpMonitor: () => ipcRenderer.invoke('debug:openHttpMonitor'),
  openDevTools: () => ipcRenderer.invoke('debug:openDevTools'),
  openMiniPlayer: () => ipcRenderer.invoke('mini:open'),
  closeMiniPlayer: () => ipcRenderer.invoke('mini:close'),
  refreshPlayback: () => ipcRenderer.invoke('playback:refresh'),
  resync: () => ipcRenderer.invoke('ws:resync'),
  setPlayModes: (modes: Record<string, unknown>) => ipcRenderer.invoke('playback:setPlayModes', modes),
  play: () => ipcRenderer.invoke('playback:play'),
  pause: () => ipcRenderer.invoke('playback:pause'),
  skipNext: () => ipcRenderer.invoke('playback:skipNext'),
  skipPrev: () => ipcRenderer.invoke('playback:skipPrev'),
  skipToTrack: (trackNumber: number) => ipcRenderer.invoke('playback:skipToTrack', trackNumber),
  seek: (positionMillis: number) => ipcRenderer.invoke('playback:seek', positionMillis),
  reorderQueue: (fromIndices: number[], toIndex: number, queueLength: number) =>
    ipcRenderer.invoke('queue:reorder', fromIndices, toIndex, queueLength),
  removeFromQueue: (indices: number[]) => ipcRenderer.invoke('queue:remove', indices),
  clearQueue: () => ipcRenderer.invoke('queue:clear'),
  // Attribution / office presence
  getDisplayName: () => ipcRenderer.invoke('config:getDisplayName'),
  setDisplayName: (name) => ipcRenderer.invoke('config:setDisplayName', name),
  getQueueDockedWidth: () => ipcRenderer.invoke('config:getQueueDockedWidth'),
  setQueueDockedWidth: (width: number) => ipcRenderer.invoke('config:setQueueDockedWidth', width),
  publishQueued: (item) => ipcRenderer.invoke('pubsub:publishQueued', item),
  onAttributionMap: (cb: (map: AttributionMap) => void): Unsubscribe => {
    if (_attributionMap !== null) cb(_attributionMap);
    const listener = (_e: unknown, map: AttributionMap) => cb(map);
    ipcRenderer.on('attribution:map', listener);
    return () => ipcRenderer.removeListener('attribution:map', listener);
  },
  refreshAttribution: () => ipcRenderer.invoke('attribution:refresh'),
  fetchStats: (period: string, userId?: string, count?: number) =>
    ipcRenderer.invoke('stats:fetch', period, userId, count),
  fetchDailyGame: (date?: string) => ipcRenderer.invoke('game:fetch', date),
  submitGameScore: (input) => ipcRenderer.invoke('game:submit', input),
  fetchGameLeaderboard: (date?: string) => ipcRenderer.invoke('game:leaderboard', date),
  fetchMusicStats: () => ipcRenderer.invoke('music:stats'),
  fetchWrapped: (year: number) => ipcRenderer.invoke('wrapped:fetch', year),
  reportTrackMeta: (tracks) => ipcRenderer.invoke('music:track-meta', tracks),
  fetchGameDates: (userName: string) => ipcRenderer.invoke('game:dates', userName),
  fetchMyScore: (gameId: string, userName: string) => ipcRenderer.invoke('game:my-score', gameId, userName),
  fetchGameStats: (date?: string) => ipcRenderer.invoke('game:stats', date),
  fetchPolls: () => ipcRenderer.invoke('polls:fetch'),
  answerPoll: (input) => ipcRenderer.invoke('polls:answer', input),
  pollAdminList: () => ipcRenderer.invoke('polls:admin-list'),
  pollAdminCreate: (input) => ipcRenderer.invoke('polls:admin-create', input),
  pollAdminUpdate: (id, input) => ipcRenderer.invoke('polls:admin-update', id, input),
  pollAdminDelete: (id) => ipcRenderer.invoke('polls:admin-delete', id),
  pollAdminReorder: (orderedIds) => ipcRenderer.invoke('polls:admin-reorder', orderedIds),
  onAttributionEvent: (cb: (event: AttributionEvent) => void): Unsubscribe => {
    const listener = (_e: unknown, event: AttributionEvent) => cb(event);
    ipcRenderer.on('attribution:event', listener);
    return () => ipcRenderer.removeListener('attribution:event', listener);
  },
  fetchRecentlyPlayed: (userId: string) => ipcRenderer.invoke('history:recent', userId),
  fetchDjSet: (opts?: { users?: string[]; limit?: number; excludeUris?: string[] }) =>
    ipcRenderer.invoke('dj:fetch', opts ?? {}),
  fetchOfficePresence: () => ipcRenderer.invoke('presence:office'),
  djAutoplay: (body: unknown) => ipcRenderer.invoke('dj:autoplay', body),
  geniusDescription: (trackName: string, artistName: string) =>
    ipcRenderer.invoke('genius:description', trackName, artistName),
  geniusArtist: (artistName: string, trackHint?: string) => ipcRenderer.invoke('genius:artist', artistName, trackHint),
  geniusAlbumYear: (albumName: string, artistName: string) =>
    ipcRenderer.invoke('genius:albumYear', albumName, artistName),
  geniusArtistAlbums: (artistName: string) => ipcRenderer.invoke('genius:artistAlbums', artistName),
  geniusAlbumAbout: (albumName: string, artistName: string) =>
    ipcRenderer.invoke('genius:albumAbout', albumName, artistName),
  trackEvent: (name: string, properties?: Record<string, string>) =>
    ipcRenderer.invoke('telemetry:event', name, properties),
  minimizeWindow: () => ipcRenderer.invoke('win:minimize'),
  maximizeWindow: () => ipcRenderer.invoke('win:maximize'),
  closeWindow: () => ipcRenderer.invoke('win:close'),
  isWindowMaximized: () => ipcRenderer.invoke('win:is-maximized'),
  onWindowMaximized: (cb: (maximized: boolean) => void): Unsubscribe => {
    const listener = (_e: unknown, maximized: boolean) => cb(maximized);
    ipcRenderer.on('win:maximized', listener);
    return () => ipcRenderer.removeListener('win:maximized', listener);
  },
  onUpdateDownloaded: (cb: (version: string) => void): Unsubscribe => {
    const listener = (_e: unknown, version: string) => cb(version);
    ipcRenderer.on('update:downloaded', listener);
    return () => ipcRenderer.removeListener('update:downloaded', listener);
  },
  installUpdate: () => ipcRenderer.invoke('update:install'),
  fetchPlaylists: (filter) => ipcRenderer.invoke('playlist:list', filter),
  fetchPlaylist: (id) => ipcRenderer.invoke('playlist:get', id),
  createPlaylist: (name, isPublic, tracks) => ipcRenderer.invoke('playlist:create', name, isPublic, tracks),
  updatePlaylist: (playlistId, patch) => ipcRenderer.invoke('playlist:update', playlistId, patch),
  deletePlaylist: (playlistId) => ipcRenderer.invoke('playlist:delete', playlistId),
  addTrackToPlaylist: (playlistId, track) => ipcRenderer.invoke('playlist:addTrack', playlistId, track),
  removeTrackFromPlaylist: (playlistId, uri) => ipcRenderer.invoke('playlist:removeTrack', playlistId, uri),
  reorderPlaylistTracks: (playlistId, fromIndex, toIndex) =>
    ipcRenderer.invoke('playlist:reorderTracks', playlistId, fromIndex, toIndex),
  joinPlaylist: (playlistId, action) => ipcRenderer.invoke('playlist:join', playlistId, action),
  uploadPlaylistImage: (playlistId, data, mimeType, userName) =>
    ipcRenderer.invoke('playlist:uploadImage', playlistId, data, mimeType, userName),
  ensureFavourites: () => ipcRenderer.invoke('profile:ensureFavourites'),
  fetchUsers: (includeSelf?: boolean) => ipcRenderer.invoke('users:list', includeSelf),
  fetchUserProfile: (userName) => ipcRenderer.invoke('profile:get', userName),
  uploadProfileImage: (userName, data, mimeType) => ipcRenderer.invoke('profile:uploadImage', userName, data, mimeType),
  getEntraUser: () => ipcRenderer.invoke('auth:getEntraUser'),
  entraSignOut: () => ipcRenderer.invoke('auth:entraSignOut'),
  entraReLogin: () => ipcRenderer.invoke('auth:entraReLogin'),
  onEntraReady: (cb: (user: EntraUser) => void): Unsubscribe => {
    if (_entraUser !== null) cb(_entraUser);
    const listener = (_e: unknown, user: EntraUser) => cb(user);
    ipcRenderer.on('auth:entra-ready', listener);
    return () => ipcRenderer.removeListener('auth:entra-ready', listener);
  },
  renameUser: (oldName: string, newName: string) => ipcRenderer.invoke('profile:rename', oldName, newName),
  submitFeedback: (type, title, description) => ipcRenderer.invoke('feedback:submit', type, title, description),
  updateNowPlayingSmtc: (data) => ipcRenderer.invoke('smtc:update', data),
} satisfies SonosAPI);
