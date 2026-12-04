// Ambient declarations for contextBridge APIs injected by preload.ts

type GeniusDomNode = string | { tag: string; children?: GeniusDomNode[]; attributes?: Record<string, string> };

interface GeniusArtistInfo {
  description: GeniusDomNode | null;
  alternateNames: string[];
  imageUrl: string | null;
  headerImageUrl: string | null;
  instagram: string | null;
  twitter: string | null;
  /** The artist's Genius page. */
  url?: string | null;
}

/** The album's Genius page: its description (null when nobody has written one), release date (ISO, or as Genius shows it) and URL. */
interface GeniusAlbumAbout {
  description: GeniusDomNode | null;
  releaseDate?: string;
  url?: string;
}

interface AttributionEntry {
  user: string;
  timestamp: number;
  trackName: string;
  artist: string;
}

type AttributionMap = Record<string, AttributionEntry>;

interface AttributionEvent {
  type: 'queued';
  eventType?: 'track' | 'album';
  user: string;
  uri: string;
  trackName: string;
  artist: string;
  timestamp: number;
}

interface FetchRequest {
  operationId: import('../lib/sonosApi').OperationId;
  pathParams?: Record<string, string>;
  query?: Record<string, string | undefined>;
  body?: unknown;
  headers?: Record<string, string>;
}

interface FetchResponse<T = unknown> {
  data?: T;
  error?: string;
  etag?: string;
}

type Unsubscribe = () => void;

interface StatsUser {
  userId: string;
  count: number;
}
interface StatsTrack {
  trackName: string;
  artist: string;
  serviceId?: string;
  accountId?: string;
  artistId?: string;
  album?: string;
  albumId?: string;
  imageUrl?: string;
  uri?: string;
  count: number;
}
interface StatsArtist {
  artist: string;
  serviceId?: string;
  accountId?: string;
  artistId?: string;
  imageUrl?: string;
  count: number;
}
interface StatsAlbum {
  album: string;
  albumId?: string;
  artist: string;
  serviceId?: string;
  accountId?: string;
  artistId?: string;
  imageUrl?: string;
  count: number;
}
interface StatsData {
  topUsers: StatsUser[];
  topTracks: StatsTrack[];
  topArtists: StatsArtist[];
  topAlbums: StatsAlbum[];
  totalEvents: number;
  periodStart: number;
  error?: undefined;
}
/** A failed stats call (the IPC catch or a server 500): the error and none of the lists. */
type StatsError = { error: string } & { [K in Exclude<keyof StatsData, 'error'>]?: undefined };
/** Narrow with `stats.error === undefined` (not `!stats.error`, which an empty string defeats) to reach the lists. */
type StatsResult = StatsData | StatsError;

type GameItemCategory = 'track' | 'artist' | 'album';

interface GameItem {
  category: GameItemCategory;
  id: string;
  name: string;
  subtitle: string;
  imageUrl?: string;
  uri?: string;
  /** With `uri`, what a track needs to be queued. Absent on games generated before #100. */
  serviceId?: string;
  accountId?: string;
  count: number;
  topQueuer: string;
  queuerCandidates: string[];
  artistKey?: string;
  albumKey?: string;
}

interface GameQuestion {
  index: number;
  left: GameItem;
  right: GameItem;
  winner: 'left' | 'right';
  carryover?: 'left' | 'right';
  bonusItem?: 'left' | 'right';
}

interface GameDoc {
  id: string;
  status: 'generating' | 'ready';
  generatedAt: number;
  lowData: boolean;
  questions: GameQuestion[];
}

interface GamePending {
  status: 'pending';
  gameId?: string;
}

type GameFetchResult = GameDoc | GamePending | { error: string };

interface GameScoreDoc {
  id: string;
  gameId: string;
  userName: string;
  mainScore: number;
  bonusScore: number;
  total: number;
  completedAt: number;
}

// ── Music stats (server/src/shared/musicStats.ts is the source of truth) ──
interface TrackMetaReport {
  uri: string;
  durationMs?: number;
  explicit?: boolean;
}
interface MusicArtistCount {
  artist: string;
  count: number;
}
interface MusicMonthTaste {
  month: string;
  queues: number;
  topArtists: MusicArtistCount[];
}
interface MusicPersonStats {
  userId: string;
  queues: number;
  trackQueues: number;
  uniqueArtists: number;
  /** Distinct artists as a share of track queues, 0..1. */
  variety: number;
  topArtists: MusicArtistCount[];
  mostRequeued: { trackName: string; artist: string; imageUrl: string | null; count: number } | null;
  airtimeMs: number;
  /** Track queues whose length is known (airtime and average cover only these). */
  timedQueues: number;
  avgLengthMs: number | null;
  explicitPct: number | null;
  tasteByMonth: MusicMonthTaste[];
}
interface MusicDiscoverer {
  artist: string;
  imageUrl: string | null;
  firstBy: string;
  firstAt: number;
  totalQueues: number;
  othersQueues: number;
}
interface MusicTrackLength {
  trackName: string;
  artist: string;
  imageUrl: string | null;
  durationMs: number;
  queues: number;
  firstBy: string;
}
interface MusicStatsResult {
  generatedAt: number;
  totalEvents: number;
  trackEvents: number;
  uniqueTracks: number;
  tracksWithLength: number;
  /** [weekday 0=Mon..6=Sun][hour 0..23] queue counts, London time. */
  busyHours: number[][];
  people: MusicPersonStats[];
  discoverers: MusicDiscoverer[];
  longest: MusicTrackLength[];
  shortest: MusicTrackLength[];
}

// ── TrueTunes Wrapped: mirrors server/src/shared/wrapped.ts (keep in step) ──
interface RankedTrack {
  trackName: string;
  artist: string;
  imageUrl: string | null;
  count: number;
}

interface RankedArtist {
  artist: string;
  imageUrl: string | null;
  count: number;
}

interface RankedAlbum {
  album: string;
  artist: string;
  imageUrl: string | null;
  count: number;
}

interface Introduction {
  artist: string;
  imageUrl: string | null;
  firstBy: string;
  firstAt: number;
  /** Queues of this artist this year by anyone other than firstBy. */
  othersQueues: number;
}

/** A track that can be saved to a playlist or queued: the Sonos ids it was queued with. */
interface WrappedPlaylistTrack {
  uri: string;
  serviceId: string | null;
  accountId: string | null;
  trackName: string;
  artist: string;
  imageUrl: string | null;
  /** Times queued this year (or, for year-in-12, in its month). */
  count: number;
}

type PlaylistId = 'office-top-100' | 'year-in-12' | 'discoveries';

/** A generated playlist offered at the end of Wrapped. Empty playlists are left out. */
interface WrappedPlaylist {
  id: PlaylistId;
  tracks: WrappedPlaylistTrack[];
}

/** Queue actions in one London month; months with none in the data range are included as 0. */
interface MonthCount {
  month: string; // YYYY-MM
  queues: number;
}

/** The year's top 5 artists ranked month by month among all artists (1 = most queued that month). */
interface ArtistRace {
  months: string[]; // YYYY-MM, every month from dataFrom to the cut-off
  artists: { artist: string; imageUrl: string | null; ranks: (number | null)[]; counts: number[] }[];
}

interface MonthTop {
  /** YYYY-MM, London time. Only months with at least one track queue. */
  month: string;
  queues: number;
  topArtist: string | null;
}

/** Fixed rule-based labels; the app owns the copy for each id. */
type OfficeLabelId =
  | 'friday-feeling' // busiest weekday is Friday
  | 'morning-people' // most queues before 12:00
  | 'afternoon-slump' // most queues 14:00-17:00
  | 'creatures-of-habit' // office variety < 0.25
  | 'genre-tourists' // office variety >= 0.5
  | 'steady-groove'; // none of the above
type PersonLabelId =
  | 'loyalist' // variety < 0.3
  | 'explorer' // variety >= 0.6
  | 'all-rounder'; // in between

interface PersonAward {
  userId: string;
  /** Award-specific figure: queue count, London hour, duration ms or percent. */
  value: number;
  track?: RankedTrack | null;
}

interface QueuedleSummary {
  games: number;
  players: number;
  /** Best average total, among players with at least 5 games. */
  champion: { userName: string; avg: number; games: number } | null;
}

interface QuizQuestion {
  track: RankedTrack;
  /** The person who queued this track most this year. */
  answer: string;
  /** Three distinct names including the answer, in a deterministic order. */
  choices: string[];
}

interface OfficeWrapped {
  totalQueues: number;
  uniqueTracks: number;
  uniqueArtists: number;
  queuers: number;
  /** Sum of known lengths over track queues; null when none known. */
  airtimeMs: number | null;
  /** Share of track queues whose length is known, 0..1. */
  airtimeCoverage: number;
  firstSong: { trackName: string; artist: string; imageUrl: string | null; userId: string; timestamp: number } | null;
  topTracks: RankedTrack[]; // top 5
  topArtists: RankedArtist[]; // top 6
  topAlbums: RankedAlbum[]; // top 5
  /** Busiest weekday (0=Mon..6=Sun) and hour (0..23), London time. */
  busiest: { weekday: number; hour: number; queues: number } | null;
  months: MonthTop[];
  introductions: Introduction[]; // top 5 by othersQueues
  label: OfficeLabelId | null;
  awards: {
    earworm: PersonAward | null; // most re-queued track; userId = who queued it most
    earlyBird: PersonAward | null; // lowest median London hour, min 10 queues; value = hour
    nightOwl: PersonAward | null; // highest median London hour, min 10 queues; value = hour
    longestTrack: PersonAward | null; // value = durationMs; userId = first queuer
    shortestTrack: PersonAward | null;
    mostExplicit: PersonAward | null; // value = percent; min 10 flagged track queues
  };
  quiz: QuizQuestion[]; // up to 3, each with a different answer
  queuedle: QueuedleSummary | null;
  /** Queues per month, for the chart over time. */
  queuesByMonth: MonthCount[];
  artistRace: ArtistRace | null;
  playlists: WrappedPlaylist[];
}

interface PersonWrapped {
  userId: string;
  queues: number;
  trackQueues: number;
  /** Share of the office's queues, 0..1. */
  share: number;
  /** 1-based rank by queues among everyone who queued this year. */
  rank: number;
  of: number;
  topTracks: RankedTrack[]; // top 5
  topArtists: RankedArtist[]; // top 6
  mostRequeued: RankedTrack | null; // only when count >= 2
  introductions: Introduction[]; // artists this person introduced, top 5
  variety: number; // distinct artists / track queues, 0..1
  label: PersonLabelId | null;
  months: MonthTop[];
  /** This person's queues per month, aligned with office.queuesByMonth (same months). */
  queuesByMonth: MonthCount[];
  twin: { userId: string; sharedArtists: string[] } | null;
  queuedle: { games: number; avg: number; best: number; bestDate: string; rank: number | null } | null;
}

interface WrappedResult {
  year: number;
  generatedAt: number;
  /** Earliest event in the year, so the app can say "since April". */
  dataFrom: number | null;
  /** The cut-off applied (epoch ms), or null for the whole year. */
  dataTo: number | null;
  office: OfficeWrapped;
  /** Only people with at least minQueues queues in the year. */
  people: PersonWrapped[];
  minQueues: number;
}

interface GameLeaderboardResult {
  gameId: string;
  scores: GameScoreDoc[];
  error?: string;
}

interface GameDateEntry {
  gameId: string;
  status: 'generating' | 'ready';
  userPlayed: boolean;
}

interface GameDatesResult {
  dates?: GameDateEntry[];
  error?: string;
}

interface GameSubmitResult {
  ok?: boolean;
  duplicate?: boolean;
  existing?: GameScoreDoc;
  score?: GameScoreDoc;
  error?: string;
}

interface GameMyScoreResult {
  score?: {
    mainScore: number;
    bonusScore: number;
    // get-my-score does not send total; derive it from main + bonus
    total?: number;
    guesses?: { main: Array<'left' | 'right'>; bonus: string[] };
  };
  error?: string;
}

interface GameQuestionStat {
  questionIndex: number;
  leftPct: number;
  rightPct: number;
  bonusOptions: { name: string; pct: number }[];
}

// Weekly anonymous poll (server: /api/polls*, see server/src/shared/pollService.ts)
interface PollLive {
  id: string;
  question: string;
  choices: string[];
  /** London Monday, YYYY-MM-DD. */
  liveFrom: string;
}

/** Admin view: also says whether the poll is already live (locked). Never carries counts. */
interface PollAdminItem extends PollLive {
  live: boolean;
}

interface PollInputPayload {
  question: string;
  choices: string[];
}

type PollsFetchResult = { polls: PollLive[] } | { error: string };
type PollAnswerResult = { ok: true } | { error: string };
type PollAdminListResult = { polls: PollAdminItem[] } | { error: string };
type PollAdminSaveResult = { poll: PollAdminItem } | { error: string };
type PollAdminOkResult = { ok: true } | { error: string };

interface GameStatsResult {
  gameId?: string;
  totalPlayers: number;
  questions: GameQuestionStat[];
  error?: string;
}

interface RecentTrack {
  trackName: string;
  artist: string;
  serviceId?: string;
  accountId?: string;
  artistId?: string;
  album?: string;
  albumId?: string;
  imageUrl?: string;
  uri?: string;
  lastPlayed: number;
}

interface RecentArtist {
  artist: string;
  serviceId?: string;
  accountId?: string;
  artistId?: string;
  imageUrl?: string;
  lastPlayed: number;
}

interface RecentAlbum {
  album: string;
  artist: string;
  serviceId?: string;
  accountId?: string;
  artistId?: string;
  albumId?: string;
  imageUrl?: string;
  lastPlayed: number;
}

interface RecentlyPlayedData {
  tracks: RecentTrack[];
  artists: RecentArtist[];
  albums: RecentAlbum[];
  availableUsers?: string[];
}

interface DjTrack {
  uri: string;
  trackName: string;
  artist: string;
  serviceId?: string;
  accountId?: string;
  albumId?: string;
  imageUrl?: string;
  /** Group score, 0..1 — higher means less likely to annoy anyone listening. */
  score: number;
  /** Why this track was picked, e.g. "Rich and Alex queue Royal Blood". */
  because: string;
  /** Everyone credited, with their raw all-time queue count for the artist. Absent on older servers. */
  fans?: { user: string; count: number }[];
  /** Everyone in the room who has queued this very track, with their raw count. Absent on older servers. */
  trackFans?: { user: string; count: number }[];
}

/** What the autoplay coordinator decided this round. */
interface AutoplayResult {
  enabled: boolean;
  /** Only the lease holder may act on `enqueue`. */
  leaseHeld: boolean;
  /** The track this client should append to the queue, unattributed. */
  enqueue: DjTrack | null;
  /** The three picks every client previews below the queue. */
  upcoming: DjTrack[];
  /** URI of the filler parked at the tail — user picks go in front of it. */
  fillerUri: string | null;
  error?: string;
}

interface AutoplayRequestBody {
  groupId: string;
  clientId: string;
  queueUris: string[];
  /** Name-based identity per queue entry, index-aligned with queueUris. */
  queueKeys?: string[];
  nowPlayingUri?: string | null;
  nowPlayingKey?: string | null;
  /** Zero-based playhead position — the reliable signal. */
  nowPlayingIndex?: number | null;
  users?: string[];
  setEnabled?: boolean;
}

/** Who Graph says is in the office, and how confident that is. */
interface OfficePresence {
  inOffice: string[];
  /**
   * 'sensed'       — Teams detected them on the office network (trusted)
   * 'rostered'     — their Outlook working pattern claims office today
   * 'availability' — merely online; includes people working from home
   * 'none'         — no presence available; fall back to queue inference
   */
  basis: 'sensed' | 'rostered' | 'availability' | 'none';
  /** How many of `inOffice` Teams detected on the network, rather than rostered. */
  observed: number;
  detail: Array<{ userId: string; availability?: string; workLocationType?: string; source?: string }>;
  error?: string;
}

/** A ranked act, plus what the office has already played by them. */
interface DjArtist {
  artist: string;
  artistId?: string;
  serviceId?: string;
  accountId?: string;
  imageUrl?: string;
  score: number;
  because: string;
  /** Everyone credited, with their raw all-time queue count for the act. Absent on older servers. */
  fans?: { user: string; count: number }[];
  /** "trackName||artist" for each track by this act already in the history. */
  heardTrackKeys: string[];
}

interface DjSetResult {
  tracks: DjTrack[];
  /** Acts to browse for music the office has genuinely never played. */
  artists: DjArtist[];
  /** Listeners the set was built for, after dropping anyone with no history. */
  listeners: string[];
  artistsConsidered: number;
  /** True when the room was inferred from recent activity rather than supplied. */
  inferredListeners: boolean;
  error?: string;
}

/**
 * What the IPC bridge actually hands back. A failed fetch returns `{ error }`
 * alone, so every field is optional here — `useDjSet` fills the gaps once so
 * components never touch a half-shaped object.
 */
type DjSetResponse = Partial<DjSetResult> & { error?: string };

interface EntraUser {
  oid: string;
  name: string;
  email: string;
}

interface UserProfile {
  id: string;
  imageUrl?: string | null;
  updatedAt?: number;
}

interface UserSummary {
  userId: string;
  lastQueued: number;
  imageUrl?: string | null;
}

interface PlaylistTrack {
  uri: string;
  trackName: string;
  artist: string;
  albumName?: string;
  imageUrl?: string | null;
  serviceId: string;
  accountId: string;
  addedBy: string;
  addedAt: number;
}

type PlaylistSeedTrack = Omit<PlaylistTrack, 'addedBy' | 'addedAt'>;

interface PlaylistMeta {
  id: string;
  name: string;
  owner: string;
  isPublic: boolean;
  isFavourites?: boolean;
  memberCount: number;
  trackCount: number;
  updatedAt: number;
  imageUrl?: string | null;
}

interface PlaylistDoc extends PlaylistMeta {
  members: string[];
  tracks: PlaylistTrack[];
  createdAt: number;
  imageUrl?: string | null;
}

interface SonosPreload {
  getVersion: () => Promise<string>;
  isNewVersion: () => Promise<boolean>;
  openExternal: (url: string) => Promise<void>;
  onAuthReady: (cb: VoidCallback) => Unsubscribe;
  onAuthExpired: (cb: VoidCallback) => Unsubscribe;
  onAuthFailed: (cb: VoidCallback) => Unsubscribe;
  retrySonosAuth: () => Promise<void>;
  fetch: (request: FetchRequest) => Promise<FetchResponse>;
  onWsMessage: (cb: (header: unknown, payload: unknown) => void) => Unsubscribe;
  onWsReady: (cb: VoidCallback) => Unsubscribe;
  onWsGroups: (cb: (groups: unknown[]) => void) => Unsubscribe;
  getActiveGroup: () => Promise<string | null>;
  setGroup: (groupId: string) => Promise<{ ok?: boolean; error?: string }>;
  setGroupVolume: (volume: number) => Promise<unknown>;
  setQueueId: (queueId: string) => Promise<void>;
  loadContent: (payload: Record<string, unknown>) => Promise<unknown>;
  /**
   * Speak `text` or play an https `url` over the music on every player in the active group (or `playerIds`).
   * `voice` picks the Azure voice for `text` (`en-GB-…Neural`; default `en-GB-SoniaNeural`).
   */
  playAudioClip: (clip: {
    url?: string;
    text?: string;
    voice?: string;
    volume?: number;
    playerIds?: string[];
  }) => Promise<{ playerId: string; result: unknown }[] | { error: string }>;
  fetchImage: (url: string) => Promise<{ data: string; mimeType: string } | { error: string }>;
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
  openWsMonitor: () => Promise<void>;
  openHttpMonitor: () => Promise<void>;
  openDevTools: () => Promise<void>;
  openMiniPlayer: () => Promise<void>;
  closeMiniPlayer: () => Promise<void>;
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
  fetchRecentlyPlayed: (userId: string) => Promise<RecentlyPlayedData | null>;
  fetchDjSet: (opts?: { users?: string[]; limit?: number; excludeUris?: string[] }) => Promise<DjSetResponse>;
  fetchOfficePresence: () => Promise<OfficePresence>;
  djAutoplay: (body: AutoplayRequestBody) => Promise<AutoplayResult>;
  fetchStats: (period: string, userId?: string, count?: number) => Promise<StatsResult>;
  fetchDailyGame: (date?: string) => Promise<GameFetchResult>;
  submitGameScore: (input: {
    gameId: string;
    userName: string;
    guesses: { main: Array<'left' | 'right'>; bonus: string[] };
  }) => Promise<GameSubmitResult>;
  fetchGameLeaderboard: (date?: string) => Promise<GameLeaderboardResult>;
  fetchMusicStats: () => Promise<MusicStatsResult | { error: string }>;
  fetchWrapped: (year: number) => Promise<WrappedResult | { error: string }>;
  reportTrackMeta: (tracks: TrackMetaReport[]) => Promise<{ saved?: number; error?: string }>;
  fetchGameDates: (userName: string) => Promise<GameDatesResult>;
  fetchMyScore: (gameId: string, userName: string) => Promise<GameMyScoreResult>;
  fetchGameStats: (date?: string) => Promise<GameStatsResult>;
  /** Live, current-year polls (server already filters; client hides the ones answered locally). */
  fetchPolls: () => Promise<PollsFetchResult>;
  /** Anonymous: the payload is exactly { pollId, choice }, nothing else. */
  answerPoll: (input: { pollId: string; choice: number }) => Promise<PollAnswerResult>;
  pollAdminList: () => Promise<PollAdminListResult>;
  pollAdminCreate: (input: PollInputPayload) => Promise<PollAdminSaveResult>;
  pollAdminUpdate: (id: string, input: PollInputPayload) => Promise<PollAdminSaveResult>;
  pollAdminDelete: (id: string) => Promise<PollAdminOkResult>;
  pollAdminReorder: (orderedIds: string[]) => Promise<PollAdminListResult>;
  refreshAttribution: () => Promise<void>;
  onAttributionMap: (cb: (map: AttributionMap) => void) => Unsubscribe;
  onAttributionEvent: (cb: (event: AttributionEvent) => void) => Unsubscribe;
  geniusDescription: (trackName: string, artistName: string) => Promise<GeniusDomNode | null>;
  geniusArtist: (artistName: string, trackHint?: string) => Promise<GeniusArtistInfo | null>;
  geniusAlbumYear: (albumName: string, artistName: string) => Promise<number | null>;
  /** Every album/single Genius lists for the artist, with its release year. [] on any failure. */
  geniusArtistAlbums: (artistName: string) => Promise<Array<{ name: string; year: number | null }>>;
  /** This artist's album on Genius (exact title, else another edition of it). Null when Genius has no such album. */
  geniusAlbumAbout: (albumName: string, artistName: string) => Promise<GeniusAlbumAbout | null>;
  /** Fire-and-forget telemetry event routed through the main process. No-op when App Insights is not configured. */
  trackEvent: (name: string, properties?: Record<string, string>) => Promise<void>;
  minimizeWindow: () => Promise<void>;
  maximizeWindow: () => Promise<void>;
  closeWindow: () => Promise<void>;
  isWindowMaximized: () => Promise<boolean>;
  onWindowMaximized: (cb: (maximized: boolean) => void) => Unsubscribe;
  onUpdateDownloaded: (cb: (version: string) => void) => Unsubscribe;
  installUpdate: () => Promise<void>;
  ensureFavourites: () => Promise<PlaylistDoc>;
  fetchPlaylists: (filter: { owner?: string; member?: string }) => Promise<PlaylistMeta[]>;
  fetchPlaylist: (id: string) => Promise<PlaylistDoc>;
  /** `tracks` seeds the new playlist in one write (at most 200; each needs uri, trackName, serviceId, accountId). */
  createPlaylist: (name: string, isPublic: boolean, tracks?: PlaylistSeedTrack[]) => Promise<PlaylistDoc>;
  updatePlaylist: (playlistId: string, patch: { name?: string; isPublic?: boolean }) => Promise<PlaylistDoc>;
  deletePlaylist: (playlistId: string) => Promise<{ ok?: boolean; error?: string }>;
  addTrackToPlaylist: (playlistId: string, track: PlaylistTrack) => Promise<PlaylistDoc>;
  removeTrackFromPlaylist: (playlistId: string, uri: string) => Promise<PlaylistDoc>;
  reorderPlaylistTracks: (playlistId: string, fromIndex: number, toIndex: number) => Promise<PlaylistDoc>;
  joinPlaylist: (playlistId: string, action: 'join' | 'leave') => Promise<PlaylistMeta>;
  uploadPlaylistImage: (
    playlistId: string,
    data: ArrayBuffer,
    mimeType: string,
    userName: string
  ) => Promise<{ imageUrl: string } | { error: string }>;
  fetchUsers: (includeSelf?: boolean) => Promise<UserSummary[]>;
  fetchUserProfile: (userName: string) => Promise<UserProfile | null>;
  uploadProfileImage: (
    userName: string,
    data: ArrayBuffer,
    mimeType: string
  ) => Promise<{ imageUrl: string } | { error: string }>;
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
}

interface Window {
  sonos: SonosPreload;
}
