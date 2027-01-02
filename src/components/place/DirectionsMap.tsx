import {
  Camera,
  GeoJSONSource,
  Layer,
  Map as MapLibreMap,
  Marker,
  type CameraRef,
} from "@maplibre/maplibre-react-native";
import * as Location from "expo-location";
import {
  ArrowLeft,
  Bike,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CornerDownLeft,
  CornerDownRight,
  CornerUpLeft,
  CornerUpRight,
  Footprints,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  RotateCcw,
  Route,
  Car,
  X,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useAppTheme } from "@/hooks/use-theme";

const BRAND_BLUE = "#1D4ED8";

type TravelMode = "driving" | "walking" | "cycling";

interface DirectionsMapProps {
  destinationLat: number;
  destinationLng: number;
  destinationName: string;
  visible: boolean;
  onClose: () => void;
}

interface UserLocation {
  latitude: number;
  longitude: number;
  heading: number | null;
  speedMps: number | null;
}

interface RouteStep {
  id: string;
  instruction: string;
  maneuverType: string;
  modifier?: string;
  roadName?: string;
  distance: number;
  duration: number;
  location: [number, number]; // [lng, lat]
}

interface RouteData {
  coordinates: [number, number][];
  distance: number;
  duration: number;
  steps: RouteStep[];
  mode: TravelMode;
  usedFallback?: boolean;
}

const TRAVEL_MODES: {
  key: TravelMode;
  label: string;
  osrmProfile: string;
  icon: typeof Car;
}[] = [
  { key: "driving", label: "Drive", osrmProfile: "driving", icon: Car },
  { key: "walking", label: "Walk", osrmProfile: "walking", icon: Footprints },
  { key: "cycling", label: "Bike", osrmProfile: "cycling", icon: Bike },
];

const formatDistance = (meters: number) => {
  if (!Number.isFinite(meters) || meters < 0) return "0 m";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
};

const formatDuration = (seconds: number) => {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  return remaining === 0 ? `${hours} hr` : `${hours} hr ${remaining} min`;
};

const formatArrivalClock = (durationSeconds: number) => {
  const arrival = new Date(Date.now() + Math.max(0, durationSeconds) * 1000);
  return arrival.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
};

const getDistanceMeters = (
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
) => {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const buildInstruction = (
  type: string,
  modifier?: string,
  roadName?: string,
) => {
  const road = roadName?.trim() ? ` onto ${roadName.trim()}` : "";
  const onRoad = roadName?.trim() ? ` on ${roadName.trim()}` : "";

  switch (type) {
    case "depart":
      return `Head${modifier ? ` ${modifier}` : ""}${road}`;
    case "arrive":
      return "Arrive at destination";
    case "roundabout":
    case "rotary":
      return `Enter roundabout${road}`;
    case "turn":
      if (modifier === "left") return `Turn left${road}`;
      if (modifier === "right") return `Turn right${road}`;
      if (modifier === "sharp left") return `Sharp left${road}`;
      if (modifier === "sharp right") return `Sharp right${road}`;
      if (modifier === "slight left") return `Slight left${road}`;
      if (modifier === "slight right") return `Slight right${road}`;
      return `Turn${road}`;
    case "fork":
      return `Keep ${modifier ?? "straight"}${road}`;
    case "merge":
      return `Merge${modifier ? ` ${modifier}` : ""}${road}`;
    case "ramp":
      return `Take ramp${modifier ? ` ${modifier}` : ""}${road}`;
    case "uturn":
      return `Make a U-turn${onRoad}`;
    case "continue":
    case "new name":
    default:
      if (modifier === "left") return `Keep left${onRoad}`;
      if (modifier === "right") return `Keep right${onRoad}`;
      return `Continue${onRoad}`;
  }
};

const ManeuverIcon = ({
  type,
  modifier,
  size = 22,
  color,
}: {
  type: string;
  modifier?: string;
  size?: number;
  color: string;
}) => {
  if (type === "arrive") {
    return <MapPin size={size} strokeWidth={2.3} color={color} />;
  }
  if (type === "uturn") {
    return <RotateCcw size={size} strokeWidth={2.2} color={color} />;
  }
  if (modifier?.includes("left")) {
    return modifier.includes("slight") ? (
      <CornerUpLeft size={size} strokeWidth={2.2} color={color} />
    ) : (
      <CornerDownLeft size={size} strokeWidth={2.2} color={color} />
    );
  }
  if (modifier?.includes("right")) {
    return modifier.includes("slight") ? (
      <CornerUpRight size={size} strokeWidth={2.2} color={color} />
    ) : (
      <CornerDownRight size={size} strokeWidth={2.2} color={color} />
    );
  }
  return <Navigation size={size} strokeWidth={2.2} color={color} />;
};

export default function DirectionsMap({
  destinationLat,
  destinationLng,
  destinationName,
  visible,
  onClose,
}: DirectionsMapProps) {
  const { colors, isDark } = useAppTheme();
  const insets = useSafeAreaInsets();

  const [travelMode, setTravelMode] = useState<TravelMode>("driving");
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [route, setRoute] = useState<RouteData | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [routeError, setRouteError] = useState(false);

  const [navigationStarted, setNavigationStarted] = useState(false);
  const [followUser, setFollowUser] = useState(true);
  const [overviewMode, setOverviewMode] = useState(false);
  const [stepsExpanded, setStepsExpanded] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const cameraRef = useRef<CameraRef>(null);
  const locationSubscription = useRef<Location.LocationSubscription | null>(
    null,
  );
  const hasFittedPreviewRef = useRef(false);

  const accentBg = isDark ? "#FFFFFF" : BRAND_BLUE;
  const accentFg = isDark ? "#0A0A0A" : "#FFFFFF";

  const fitRouteOverview = useCallback(
    (origin?: UserLocation | null, coords?: [number, number][]) => {
      const cam = cameraRef.current as any;
      if (!cam) return;

      const points: [number, number][] = [
        [destinationLng, destinationLat],
        ...(origin
          ? [[origin.longitude, origin.latitude] as [number, number]]
          : []),
        ...(coords && coords.length > 0
          ? [coords[Math.floor(coords.length / 2)]]
          : []),
      ];

      if (points.length < 2) {
        cam.flyTo?.({
          center: [destinationLng, destinationLat],
          zoom: 14,
          duration: 600,
        });
        return;
      }

      let minLng = points[0][0];
      let maxLng = points[0][0];
      let minLat = points[0][1];
      let maxLat = points[0][1];

      for (const [lng, lat] of points) {
        if (lng < minLng) minLng = lng;
        if (lng > maxLng) maxLng = lng;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      }

      if (typeof cam.fitBounds === "function") {
        cam.fitBounds(
          [minLng, minLat],
          [maxLng, maxLat],
          [140, 64, 280, 64],
          650,
        );
      } else {
        cam.flyTo?.({
          center: [(minLng + maxLng) / 2, (minLat + maxLat) / 2],
          zoom: 12,
          duration: 650,
        });
      }
    },
    [destinationLat, destinationLng],
  );

  const focusNavigationCamera = useCallback(
    (loc: UserLocation, duration = 650) => {
      const cam = cameraRef.current as any;
      if (!cam?.flyTo) return;
      cam.flyTo({
        center: [loc.longitude, loc.latitude],
        zoom: 16.5,
        pitch: 52,
        bearing: loc.heading ?? 0,
        duration,
      });
    },
    [],
  );

  const fetchOsrmRoute = async (
    profile: string,
    startLat: number,
    startLng: number,
    endLat: number,
    endLng: number,
  ) => {
    const url =
      `https://router.project-osrm.org/route/v1/${profile}/` +
      `${startLng},${startLat};${endLng},${endLat}` +
      `?overview=full&geometries=geojson&steps=true`;

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Routing failed (${response.status})`);
    }
    return response.json();
  };

  const calculateRoute = useCallback(
    async (
      startLat: number,
      startLng: number,
      endLat: number,
      endLng: number,
      mode: TravelMode,
    ) => {
      try {
        setLoadingRoute(true);
        setRouteError(false);

        if (
          [startLat, startLng, endLat, endLng].some((v) => !Number.isFinite(v))
        ) {
          setRoute(null);
          setRouteError(true);
          return;
        }

        const modeConfig =
          TRAVEL_MODES.find((m) => m.key === mode) ?? TRAVEL_MODES[0];

        let data: any;
        let usedFallback = false;

        try {
          data = await fetchOsrmRoute(
            modeConfig.osrmProfile,
            startLat,
            startLng,
            endLat,
            endLng,
          );
          if (data?.code !== "Ok" || !data?.routes?.length) {
            throw new Error("Profile unsupported");
          }
        } catch {
          if (mode !== "driving") {
            data = await fetchOsrmRoute(
              "driving",
              startLat,
              startLng,
              endLat,
              endLng,
            );
            usedFallback = true;
          } else {
            throw new Error("Driving route unavailable");
          }
        }

        if (
          data?.code !== "Ok" ||
          !Array.isArray(data?.routes) ||
          !data.routes.length
        ) {
          setRoute(null);
          setRouteError(true);
          return;
        }

        const selectedRoute = data.routes[0];
        const rawCoords = selectedRoute.geometry?.coordinates;
        if (!Array.isArray(rawCoords) || rawCoords.length < 2) {
          setRoute(null);
          setRouteError(true);
          return;
        }

        const validCoords = rawCoords.filter((pt: unknown) => {
          if (!Array.isArray(pt)) return false;
          const [lng, lat] = pt;
          return (
            typeof lng === "number" &&
            typeof lat === "number" &&
            Number.isFinite(lng) &&
            Number.isFinite(lat) &&
            lng >= -180 &&
            lng <= 180 &&
            lat >= -90 &&
            lat <= 90
          );
        }) as [number, number][];

        if (validCoords.length < 2) {
          setRoute(null);
          setRouteError(true);
          return;
        }

        const rawSteps: any[] = selectedRoute.legs?.[0]?.steps ?? [];
        const parsedSteps: RouteStep[] = rawSteps.map((s, idx) => {
          const maneuver = s.maneuver ?? {};
          const type = String(maneuver.type ?? "continue");
          const modifier = maneuver.modifier as string | undefined;
          const roadName = typeof s.name === "string" ? s.name : "";
          const loc: [number, number] = Array.isArray(maneuver.location)
            ? [Number(maneuver.location[0]), Number(maneuver.location[1])]
            : [endLng, endLat];

          return {
            id: `${idx}-${type}-${loc[0].toFixed(4)}`,
            instruction: buildInstruction(type, modifier, roadName),
            maneuverType: type,
            modifier,
            roadName,
            distance: Number(s.distance ?? 0),
            duration: Number(s.duration ?? 0),
            location: loc,
          };
        });

        const builtRoute: RouteData = {
          coordinates: validCoords,
          distance: Number(selectedRoute.distance ?? 0),
          duration: Number(selectedRoute.duration ?? 0),
          steps: parsedSteps,
          mode,
          usedFallback,
        };

        setRoute(builtRoute);
        setActiveStepIndex(0);
        setRouteError(false);

        if (!navigationStarted && !hasFittedPreviewRef.current) {
          hasFittedPreviewRef.current = true;
          setTimeout(() => {
            fitRouteOverview(
              {
                latitude: startLat,
                longitude: startLng,
                heading: null,
                speedMps: null,
              },
              validCoords,
            );
          }, 180);
        }
      } catch (err) {
        console.log("Route calculation error:", err);
        setRouteError(true);
      } finally {
        setLoadingRoute(false);
      }
    },
    [fitRouteOverview, navigationStarted],
  );

  const startLocationTracking = useCallback(async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setLoadingRoute(false);
        setRouteError(true);
        return;
      }

      const current = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const initial: UserLocation = {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
        heading:
          typeof current.coords.heading === "number" &&
          current.coords.heading >= 0
            ? current.coords.heading
            : null,
        speedMps:
          typeof current.coords.speed === "number" && current.coords.speed >= 0
            ? current.coords.speed
            : null,
      };

      setUserLocation(initial);

      locationSubscription.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 10,
          timeInterval: 2500,
        },
        (updated) => {
          setUserLocation({
            latitude: updated.coords.latitude,
            longitude: updated.coords.longitude,
            heading:
              typeof updated.coords.heading === "number" &&
              updated.coords.heading >= 0
                ? updated.coords.heading
                : null,
            speedMps:
              typeof updated.coords.speed === "number" &&
              updated.coords.speed >= 0
                ? updated.coords.speed
                : null,
          });
        },
      );
    } catch (err) {
      console.log("Directions location error:", err);
      setLoadingRoute(false);
      setRouteError(true);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;

    hasFittedPreviewRef.current = false;
    setRoute(null);
    setRouteError(false);
    setLoadingRoute(true);
    setNavigationStarted(false);
    setOverviewMode(false);
    setFollowUser(true);
    setStepsExpanded(false);
    setActiveStepIndex(0);

    startLocationTracking();

    return () => {
      locationSubscription.current?.remove();
      locationSubscription.current = null;
    };
  }, [visible, startLocationTracking]);

  useEffect(() => {
    if (!visible || !userLocation) return;

    calculateRoute(
      userLocation.latitude,
      userLocation.longitude,
      destinationLat,
      destinationLng,
      travelMode,
    );
  }, [
    visible,
    userLocation?.latitude,
    userLocation?.longitude,
    destinationLat,
    destinationLng,
    travelMode,
    calculateRoute,
  ]);

  // Advance active maneuver step as user approaches each step location
  useEffect(() => {
    if (!navigationStarted || !userLocation || !route?.steps?.length) return;

    const steps = route.steps;
    let nextIdx = activeStepIndex;
    for (let i = activeStepIndex; i < steps.length - 1; i++) {
      const [stepLng, stepLat] = steps[i].location;
      const dist = getDistanceMeters(
        userLocation.latitude,
        userLocation.longitude,
        stepLat,
        stepLng,
      );
      if (dist < 35) {
        nextIdx = i + 1;
      }
    }

    if (nextIdx !== activeStepIndex) {
      setActiveStepIndex(nextIdx);
    }

    if (followUser && !overviewMode) {
      focusNavigationCamera(userLocation, 550);
    }
  }, [
    navigationStarted,
    userLocation,
    route?.steps,
    activeStepIndex,
    followUser,
    overviewMode,
    focusNavigationCamera,
  ]);

  const distanceToDestination = useMemo(() => {
    if (!userLocation) return route?.distance ?? null;
    return getDistanceMeters(
      userLocation.latitude,
      userLocation.longitude,
      destinationLat,
      destinationLng,
    );
  }, [userLocation, destinationLat, destinationLng, route?.distance]);

  const hasArrived =
    navigationStarted &&
    distanceToDestination !== null &&
    distanceToDestination <= 40;

  const currentStep =
    route?.steps?.[Math.min(activeStepIndex, (route?.steps?.length ?? 1) - 1)];
  const nextStep = route?.steps?.[activeStepIndex + 1] ?? null;

  const handleStartNavigation = () => {
    setNavigationStarted(true);
    setOverviewMode(false);
    setFollowUser(true);
    setStepsExpanded(false);
    if (userLocation) {
      focusNavigationCamera(userLocation, 700);
    }
  };

  const handleToggleOverview = () => {
    if (overviewMode) {
      setOverviewMode(false);
      setFollowUser(true);
      if (userLocation) focusNavigationCamera(userLocation, 650);
    } else {
      setOverviewMode(true);
      setFollowUser(false);
      fitRouteOverview(userLocation, route?.coordinates);
    }
  };

  const handleRecenter = () => {
    if (navigationStarted) {
      setOverviewMode(false);
      setFollowUser(true);
      if (userLocation) focusNavigationCamera(userLocation, 600);
    } else {
      fitRouteOverview(userLocation, route?.coordinates);
    }
  };

  const handleExitNavigation = () => {
    setNavigationStarted(false);
    setOverviewMode(false);
    setStepsExpanded(false);
    fitRouteOverview(userLocation, route?.coordinates);
  };

  const handleRetryRoute = () => {
    if (userLocation) {
      calculateRoute(
        userLocation.latitude,
        userLocation.longitude,
        destinationLat,
        destinationLng,
        travelMode,
      );
    } else {
      startLocationTracking();
    }
  };

  const handleClose = () => {
    setNavigationStarted(false);
    setOverviewMode(false);
    setStepsExpanded(false);
    setRoute(null);
    setRouteError(false);
    setLoadingRoute(false);
    onClose();
  };

  const routeGeoJSON = route
    ? {
        type: "FeatureCollection" as const,
        features: [
          {
            type: "Feature" as const,
            properties: {},
            geometry: {
              type: "LineString" as const,
              coordinates: route.coordinates,
            },
          },
        ],
      }
    : null;

  const initialCenter: [number, number] = userLocation
    ? [userLocation.longitude, userLocation.latitude]
    : [destinationLng, destinationLat];

  const speedKmh =
    userLocation?.speedMps != null
      ? Math.round(userLocation.speedMps * 3.6)
      : null;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <MapLibreMap
          style={styles.map}
          mapStyle="https://tiles.openfreemap.org/styles/liberty"
          attribution
          compass
        >
          <Camera
            ref={cameraRef}
            initialViewState={{
              center: initialCenter,
              zoom: 13,
            }}
          />

          {routeGeoJSON ? (
            <GeoJSONSource id="directions-route" data={routeGeoJSON}>
              {/* Outer contrast casing */}
              <Layer
                id="directions-route-casing"
                type="line"
                layout={{ "line-cap": "round", "line-join": "round" }}
                paint={{
                  "line-color": isDark ? "#0A0A0A" : "#FFFFFF",
                  "line-width": 10,
                  "line-opacity": 0.9,
                }}
              />
              {/* Active route line */}
              <Layer
                id="directions-route-line"
                type="line"
                layout={{ "line-cap": "round", "line-join": "round" }}
                paint={{
                  "line-color": BRAND_BLUE,
                  "line-width": 6.5,
                  "line-opacity": 0.98,
                }}
              />
            </GeoJSONSource>
          ) : null}

          {userLocation ? (
            <Marker
              id="directions-user-location"
              lngLat={[userLocation.longitude, userLocation.latitude]}
            >
              <View
                style={[
                  styles.userMarker,
                  {
                    transform: [{ rotate: `${userLocation.heading ?? 0}deg` }],
                  },
                ]}
              >
                <Navigation
                  size={15}
                  strokeWidth={2.6}
                  color="#FFFFFF"
                  fill="#FFFFFF"
                />
              </View>
            </Marker>
          ) : null}

          <Marker
            id="directions-destination"
            lngLat={[destinationLng, destinationLat]}
          >
            <View style={styles.destinationMarker}>
              <MapPin
                size={38}
                color="#DC2626"
                fill="#FFFFFF"
                strokeWidth={2.2}
              />
            </View>
          </Marker>
        </MapLibreMap>

        {/* TOP BAR: Route Planner (Preview) OR Turn-by-Turn Banner (Navigating) */}
        {!navigationStarted ? (
          <View
            pointerEvents="box-none"
            style={[styles.topArea, { top: Math.max(insets.top, 12) + 4 }]}
          >
            <View
              style={[
                styles.plannerCard,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.plannerTopRow}>
                <Pressable
                  onPress={handleClose}
                  hitSlop={8}
                  accessibilityLabel="Close directions"
                  style={({ pressed }) => [
                    styles.iconBtn,
                    {
                      backgroundColor: pressed
                        ? colors.surfacePressed
                        : colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <ArrowLeft size={19} strokeWidth={2.2} color={colors.text} />
                </Pressable>

                <View style={styles.endpointsBox}>
                  <View style={styles.endpointLine}>
                    <View
                      style={[styles.originDot, { backgroundColor: accentBg }]}
                    />
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.endpointText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Your current location
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.endpointDivider,
                      { backgroundColor: colors.border },
                    ]}
                  />

                  <View style={styles.endpointLine}>
                    <MapPin size={14} strokeWidth={2.4} color="#DC2626" />
                    <Text
                      numberOfLines={1}
                      style={[styles.endpointDest, { color: colors.text }]}
                    >
                      {destinationName}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Travel Mode Strip */}
              <View
                style={[
                  styles.modeTrack,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                ]}
              >
                {TRAVEL_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const active = travelMode === mode.key;
                  return (
                    <Pressable
                      key={mode.key}
                      onPress={() => {
                        hasFittedPreviewRef.current = false;
                        setTravelMode(mode.key);
                      }}
                      style={[
                        styles.modeBtn,
                        active && { backgroundColor: accentBg },
                      ]}
                    >
                      <Icon
                        size={15}
                        strokeWidth={active ? 2.3 : 1.9}
                        color={active ? accentFg : colors.iconMuted}
                      />
                      <Text
                        allowFontScaling={false}
                        style={[
                          styles.modeLabel,
                          {
                            color: active ? accentFg : colors.textSecondary,
                            fontWeight: active ? "700" : "500",
                          },
                        ]}
                      >
                        {mode.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        ) : (
          <View
            pointerEvents="box-none"
            style={[styles.topArea, { top: Math.max(insets.top, 12) + 4 }]}
          >
            <View
              style={[
                styles.maneuverBanner,
                {
                  backgroundColor: accentBg,
                  borderColor: isDark ? "rgba(255,255,255,0.16)" : BRAND_BLUE,
                },
              ]}
            >
              <View style={styles.maneuverRow}>
                <View
                  style={[
                    styles.maneuverIconWrap,
                    {
                      backgroundColor: isDark
                        ? "rgba(10,10,10,0.09)"
                        : "rgba(255,255,255,0.18)",
                    },
                  ]}
                >
                  <ManeuverIcon
                    type={currentStep?.maneuverType ?? "continue"}
                    modifier={currentStep?.modifier}
                    size={26}
                    color={accentFg}
                  />
                </View>

                <View style={styles.maneuverTextWrap}>
                  <Text
                    allowFontScaling={false}
                    style={[styles.maneuverDist, { color: accentFg }]}
                  >
                    {currentStep
                      ? formatDistance(currentStep.distance)
                      : "Calculating"}
                  </Text>
                  <Text
                    numberOfLines={2}
                    style={[styles.maneuverInstruction, { color: accentFg }]}
                  >
                    {hasArrived
                      ? `You have arrived at ${destinationName}`
                      : (currentStep?.instruction ?? "Follow the blue route")}
                  </Text>
                </View>

                {route && route.steps.length > 0 ? (
                  <Pressable
                    onPress={() => setStepsExpanded((prev) => !prev)}
                    hitSlop={8}
                    accessibilityLabel="Toggle turn list"
                    style={styles.expandBtn}
                  >
                    {stepsExpanded ? (
                      <ChevronUp size={22} color={accentFg} />
                    ) : (
                      <ChevronDown size={22} color={accentFg} />
                    )}
                  </Pressable>
                ) : null}
              </View>

              {nextStep && !hasArrived && !stepsExpanded ? (
                <View
                  style={[
                    styles.nextStepStrip,
                    {
                      borderTopColor: isDark
                        ? "rgba(10,10,10,0.12)"
                        : "rgba(255,255,255,0.2)",
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.nextStepText, { color: accentFg }]}
                  >
                    Then: {nextStep.instruction} (
                    {formatDistance(nextStep.distance)})
                  </Text>
                </View>
              ) : null}

              {stepsExpanded && route?.steps?.length ? (
                <ScrollView
                  style={styles.stepsDrawer}
                  showsVerticalScrollIndicator={false}
                >
                  {route.steps.map((step, idx) => {
                    const isCurrent = idx === activeStepIndex;
                    return (
                      <View
                        key={step.id}
                        style={[
                          styles.stepItem,
                          isCurrent && {
                            backgroundColor: isDark
                              ? "rgba(10,10,10,0.08)"
                              : "rgba(255,255,255,0.14)",
                          },
                        ]}
                      >
                        <ManeuverIcon
                          type={step.maneuverType}
                          modifier={step.modifier}
                          size={16}
                          color={accentFg}
                        />
                        <View style={styles.flex}>
                          <Text
                            style={[styles.stepItemTitle, { color: accentFg }]}
                          >
                            {step.instruction}
                          </Text>
                          <Text
                            style={[styles.stepItemDist, { color: accentFg }]}
                          >
                            {formatDistance(step.distance)}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
              ) : null}
            </View>
          </View>
        )}

        {/* Floating Map Controls (Right Side) */}
        <View
          pointerEvents="box-none"
          style={[
            styles.rightControls,
            { bottom: navigationStarted ? 156 : 272 },
          ]}
        >
          {navigationStarted ? (
            <Pressable
              onPress={handleToggleOverview}
              accessibilityLabel="Route overview"
              style={({ pressed }) => [
                styles.mapFab,
                {
                  backgroundColor: overviewMode ? accentBg : colors.background,
                  borderColor: overviewMode ? accentBg : colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Route
                size={18}
                strokeWidth={2.1}
                color={overviewMode ? accentFg : colors.icon}
              />
            </Pressable>
          ) : null}

          <Pressable
            onPress={handleRecenter}
            accessibilityLabel="Recenter map"
            style={({ pressed }) => [
              styles.mapFab,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <LocateFixed size={18} strokeWidth={2.1} color={colors.icon} />
          </Pressable>
        </View>

        {/* BOTTOM DOCK: Route Summary (Preview) OR Trip HUD (Navigating) */}
        {!navigationStarted ? (
          <View
            style={[styles.bottomWrap, { bottom: Math.max(insets.bottom, 12) }]}
          >
            <View
              style={[
                styles.sheet,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.sheetHandle,
                  { backgroundColor: colors.borderStrong },
                ]}
              />

              {loadingRoute ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator size="small" color={accentBg} />
                  <Text
                    style={[
                      styles.loadingText,
                      { color: colors.textSecondary },
                    ]}
                  >
                    Finding the fastest route...
                  </Text>
                </View>
              ) : route ? (
                <>
                  <View style={styles.summaryTop}>
                    <View>
                      <Text
                        allowFontScaling={false}
                        style={[styles.etaPrimary, { color: colors.text }]}
                      >
                        {formatDuration(route.duration)}
                      </Text>
                      <Text
                        style={[styles.etaMeta, { color: colors.textMuted }]}
                      >
                        {formatDistance(route.distance)} · Arrive{" "}
                        {formatArrivalClock(route.duration)}
                      </Text>
                    </View>

                    {route.steps.length > 0 ? (
                      <Pressable
                        onPress={() => setStepsExpanded((prev) => !prev)}
                        style={[
                          styles.stepsChip,
                          {
                            backgroundColor: colors.surface,
                            borderColor: colors.border,
                          },
                        ]}
                      >
                        <Text
                          style={[styles.stepsChipText, { color: colors.text }]}
                        >
                          {stepsExpanded ? "Hide steps" : "Steps"}
                        </Text>
                        {stepsExpanded ? (
                          <ChevronDown size={14} color={colors.icon} />
                        ) : (
                          <ChevronUp size={14} color={colors.icon} />
                        )}
                      </Pressable>
                    ) : null}
                  </View>

                  {route.usedFallback ? (
                    <Text
                      style={[styles.fallbackNote, { color: colors.textMuted }]}
                    >
                      Showing driving route fallback for this area.
                    </Text>
                  ) : null}

                  {stepsExpanded && route.steps.length > 0 ? (
                    <ScrollView
                      style={[
                        styles.previewSteps,
                        {
                          backgroundColor: colors.surface,
                          borderColor: colors.border,
                        },
                      ]}
                      showsVerticalScrollIndicator={false}
                    >
                      {route.steps.map((step, idx) => (
                        <View
                          key={step.id}
                          style={[
                            styles.previewStepRow,
                            idx < route.steps.length - 1 && {
                              borderBottomWidth: StyleSheet.hairlineWidth,
                              borderBottomColor: colors.border,
                            },
                          ]}
                        >
                          <ManeuverIcon
                            type={step.maneuverType}
                            modifier={step.modifier}
                            size={16}
                            color={accentBg}
                          />
                          <View style={styles.flex}>
                            <Text
                              style={[
                                styles.previewStepTitle,
                                { color: colors.text },
                              ]}
                            >
                              {step.instruction}
                            </Text>
                            <Text
                              style={[
                                styles.previewStepSub,
                                { color: colors.textMuted },
                              ]}
                            >
                              {formatDistance(step.distance)}
                            </Text>
                          </View>
                        </View>
                      ))}
                    </ScrollView>
                  ) : null}

                  <Pressable
                    onPress={handleStartNavigation}
                    style={({ pressed }) => [
                      styles.startBtn,
                      {
                        backgroundColor: accentBg,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Navigation size={18} strokeWidth={2.3} color={accentFg} />
                    <Text style={[styles.startBtnText, { color: accentFg }]}>
                      Start Navigation
                    </Text>
                  </Pressable>
                </>
              ) : routeError ? (
                <View style={styles.errorRow}>
                  <Text style={[styles.errorText, { color: colors.danger }]}>
                    Couldn&apos;t calculate route. Check GPS or network.
                  </Text>
                  <Pressable
                    onPress={handleRetryRoute}
                    style={[
                      styles.retryBtn,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <RefreshCw size={14} color={colors.text} />
                    <Text style={[styles.retryText, { color: colors.text }]}>
                      Retry
                    </Text>
                  </Pressable>
                </View>
              ) : null}
            </View>
          </View>
        ) : (
          <View
            style={[styles.bottomWrap, { bottom: Math.max(insets.bottom, 12) }]}
          >
            <View
              style={[
                styles.hudDock,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.hudMetrics}>
                {hasArrived ? (
                  <View style={styles.arrivedRow}>
                    <CheckCircle2
                      size={20}
                      strokeWidth={2.2}
                      color={colors.success}
                    />
                    <Text style={[styles.arrivedText, { color: colors.text }]}>
                      Arrived at destination
                    </Text>
                  </View>
                ) : (
                  <>
                    <View style={styles.hudMetricCell}>
                      <Text
                        allowFontScaling={false}
                        style={[styles.hudMainValue, { color: colors.text }]}
                      >
                        {route ? formatDuration(route.duration) : "--"}
                      </Text>
                      <Text
                        style={[
                          styles.hudSubLabel,
                          { color: colors.textMuted },
                        ]}
                      >
                        {route
                          ? `${formatArrivalClock(route.duration)} ETA`
                          : "ETA"}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.hudDivider,
                        { backgroundColor: colors.border },
                      ]}
                    />

                    <View style={styles.hudMetricCell}>
                      <Text
                        allowFontScaling={false}
                        style={[styles.hudMainValue, { color: accentBg }]}
                      >
                        {distanceToDestination != null
                          ? formatDistance(distanceToDestination)
                          : "--"}
                      </Text>
                      <Text
                        style={[
                          styles.hudSubLabel,
                          { color: colors.textMuted },
                        ]}
                      >
                        Remaining
                      </Text>
                    </View>

                    {speedKmh !== null ? (
                      <>
                        <View
                          style={[
                            styles.hudDivider,
                            { backgroundColor: colors.border },
                          ]}
                        />
                        <View style={styles.hudMetricCell}>
                          <Text
                            allowFontScaling={false}
                            style={[
                              styles.hudMainValue,
                              { color: colors.text },
                            ]}
                          >
                            {speedKmh}
                          </Text>
                          <Text
                            style={[
                              styles.hudSubLabel,
                              { color: colors.textMuted },
                            ]}
                          >
                            km/h
                          </Text>
                        </View>
                      </>
                    ) : null}
                  </>
                )}
              </View>

              <Pressable
                onPress={hasArrived ? handleClose : handleExitNavigation}
                accessibilityLabel={
                  hasArrived ? "Finish navigation" : "Exit navigation"
                }
                style={({ pressed }) => [
                  styles.exitBtn,
                  {
                    backgroundColor: hasArrived
                      ? accentBg
                      : colors.dangerSubtle,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <X
                  size={19}
                  strokeWidth={2.4}
                  color={hasArrived ? accentFg : colors.danger}
                />
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  topArea: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 20,
  },
  plannerCard: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
    gap: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  plannerTopRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
  },
  endpointsBox: {
    flex: 1,
    minWidth: 0,
    gap: 6,
    paddingRight: 6,
  },
  endpointLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  originDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    marginLeft: 2,
  },
  endpointText: {
    fontSize: 12.5,
    fontWeight: "500",
  },
  endpointDest: {
    flex: 1,
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  endpointDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 22,
  },
  modeTrack: {
    flexDirection: "row",
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 3,
    gap: 3,
  },
  modeBtn: {
    flex: 1,
    height: 36,
    borderRadius: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  modeLabel: {
    fontSize: 12.5,
    ...(Platform.OS === "android" ? { includeFontPadding: false } : {}),
  },
  maneuverBanner: {
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOpacity: 0.22,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  maneuverRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  maneuverIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  maneuverTextWrap: {
    flex: 1,
    minWidth: 0,
  },
  maneuverDist: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
    fontVariant: ["tabular-nums"],
  },
  maneuverInstruction: {
    marginTop: 1,
    fontSize: 14,
    fontWeight: "600",
    lineHeight: 19,
  },
  expandBtn: {
    width: 34,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  nextStepStrip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  nextStepText: {
    fontSize: 12,
    fontWeight: "600",
    opacity: 0.9,
  },
  stepsDrawer: {
    maxHeight: 220,
  },
  stepItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  stepItemTitle: {
    fontSize: 13,
    fontWeight: "600",
  },
  stepItemDist: {
    fontSize: 11,
    opacity: 0.78,
    marginTop: 1,
  },
  rightControls: {
    position: "absolute",
    right: 14,
    zIndex: 18,
    gap: 10,
  },
  mapFab: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.16,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  userMarker: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: BRAND_BLUE,
    borderWidth: 3,
    borderColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000000",
    shadowOpacity: 0.28,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 7,
  },
  destinationMarker: {
    alignItems: "center",
    justifyContent: "center",
  },
  bottomWrap: {
    position: "absolute",
    left: 12,
    right: 12,
    zIndex: 20,
  },
  sheet: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
    shadowColor: "#000000",
    shadowOpacity: 0.2,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: -4 },
    elevation: 12,
  },
  sheetHandle: {
    alignSelf: "center",
    width: 38,
    height: 4,
    borderRadius: 2,
    marginBottom: 12,
  },
  summaryTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  etaPrimary: {
    fontSize: 24,
    fontWeight: "800",
    letterSpacing: -0.6,
    fontVariant: ["tabular-nums"],
  },
  etaMeta: {
    marginTop: 2,
    fontSize: 13,
    fontWeight: "500",
  },
  stepsChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  stepsChipText: {
    fontSize: 12.5,
    fontWeight: "600",
  },
  fallbackNote: {
    marginTop: 6,
    fontSize: 11.5,
  },
  previewSteps: {
    marginTop: 12,
    maxHeight: 170,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  previewStepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  previewStepTitle: {
    fontSize: 13,
    fontWeight: "600",
  },
  previewStepSub: {
    fontSize: 11,
    marginTop: 1,
  },
  startBtn: {
    marginTop: 14,
    height: 52,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  startBtnText: {
    fontSize: 15,
    fontWeight: "700",
  },
  loadingRow: {
    height: 76,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  loadingText: {
    fontSize: 13.5,
    fontWeight: "500",
  },
  errorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: "500",
  },
  retryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
  },
  retryText: {
    fontSize: 12.5,
    fontWeight: "700",
  },
  hudDock: {
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    shadowColor: "#000000",
    shadowOpacity: 0.2,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: -3 },
    elevation: 10,
  },
  hudMetrics: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 4,
  },
  hudMetricCell: {
    flex: 1,
    alignItems: "center",
  },
  hudMainValue: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.4,
    fontVariant: ["tabular-nums"],
  },
  hudSubLabel: {
    marginTop: 2,
    fontSize: 11,
    fontWeight: "500",
  },
  hudDivider: {
    width: StyleSheet.hairlineWidth,
    height: 28,
  },
  arrivedRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 6,
  },
  arrivedText: {
    fontSize: 15,
    fontWeight: "700",
  },
  exitBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
});
