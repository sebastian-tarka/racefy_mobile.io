export interface RaceDistance {
  id: number;
  name: string | null;
  distance_m: number | null;
  elevation_gain_m: number | null;
}

/** The viewer's relation to one edition. `completed` is set by the server, never by the client. */
export type RaceViewerStatus = 'interested' | 'registered' | 'completed';

export interface RaceEdition {
  id: number;
  starts_at: string | null;
  /** IANA zone of the venue: the race day is the local one, not the device's. */
  timezone: string | null;
  status: 'scheduled' | 'cancelled' | 'completed';
  registration_closes_at?: string | null;
  /** Redirects through the API, which counts the click and applies the affiliate link. */
  registration_go_url: string | null;
  website_go_url: string | null;
  distances?: RaceDistance[];
  viewer?: { status: RaceViewerStatus; race_distance_id: number | null } | null;
}

/** A race from the public calendar — an outside event, not a Racefy `Event`. */
export interface Race {
  id: number;
  slug: string;
  name: string;
  city: string | null;
  country_code: string | null;
  sport_type: { id: number; name: string; slug: string } | null;
  editions?: RaceEdition[];
}
