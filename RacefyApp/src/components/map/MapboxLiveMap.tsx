/**
 * MapboxLiveMap - Real-time GPS tracking map optimized for live activities
 * ONLY USED WHEN @rnmapbox/maps IS INSTALLED
 *
 * This component is lazy-loaded and won't cause errors if @rnmapbox/maps is not installed.
 * Shows live route polyline, user location marker, GPS signal indicator, and optional shadow track.
 */

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { routeKey, type RouteSource } from '../../utils/routeKey';
import { routeFeature, settledBoundary } from '../../utils/routeChunks';
import {
  View,
  StyleSheet,
  ActivityIndicator,
  Animated,
  Linking,
  TouchableOpacity,
} from 'react-native';
import * as Location from 'expo-location';
import { logger } from '../../services/logger';
import { useTranslation } from 'react-i18next';
import { useTheme } from '../../hooks/useTheme';
import type { GpsPoint, GeoJSONLineString, ImageVariants } from '../../types/api';
import { borderRadius, fontSize, spacing } from '../../theme';
import { Avatar } from '../ui/Avatar';
import { Text } from '../ui/Text';

// Conditional import - only loads if @rnmapbox/maps is installed
let MapboxGL: any = null;
let MAPBOX_ACCESS_TOKEN: string | null = null;

try {
  MapboxGL = require('@rnmapbox/maps').default;
  MAPBOX_ACCESS_TOKEN = require('../../config/api').MAPBOX_ACCESS_TOKEN;

  // Initialize Mapbox with access token
  if (MAPBOX_ACCESS_TOKEN && MapboxGL) {
    MapboxGL.setAccessToken(MAPBOX_ACCESS_TOKEN);
  }
} catch {
  // @rnmapbox/maps not installed - fallback
  logger.debug('gps', 'Mapbox SDK not available for live map');
}

export interface NearbyRoute {
  id: number;
  /** Origin table — see utils/routeKey */
  source?: RouteSource;
  title: string;
  distance: number;
  elevation_gain: number;
  duration: number;
  sport_type_id: number;
  user: {
    id: number;
    name: string;
    username: string;
    avatar: string;
  };
  stats: {
    likes_count: number;
    boosts_count: number;
  };
  track_data: GeoJSONLineString;
  distance_from_user: number;
  created_at: string;
}

/** Map style options for Mapbox */
export type MapStyleType = 'outdoors' | 'streets' | 'satellite';

interface MapboxLiveMapProps {
  livePoints: GpsPoint[];
  /** Version counter for livePoints — triggers useMemo recompute without array reference change */
  livePointsVersion?: number;
  currentPosition: {
    lat: number;
    lng: number;
  } | null;
  height?: number;
  gpsSignalQuality: 'good' | 'weak' | 'lost' | 'disabled';
  onMapReady?: () => void;
  followUser?: boolean;

  // Map style (outdoors/streets/satellite)
  mapStyle?: MapStyleType;

  // Shadow track feature
  nearbyRoutes?: NearbyRoute[];
  shadowTrack?: GeoJSONLineString | null;
  /** routeKey() of the selected route (ids collide across sources) */
  selectedRouteKey?: string | null;
  onRouteSelect?: (route: NearbyRoute) => void;
  onFollowUserChanged?: (following: boolean) => void;

  // Planned route (for live navigation)
  plannedRoute?: GeoJSONLineString | null;

  /**
   * Spectator view: draw the athlete as their avatar instead of the position
   * dot. The recording screen leaves this unset — you know who you are.
   */
  athlete?: {
    avatar?: string | null;
    avatar_variants?: ImageVariants | null;
    name?: string;
  } | null;
}

/**
 * MapboxLiveMap - Real-time GPS tracking map
 * Shows live route, user location, GPS signal indicator, and optional shadow track
 */
function MapboxLiveMapBase({
  livePoints,
  livePointsVersion,
  currentPosition,
  height,
  gpsSignalQuality,
  onMapReady,
  followUser = true,
  mapStyle: mapStyleProp = 'outdoors',
  nearbyRoutes,
  shadowTrack,
  selectedRouteKey,
  onRouteSelect,
  onFollowUserChanged,
  plannedRoute,
  athlete = null,
}: MapboxLiveMapProps) {
  const { colors, isDark } = useTheme();
  const { t } = useTranslation();
  const cameraRef = useRef<any>(null);
  const mapReadyRef = useRef(false);
  const [isLoading, setIsLoading] = useState(true);
  const [previewLocation, setPreviewLocation] = useState<{ lat: number; lng: number } | null>(null);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  const [isFollowing, setIsFollowing] = useState(followUser);
  const prevFollowUserRef = useRef(followUser);

  const mapboxAvailable = !!MapboxGL && !!MAPBOX_ACCESS_TOKEN;

  // Sync isFollowing when parent explicitly changes followUser (e.g. re-center button)
  useEffect(() => {
    if (followUser !== prevFollowUserRef.current) {
      prevFollowUserRef.current = followUser;
      setIsFollowing(followUser);
      // Imperatively fly to current position so camera moves even if coordinates haven't changed
      if (followUser && displayPosition && cameraRef.current) {
        cameraRef.current.setCamera({
          centerCoordinate: [displayPosition.lng, displayPosition.lat],
          zoomLevel: 15,
          animationDuration: 600,
          animationMode: 'easeTo',
        });
      }
    }
    // displayPosition intentionally excluded — we only want this to fire when followUser flips
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [followUser]);

  // Handle user interaction with the map (pan/zoom) — stop following
  const handleUserInteraction = useCallback(() => {
    if (isFollowing) {
      setIsFollowing(false);
      onFollowUserChanged?.(false);
    }
  }, [isFollowing, onFollowUserChanged]);

  // Preview position for the idle map. Retried while there is none: the permission
  // is granted or refused outside this component (the parent's prompt, system
  // settings) and the first read after that often fails. Never prompts.
  const [locationDenied, setLocationDenied] = useState(false);
  const waiting = !currentPosition && !previewLocation;
  // `athlete` is a new object on every parent render, so depend on the flag.
  const isSpectator = !!athlete;

  useEffect(() => {
    if (!mapboxAvailable || !waiting) return;
    let alive = true;
    let busy = false;
    const attempt = async () => {
      if (busy) return;
      busy = true;
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (!alive) return;
        // A spectator waits for the athlete's position, so no message about their own.
        setLocationDenied(!isSpectator && status === 'denied');
        if (status !== 'granted') return;
        const loc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
          // With location services off this would open the system dialog on every
          // retry. Asking is left to the parent, which does it once.
          mayShowUserSettingsDialog: false,
        });
        if (!alive) return;
        setPreviewLocation({ lat: loc.coords.latitude, lng: loc.coords.longitude });
        logger.debug('gps', 'Preview location acquired', {
          lat: loc.coords.latitude,
          lng: loc.coords.longitude,
        });
      } catch (error) {
        logger.debug('gps', 'Failed to get preview location', { error });
      } finally {
        busy = false;
      }
    };
    attempt();
    const timer = setInterval(attempt, 2000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [mapboxAvailable, waiting, isSpectator]);

  // Use preview location if tracking hasn't started, otherwise use live position
  const displayPosition = currentPosition || previewLocation;

  // Route geometry in two sources (see utils/routeChunks): the settled part changes
  // every ROUTE_SETTLE_EVERY points, the tail on every point — so a new point crosses
  // the bridge with at most a few hundred coordinates, not the whole session.
  // livePoints is the same (append-only) array between points; livePointsVersion is
  // what changes, so it is the dependency instead of an O(n) array copy.
  const settledEnd = settledBoundary(livePoints.length);
  const settledRouteGeoJSON = useMemo(
    () => (settledEnd > 0 ? routeFeature(livePoints, 0, settledEnd) : null),
    [livePoints, settledEnd],
  );
  const tailRouteGeoJSON = useMemo(
    () => routeFeature(livePoints, settledEnd, livePoints.length - 1),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [livePoints, settledEnd, livePointsVersion],
  );

  // Note: Map load analytics tracked by parent when activityId is available
  // No trackMapLoad(0) call here - activityId 0 is invalid and API rejects it

  // Validate nearby routes have proper track_data
  const validNearbyRoutes = useMemo(() => {
    if (!nearbyRoutes) return [];
    return nearbyRoutes.filter(
      (route) =>
        route?.track_data &&
        route.track_data.type === 'LineString' &&
        Array.isArray(route.track_data.coordinates) &&
        route.track_data.coordinates.length >= 2,
    );
  }, [nearbyRoutes]);

  // Validate shadow track
  const validShadowTrack = useMemo(() => {
    if (!shadowTrack) return null;
    if (shadowTrack.type !== 'LineString') return null;
    if (!Array.isArray(shadowTrack.coordinates)) return null;
    if (shadowTrack.coordinates.length < 2) return null;
    return shadowTrack;
  }, [shadowTrack]);

  // If MapboxGL is not available, return null (after all hooks)
  if (!mapboxAvailable) {
    return null;
  }

  // Handle map ready callback
  const onMapReadyInternal = () => {
    logger.debug('gps', 'Live map finished loading');
    mapReadyRef.current = true;

    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start(() => {
      setIsLoading(false);
    });

    onMapReady?.();
  };

  // Select map style URL based on prop and theme
  const getStyleURL = (): string => {
    if (mapStyleProp === 'satellite') {
      return MapboxGL.StyleURL?.Satellite || 'mapbox://styles/mapbox/satellite-v9';
    }
    if (mapStyleProp === 'streets') {
      return isDark
        ? 'mapbox://styles/mapbox/navigation-night-v1'
        : MapboxGL.StyleURL?.Street || 'mapbox://styles/mapbox/streets-v12';
    }
    // outdoors (default)
    return isDark
      ? 'mapbox://styles/mapbox/dark-v11'
      : MapboxGL.StyleURL?.Outdoors || 'mapbox://styles/mapbox/outdoors-v12';
  };

  const mapStyleURL = getStyleURL();

  // GPS signal indicator color
  const getSignalColor = (): string => {
    switch (gpsSignalQuality) {
      case 'good':
        return '#22c55e';
      case 'weak':
        return '#eab308';
      case 'lost':
        return '#ef4444';
      case 'disabled':
        return '#9ca3af';
      default:
        return colors.primary;
    }
  };

  const signalColor = getSignalColor();

  // Theme-aware colors
  const routeColor = isDark ? '#34d399' : colors.primary;
  // Settled part and live tail are drawn identically, so they read as one line.
  const routeLineStyle = {
    lineColor: routeColor || '#10b981',
    lineWidth: 4,
    lineCap: 'round' as const,
    lineJoin: 'round' as const,
    lineOpacity: 1,
  };
  const shadowTrackBorderColor = isDark ? '#1E3A8A' : '#1E40AF';
  const shadowTrackMainColor = isDark ? '#60A5FA' : '#3B82F6';

  // Show loading state while waiting for location
  if (!displayPosition) {
    return (
      <View
        style={[
          styles.container,
          height ? { height } : { flex: 1 },
          { backgroundColor: colors.cardBackground },
        ]}
      >
        {/* Full screen, the recording sheet covers the lower half: keep the message above it. */}
        <View style={[styles.loadingOverlay, !height && styles.loadingAboveSheet]}>
          {locationDenied ? (
            <>
              <Text style={[styles.loadingText, { color: colors.textPrimary }]}>
                {t('permissions.settings.locationTitle')}
              </Text>
              <Text style={[styles.deniedMessage, { color: colors.textMuted }]}>
                {t('permissions.settings.locationMessage')}
              </Text>
              <TouchableOpacity
                style={[styles.deniedButton, { borderColor: colors.primary }]}
                onPress={() => Linking.openSettings()}
                accessibilityRole="button"
              >
                <Text style={[styles.deniedButtonText, { color: colors.primary }]}>
                  {t('permissions.settings.open')}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadingText, { color: colors.textMuted }]}>
                {t('recording.fetchingLocation')}
              </Text>
            </>
          )}
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        height ? { height } : { flex: 1 },
        { backgroundColor: colors.cardBackground },
      ]}
    >
      <MapboxGL.MapView
        key={`mapbox-live-${isDark ? 'dark' : 'light'}-${mapStyleProp}`}
        style={styles.map}
        styleURL={mapStyleURL}
        logoEnabled={false}
        attributionEnabled={false}
        compassEnabled={false}
        // Mapbox draws it in feet by default, whatever the app's units are.
        scaleBarEnabled={false}
        onDidFinishLoadingMap={onMapReadyInternal}
        onTouchStart={handleUserInteraction}
      >
        {/* Camera follows user position — stops when user pans/zooms */}
        <MapboxGL.Camera
          ref={cameraRef}
          centerCoordinate={isFollowing ? [displayPosition.lng, displayPosition.lat] : undefined}
          zoomLevel={isFollowing ? 15 : undefined}
          animationMode={isFollowing ? 'easeTo' : 'none'}
          animationDuration={isFollowing ? 500 : 0}
        />

        {/* All nearby routes as gray base layer */}
        {validNearbyRoutes.map((route) => {
          const unselectedColor = isDark ? '#9CA3AF' : '#6B7280';
          return (
            <MapboxGL.ShapeSource
              key={`nearby-base-${routeKey(route)}`}
              id={`nearby-base-${routeKey(route)}`}
              // A route you can see is a route you can pick. Without this the
              // drawn lines were decoration and selection only worked from the
              // list. The hitbox is generous — a 2.5 px line is not a tap target.
              onPress={onRouteSelect ? () => onRouteSelect(route) : undefined}
              hitbox={{ width: 24, height: 24 }}
              shape={{
                type: 'Feature',
                properties: {},
                geometry: {
                  type: 'LineString',
                  coordinates: route.track_data.coordinates,
                },
              }}
            >
              <MapboxGL.LineLayer
                id={`nearby-base-line-${routeKey(route)}`}
                style={{
                  lineColor: unselectedColor,
                  lineWidth: 2.5,
                  lineOpacity: 0.6,
                  lineCap: 'round',
                  lineJoin: 'round',
                }}
              />
            </MapboxGL.ShapeSource>
          );
        })}

        {/* Selected route overlay (blue with border) - rendered on top */}
        {selectedRouteKey &&
          validNearbyRoutes.find((r) => routeKey(r) === selectedRouteKey) &&
          (() => {
            const selected = validNearbyRoutes.find((r) => routeKey(r) === selectedRouteKey)!;
            return (
              <MapboxGL.ShapeSource
                id="selected-route-overlay"
                shape={{
                  type: 'Feature',
                  properties: {},
                  geometry: {
                    type: 'LineString',
                    coordinates: selected.track_data.coordinates,
                  },
                }}
              >
                <MapboxGL.LineLayer
                  id="selected-route-border"
                  style={{
                    lineColor: shadowTrackBorderColor,
                    lineWidth: 8,
                    lineOpacity: 0.6,
                    lineCap: 'round',
                    lineJoin: 'round',
                  }}
                />
                <MapboxGL.LineLayer
                  id="selected-route-line"
                  style={{
                    lineColor: shadowTrackMainColor,
                    lineWidth: 5,
                    lineOpacity: 1,
                    lineCap: 'round',
                    lineJoin: 'round',
                  }}
                />
              </MapboxGL.ShapeSource>
            );
          })()}

        {/* Planned route polyline (for live navigation) */}
        {plannedRoute && plannedRoute.coordinates.length > 1 && (
          <MapboxGL.ShapeSource
            id="planned-route"
            shape={{
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: plannedRoute.coordinates,
              },
            }}
          >
            <MapboxGL.LineLayer
              id="planned-route-border"
              style={{
                lineColor: isDark ? '#1e40af' : '#1e3a8a',
                lineWidth: 8,
                lineOpacity: 0.4,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <MapboxGL.LineLayer
              id="planned-route-line"
              style={{
                lineColor: isDark ? '#60a5fa' : '#3b82f6',
                lineWidth: 5,
                lineOpacity: 0.8,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          </MapboxGL.ShapeSource>
        )}

        {/* Shadow track polyline with border (recording/paused state only) */}
        {validShadowTrack && livePoints.length > 0 && (
          <MapboxGL.ShapeSource
            id="shadow-track"
            shape={{
              type: 'Feature',
              properties: {},
              geometry: {
                type: 'LineString',
                coordinates: validShadowTrack.coordinates,
              },
            }}
          >
            {/* Border/outline layer */}
            <MapboxGL.LineLayer
              id="shadow-border"
              style={{
                lineColor: shadowTrackBorderColor,
                lineWidth: 8,
                lineOpacity: 0.4,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            {/* Main shadow track line (dashed) */}
            <MapboxGL.LineLayer
              id="shadow-line"
              style={{
                lineColor: shadowTrackMainColor,
                lineWidth: 5,
                lineOpacity: 0.7,
                lineDasharray: [3, 2],
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          </MapboxGL.ShapeSource>
        )}

        {/* Live route polyline (only show when we have 2+ points) */}
        {settledRouteGeoJSON && (
          <MapboxGL.ShapeSource id="liveRoute" shape={settledRouteGeoJSON}>
            <MapboxGL.LineLayer id="liveRouteLine" style={routeLineStyle} />
          </MapboxGL.ShapeSource>
        )}
        {tailRouteGeoJSON && (
          <MapboxGL.ShapeSource id="liveRouteTail" shape={tailRouteGeoJSON}>
            <MapboxGL.LineLayer id="liveRouteTailLine" style={routeLineStyle} />
          </MapboxGL.ShapeSource>
        )}

        {/* GPS signal ring - separate ShapeSource to avoid bridge issues with multiple CircleLayers */}
        <MapboxGL.ShapeSource
          id="gpsSignalSource"
          shape={{
            type: 'Feature',
            geometry: {
              type: 'Point',
              coordinates: [displayPosition.lng, displayPosition.lat],
            },
            properties: {},
          }}
        >
          <MapboxGL.CircleLayer
            id="gpsSignalRing"
            style={{
              circleRadius: 18,
              circleColor: signalColor || '#22c55e',
              circleOpacity: 0.25,
            }}
          />
        </MapboxGL.ShapeSource>

        {/* Position marker. A spectator sees the athlete's face (MarkerView —
            a native view pinned to the coordinate, so it can hold an <Image>);
            the athlete's own recording screen keeps the plain dot. The signal
            ring above stays under both. */}
        {athlete && MapboxGL.MarkerView ? (
          <MapboxGL.MarkerView
            id="athleteAvatar"
            coordinate={[displayPosition.lng, displayPosition.lat]}
            anchor={{ x: 0.5, y: 0.5 }}
            allowOverlap
          >
            <View
              style={[
                styles.athleteAvatar,
                { borderColor: signalColor || colors.primary || '#10b981' },
              ]}
              accessible
              accessibilityLabel={athlete.name}
            >
              <Avatar
                uri={athlete.avatar}
                variants={athlete.avatar_variants}
                name={athlete.name || '?'}
                size="sm"
              />
            </View>
          </MapboxGL.MarkerView>
        ) : (
          <MapboxGL.ShapeSource
            id="userLocation"
            shape={{
              type: 'Feature',
              geometry: {
                type: 'Point',
                coordinates: [displayPosition.lng, displayPosition.lat],
              },
              properties: {},
            }}
          >
            <MapboxGL.CircleLayer
              id="userCircle"
              style={{
                circleRadius: 10,
                circleColor: colors.primary || '#10b981',
                circleStrokeWidth: 3,
                circleStrokeColor: '#ffffff',
              }}
            />
          </MapboxGL.ShapeSource>
        )}
      </MapboxGL.MapView>

      {/* Loading overlay with spinner */}
      {isLoading && (
        <Animated.View
          style={[
            styles.loadingOverlay,
            { backgroundColor: colors.cardBackground, opacity: fadeAnim },
          ]}
        >
          <ActivityIndicator size="large" color={colors.primary} />
        </Animated.View>
      )}
    </View>
  );
}

// Memoized: the recording screen re-renders every second (duration), but the map only
// needs to when a point arrives (livePointsVersion) or the position/style/route changes.
export const MapboxLiveMap = React.memo(MapboxLiveMapBase);

const styles = StyleSheet.create({
  athleteAvatar: {
    borderWidth: 3,
    borderRadius: 999,
    backgroundColor: '#ffffff',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 4,
  },
  container: {
    width: '100%',
    overflow: 'hidden',
  },
  map: {
    flex: 1,
  },
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingAboveSheet: {
    paddingBottom: '45%',
  },
  loadingText: {
    marginTop: 12,
    fontSize: fontSize.md,
  },
  deniedMessage: {
    marginTop: spacing.xs,
    // Clear of the map controls on the right.
    paddingHorizontal: spacing.xl * 2,
    textAlign: 'center',
    fontSize: fontSize.sm,
  },
  deniedButton: {
    marginTop: spacing.md,
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
  },
  deniedButtonText: {
    fontSize: fontSize.md,
    fontWeight: '600',
  },
});
