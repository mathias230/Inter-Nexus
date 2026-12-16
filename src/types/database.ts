export type UserRole = 'admin' | 'player';
export type AccountStatus = 'pending' | 'approved' | 'rejected';
export type MatchStatus = 'scheduled' | 'live' | 'finished' | 'postponed';
export type LeagueStatus = 'active' | 'completed' | 'upcoming';
export type LineupRole = 'starter' | 'sub';
export type TrophyTier = 'gold' | 'silver' | 'special';
export type MediaType = 'image' | 'video';
export type GalleryCategory = 'matchday' | 'trophies' | 'highlights' | 'squad' | 'club';
export type DisciplinaryStatus = 'ok' | 'watch' | 'sanctioned';
export type NoteVisibility = 'private' | 'public';
export type PlayerNoteType = 'note' | 'warning' | 'absence' | 'inactivity' | 'praise';

export interface Profile {
  id: string;
  email: string | null;
  gamertag: string;
  full_name: string | null;
  role: UserRole;
  status: AccountStatus;
  jersey_number: number | null;
  primary_position: string;
  secondary_position: string | null;
  nationality: string | null;
  preferred_foot: 'Derecho' | 'Izquierdo' | 'Ambidiestro' | null;
  bio: string | null;
  avatar_url: string | null;
  avatar_public_id: string | null;
  is_captain: boolean;
  disciplinary_status?: DisciplinaryStatus;
  disciplinary_visibility?: NoteVisibility;
  created_at: string;
  updated_at: string;
}

export interface PlayerNote {
  id: string;
  player_id: string;
  author_id: string | null;
  match_id: string | null;
  note_type: PlayerNoteType;
  content: string;
  visibility: NoteVisibility;
  is_active: boolean;
  created_at: string;
  author?: Pick<Profile, 'id' | 'gamertag'> | null;
}

export interface ClubSettings {
  id: number;
  club_name: string;
  tagline: string;
  founded_year: number;
  manifesto: string;
  banner_url: string | null;
  updated_at: string;
}

export interface League {
  id: string;
  name: string;
  short_name: string | null;
  season: string;
  division: string | null;
  status: LeagueStatus;
  current_position: number | null;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  points: number;
  logo_url: string | null;
  logo_public_id: string | null;
  description: string | null;
  created_at: string;
}

export interface Match {
  id: string;
  league_id: string | null;
  opponent_name: string;
  opponent_short: string | null;
  opponent_logo_url: string | null;
  opponent_logo_public_id: string | null;
  is_home: boolean;
  scheduled_at: string;
  status: MatchStatus;
  is_locked: boolean;
  interxi_score: number;
  opponent_score: number;
  formation: string;
  venue: string | null;
  possession: number | null;
  team_shots: number | null;
  team_shots_on_target: number | null;
  team_pass_accuracy: number | null;
  team_tackles: number | null;
  team_xg: number | null;
  opponent_possession: number | null;
  opponent_shots: number | null;
  opponent_shots_on_target: number | null;
  opponent_pass_accuracy: number | null;
  opponent_tackles: number | null;
  opponent_xg: number | null;
  highlights_video_url: string | null;
  highlights_public_id: string | null;
  summary: string | null;
  created_at: string;
  updated_at: string;
  league?: League | null;
}

export interface MatchPlayerStat {
  id: string;
  match_id: string;
  player_id: string;
  lineup_role: LineupRole;
  pitch_position: string;
  pitch_x: number;
  pitch_y: number;
  minutes_played: number;
  rating: number | null;
  goals: number;
  assists: number;
  shots: number;
  shots_on_target: number;
  passes_completed: number;
  passes_attempted: number;
  pass_accuracy: number;
  dribbles: number;
  tackles: number;
  interceptions: number;
  saves: number;
  yellow_cards: number;
  red_cards: number;
  is_mvp: boolean;
  evidence_url: string | null;
  evidence_public_id: string | null;
  submitted_by_player: boolean;
  player_updated_at: string | null;
  created_at: string;
  updated_at: string;
  player?: Profile | null;
}

export interface Trophy {
  id: string;
  title: string;
  competition: string;
  season: string;
  awarded_date: string | null;
  description: string | null;
  image_url: string | null;
  image_public_id: string | null;
  tier: TrophyTier;
  created_at: string;
}

export interface ClubHistoryItem {
  id: string;
  era_label: string;
  event_date: string | null;
  title: string;
  description: string;
  highlight_stat: string | null;
  media_url: string | null;
  media_type: MediaType;
  media_public_id: string | null;
  sort_order: number;
  created_at: string;
}

export interface MediaGalleryItem {
  id: string;
  title: string;
  caption: string | null;
  category: GalleryCategory;
  media_type: MediaType;
  url: string;
  thumbnail_url: string | null;
  public_id: string;
  match_id: string | null;
  uploaded_by: string | null;
  featured: boolean;
  created_at: string;
  uploader?: Pick<Profile, 'id' | 'gamertag' | 'avatar_url'> | null;
}

export interface PlayerCareerAggregates {
  matchesPlayed: number;
  avgRating: number;
  totalGoals: number;
  totalAssists: number;
  totalShots: number;
  avgPassAccuracy: number;
  totalDribbles: number;
  totalTackles: number;
  totalInterceptions: number;
  totalSaves: number;
  totalYellowCards: number;
  totalRedCards: number;
  mvpCount: number;
}
