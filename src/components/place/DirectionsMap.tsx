import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Location from "expo-location";
import { useEffect, useRef, useState } from "react";
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
} from "@maplibre/maplibre-react-native";
import {
  ArrowLeft,
  MapPin,
  Navigation,
  X,
} from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
}

interface RouteData {
  coordinates: [number, number][];
  distance: number;
  duration: number;
}

export default function DirectionsMap({
  destinationLat,
  destinationLng,
  destinationName,
  visible,
  onClose,
}: DirectionsMapProps) {
  const [userLocation, setUserLocation] =
    useState<UserLocation | null>(null);

  const [route, setRoute] =
    useState<RouteData | null>(null);

  const [loadingRoute, setLoadingRoute] =
    useState(false);

  const [routeError, setRouteError] =
    useState(false);

  const [navigationStarted, setNavigationStarted] =
    useState(false);

  const locationSubscription =
    useRef<Location.LocationSubscription | null>(
      null,
    );

  const firstLocationLoaded =
    useRef(false);

  useEffect(() => {
    if (!visible) {
      return;
    }

    setRoute(null);
    setRouteError(false);
    setLoadingRoute(true);
    setNavigationStarted(false);
    firstLocationLoaded.current = false;

    startLocationTracking();

    return () => {
      locationSubscription.current?.remove();
      locationSubscription.current = null;
    };
  }, [visible]);

  useEffect(() => {
    if (!visible || !userLocation) {
      return;
    }

    calculateRoute(
      userLocation.latitude,
      userLocation.longitude,
      destinationLat,
      destinationLng,
    );
  }, [
    visible,
    userLocation?.latitude,
    userLocation?.longitude,
    destinationLat,
    destinationLng,
  ]);

  const startLocationTracking = async () => {
    try {
      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        setLoadingRoute(false);
        setRouteError(true);
        return;
      }

      const location =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

      const currentLocation = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };

      setUserLocation(currentLocation);

      firstLocationLoaded.current = true;

      locationSubscription.current =
        await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            distanceInterval: 20,
            timeInterval: 5000,
          },
          (updatedLocation) => {
            setUserLocation({
              latitude:
                updatedLocation.coords.latitude,
              longitude:
                updatedLocation.coords.longitude,
            });
          },
        );
    } catch (error) {
      console.log(
        "Directions location error:",
        error,
      );

      setLoadingRoute(false);
      setRouteError(true);
    }
  };

  const calculateRoute = async (
    startLat: number,
    startLng: number,
    endLat: number,
    endLng: number,
  ) => {
    try {
      setLoadingRoute(true);
      setRouteError(false);

      const values = [
        startLat,
        startLng,
        endLat,
        endLng,
      ];

      if (
        values.some(
          (value) =>
            !Number.isFinite(value),
        )
      ) {
        setRoute(null);
        setRouteError(true);
        return;
      }

      const url =
        `https://router.project-osrm.org/route/v1/driving/` +
        `${startLng},${startLat};${endLng},${endLat}` +
        `?overview=full&geometries=geojson&steps=true`;

      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(
          `Routing request failed: ${response.status}`,
        );
      }

      const data = await response.json();

      if (
        data.code !== "Ok" ||
        !data.routes ||
        data.routes.length === 0
      ) {
        setRoute(null);
        setRouteError(true);
        return;
      }

      const selectedRoute = data.routes[0];

      const coordinates =
        selectedRoute.geometry?.coordinates;

      if (
        !Array.isArray(coordinates) ||
        coordinates.length < 2
      ) {
        setRoute(null);
        setRouteError(true);
        return;
      }

      const validCoordinates =
        coordinates.filter(
          (coordinate: unknown) => {
            if (!Array.isArray(coordinate)) {
              return false;
            }

            const [longitude, latitude] =
              coordinate;

            return (
              typeof longitude === "number" &&
              typeof latitude === "number" &&
              Number.isFinite(longitude) &&
              Number.isFinite(latitude) &&
              longitude >= -180 &&
              longitude <= 180 &&
              latitude >= -90 &&
              latitude <= 90
            );
          },
        ) as [number, number][];

      if (validCoordinates.length < 2) {
        setRoute(null);
        setRouteError(true);
        return;
      }

      setRoute({
        coordinates: validCoordinates,
        distance: selectedRoute.distance,
        duration: selectedRoute.duration,
      });

      setRouteError(false);
    } catch (error) {
      console.log(
        "Route calculation error:",
        error,
      );

      setRouteError(true);
    } finally {
      setLoadingRoute(false);
    }
  };

  const formatDistance = (
    meters: number,
  ) => {
    if (meters < 1000) {
      return `${Math.round(meters)} m`;
    }

    return `${(meters / 1000).toFixed(1)} km`;
  };

  const formatDuration = (
    seconds: number,
  ) => {
    const minutes = Math.max(
      1,
      Math.round(seconds / 60),
    );

    if (minutes < 60) {
      return `${minutes} min`;
    }

    const hours = Math.floor(
      minutes / 60,
    );

    const remainingMinutes =
      minutes % 60;

    if (remainingMinutes === 0) {
      return `${hours} hr`;
    }

    return `${hours} hr ${remainingMinutes} min`;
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
              coordinates:
                route.coordinates,
            },
          },
        ],
      }
    : null;

  const initialLocation =
    userLocation ?? {
      latitude: destinationLat,
      longitude: destinationLng,
    };

  const handleClose = () => {
    setNavigationStarted(false);
    setRoute(null);
    setRouteError(false);
    setLoadingRoute(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <Map
          style={styles.map}
          mapStyle="https://tiles.openfreemap.org/styles/liberty"
          attribution
          compass
        >
          <Camera
            initialViewState={{
              center: [
                initialLocation.longitude,
                initialLocation.latitude,
              ],
              zoom: 13,
            }}
          />

          {routeGeoJSON && (
            <GeoJSONSource
              id="directions-route"
              data={routeGeoJSON}
            >
              <Layer
                id="directions-route-line"
                type="line"
                layout={{
                  "line-cap": "round",
                  "line-join": "round",
                }}
                paint={{
                  "line-color": "#2563eb",
                  "line-width": 7,
                  "line-opacity": 0.95,
                }}
              />
            </GeoJSONSource>
          )}

          {userLocation && (
            <Marker
              id="directions-user-location"
              lngLat={[
                userLocation.longitude,
                userLocation.latitude,
              ]}
            >
              <View
                style={styles.userMarker}
              >
                <View
                  style={
                    styles.userMarkerInner
                  }
                />
              </View>
            </Marker>
          )}

          <Marker
            id="directions-destination"
            lngLat={[
              destinationLng,
              destinationLat,
            ]}
          >
            <View
              style={
                styles.destinationMarker
              }
            >
              <MapPin
                size={40}
                color="#dc2626"
                fill="#ffffff"
                strokeWidth={2}
              />
            </View>
          </Marker>
        </Map>

        <SafeAreaView
          style={styles.topArea}
          edges={["top"]}
        >
          <View style={styles.topBar}>
            <Pressable
              onPress={handleClose}
              style={styles.closeButton}
            >
              <ArrowLeft
                size={22}
                color="#18181b"
                strokeWidth={2}
              />
            </Pressable>

            <View
              style={styles.topText}
            >
              <Text
                style={styles.topTitle}
              >
                Directions
              </Text>

              <Text
                style={styles.topSubtitle}
              >
                {navigationStarted
                  ? "Navigation active"
                  : "Route preview"}
              </Text>
            </View>

            {navigationStarted && (
              <View
                style={styles.liveBadge}
              >
                <View
                  style={styles.liveDot}
                />

                <Text
                  style={styles.liveText}
                >
                  LIVE
                </Text>
              </View>
            )}
          </View>
        </SafeAreaView>

        {!navigationStarted ? (
          <SafeAreaView
            style={styles.bottomArea}
            edges={["bottom"]}
          >
            <View
              style={styles.bottomSheet}
            >
              <View
                style={styles.sheetHandle}
              />

              <View
                style={styles.destinationHeader}
              >
                <View
                  style={
                    styles.destinationIcon
                  }
                >
                  <MapPin
                    size={20}
                    color="#dc2626"
                    strokeWidth={2}
                  />
                </View>

                <View
                  style={
                    styles.destinationText
                  }
                >
                  <Text
                    style={
                      styles.destinationLabel
                    }
                  >
                    Destination
                  </Text>

                  <Text
                    style={
                      styles.destinationName
                    }
                    numberOfLines={1}
                  >
                    {destinationName}
                  </Text>
                </View>

                <Pressable
                  onPress={handleClose}
                  style={styles.sheetClose}
                >
                  <X
                    size={19}
                    color="#52525b"
                  />
                </Pressable>
              </View>

              {loadingRoute ? (
                <View
                  style={
                    styles.loadingRoute
                  }
                >
                  <ActivityIndicator
                    size="small"
                    color="#2563eb"
                  />

                  <Text
                    style={
                      styles.loadingRouteText
                    }
                  >
                    Calculating route...
                  </Text>
                </View>
              ) : route ? (
                <View
                  style={styles.stats}
                >
                  <View
                    style={styles.stat}
                  >
                    <Text
                      style={
                        styles.statValue
                      }
                    >
                      {formatDistance(
                        route.distance,
                      )}
                    </Text>

                    <Text
                      style={
                        styles.statLabel
                      }
                    >
                      Distance
                    </Text>
                  </View>

                  <View
                    style={styles.statDivider}
                  />

                  <View
                    style={styles.stat}
                  >
                    <Text
                      style={
                        styles.statValue
                      }
                    >
                      {formatDuration(
                        route.duration,
                      )}
                    </Text>

                    <Text
                      style={
                        styles.statLabel
                      }
                    >
                      Estimated time
                    </Text>
                  </View>
                </View>
              ) : routeError ? (
                <View
                  style={styles.routeError}
                >
                  <Text
                    style={
                      styles.routeErrorText
                    }
                  >
                    Unable to calculate a
                    route.
                  </Text>
                </View>
              ) : null}

              <View
                style={styles.routeRow}
              >
                <View
                  style={
                    styles.routeIndicator
                  }
                >
                  <View
                    style={
                      styles.currentDot
                    }
                  />

                  <View
                    style={
                      styles.routeLine
                    }
                  />

                  <MapPin
                    size={19}
                    color="#dc2626"
                    strokeWidth={2}
                  />
                </View>

                <View
                  style={
                    styles.routeLabels
                  }
                >
                  <View>
                    <Text
                      style={
                        styles.routeTitle
                      }
                    >
                      Your Location
                    </Text>

                    <Text
                      style={
                        styles.routeSubtitle
                      }
                    >
                      Current position
                    </Text>
                  </View>

                  <View>
                    <Text
                      style={
                        styles.routeTitle
                      }
                      numberOfLines={1}
                    >
                      {destinationName}
                    </Text>

                    <Text
                      style={
                        styles.routeSubtitle
                      }
                    >
                      Destination
                    </Text>
                  </View>
                </View>
              </View>

              <Pressable
                style={[
                  styles.startButton,
                  !route &&
                    styles.disabledButton,
                ]}
                disabled={!route}
                onPress={() =>
                  setNavigationStarted(true)
                }
              >
                <Navigation
                  size={19}
                  color="#ffffff"
                  strokeWidth={2.2}
                />

                <Text
                  style={
                    styles.startButtonText
                  }
                >
                  Start Navigation
                </Text>
              </Pressable>

              <Text
                style={styles.disclaimer}
              >
                Distance and ETA update as
                your location changes.
              </Text>
            </View>
          </SafeAreaView>
        ) : (
          <SafeAreaView
            style={styles.navigationArea}
            edges={["bottom"]}
          >
            <View
              style={
                styles.navigationCard
              }
            >
              <View
                style={
                  styles.navigationHeader
                }
              >
                <View
                  style={
                    styles.navigationIcon
                  }
                >
                  <Navigation
                    size={19}
                    color="#ffffff"
                    strokeWidth={2.2}
                  />
                </View>

                <View
                  style={
                    styles.navigationInfo
                  }
                >
                  <Text
                    style={
                      styles.navigationLabel
                    }
                  >
                    NAVIGATING TO
                  </Text>

                  <Text
                    style={
                      styles.navigationDestination
                    }
                    numberOfLines={1}
                  >
                    {destinationName}
                  </Text>
                </View>

                <Pressable
                  onPress={handleClose}
                  style={
                    styles.navigationClose
                  }
                >
                  <X
                    size={19}
                    color="#52525b"
                    strokeWidth={2}
                  />
                </Pressable>
              </View>

              {route && (
                <View
                  style={
                    styles.navigationStats
                  }
                >
                  <View
                    style={
                      styles.navigationStat
                    }
                  >
                    <Text
                      style={
                        styles.navigationValue
                      }
                    >
                      {formatDistance(
                        route.distance,
                      )}
                    </Text>

                    <Text
                      style={
                        styles.navigationSmallLabel
                      }
                    >
                      Remaining
                    </Text>
                  </View>

                  <View
                    style={
                      styles.navigationDivider
                    }
                  />

                  <View
                    style={
                      styles.navigationStat
                    }
                  >
                    <Text
                      style={
                        styles.navigationValue
                      }
                    >
                      {formatDuration(
                        route.duration,
                      )}
                    </Text>

                    <Text
                      style={
                        styles.navigationSmallLabel
                      }
                    >
                      ETA
                    </Text>
                  </View>
                </View>
              )}
            </View>
          </SafeAreaView>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },

  map: {
    flex: 1,
  },

  topArea: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },

  topBar: {
    minHeight: 62,
    marginHorizontal: 14,
    marginTop: 8,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 17,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    shadowColor: "#000000",
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: {
      width: 0,
      height: 4,
    },
    elevation: 7,
  },

  closeButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "#f4f4f5",
  },

  topText: {
    flex: 1,
    marginLeft: 11,
  },

  topTitle: {
    fontSize: 16,
    fontWeight: "800",
    color: "#18181b",
  },

  topSubtitle: {
    marginTop: 2,
    fontSize: 11,
    color: "#71717a",
  },

  liveBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: "#eff6ff",
  },

  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 999,
    backgroundColor: "#2563eb",
  },

  liveText: {
    fontSize: 9,
    fontWeight: "800",
    color: "#2563eb",
  },

  userMarker: {
    width: 25,
    height: 25,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 999,
    backgroundColor: "#2563eb",
    borderWidth: 3,
    borderColor: "#ffffff",
    shadowColor: "#000000",
    shadowOpacity: 0.22,
    shadowRadius: 5,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    elevation: 6,
  },

  userMarkerInner: {
    width: 7,
    height: 7,
    borderRadius: 999,
    backgroundColor: "#ffffff",
  },

  destinationMarker: {
    alignItems: "center",
    justifyContent: "center",
  },

  bottomArea: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 18,
  },

  bottomSheet: {
    marginHorizontal: 8,
    paddingHorizontal: 18,
    paddingTop: 9,
    paddingBottom: 10,
    borderRadius: 28,
    backgroundColor: "#ffffff",
    shadowColor: "#000000",
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: {
      width: 0,
      height: -5,
    },
    elevation: 15,
  },

  sheetHandle: {
    alignSelf: "center",
    width: 42,
    height: 4,
    marginBottom: 15,
    borderRadius: 999,
    backgroundColor: "#d4d4d8",
  },

  destinationHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  destinationIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "#fef2f2",
  },

  destinationText: {
    flex: 1,
    marginLeft: 10,
  },

  destinationLabel: {
    fontSize: 10,
    color: "#71717a",
  },

  destinationName: {
    marginTop: 3,
    fontSize: 15,
    fontWeight: "800",
    color: "#18181b",
  },

  sheetClose: {
    width: 37,
    height: 37,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "#f4f4f5",
  },

  loadingRoute: {
    height: 61,
    marginTop: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 15,
    backgroundColor: "#eff6ff",
  },

  loadingRouteText: {
    fontSize: 12,
    color: "#52525b",
  },

  stats: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 14,
    paddingVertical: 14,
    borderRadius: 15,
    backgroundColor: "#eff6ff",
  },

  stat: {
    flex: 1,
    alignItems: "center",
  },

  statValue: {
    fontSize: 19,
    fontWeight: "800",
    color: "#2563eb",
  },

  statLabel: {
    marginTop: 3,
    fontSize: 10,
    color: "#71717a",
  },

  statDivider: {
    width: 1,
    height: 33,
    backgroundColor: "#bfdbfe",
  },

  routeError: {
    marginTop: 14,
    padding: 13,
    borderRadius: 14,
    backgroundColor: "#fef2f2",
  },

  routeErrorText: {
    textAlign: "center",
    fontSize: 12,
    color: "#b91c1c",
  },

  routeRow: {
    flexDirection: "row",
    marginTop: 16,
    minHeight: 84,
  },

  routeIndicator: {
    width: 24,
    alignItems: "center",
  },

  currentDot: {
    width: 13,
    height: 13,
    marginTop: 3,
    borderRadius: 999,
    backgroundColor: "#2563eb",
    borderWidth: 3,
    borderColor: "#dbeafe",
  },

  routeLine: {
    flex: 1,
    width: 2,
    marginVertical: 4,
    backgroundColor: "#bfdbfe",
  },

  routeLabels: {
    flex: 1,
    marginLeft: 9,
    justifyContent: "space-between",
  },

  routeTitle: {
    fontSize: 13,
    fontWeight: "800",
    color: "#18181b",
  },

  routeSubtitle: {
    marginTop: 2,
    fontSize: 10,
    color: "#71717a",
  },

  startButton: {
    height: 51,
    marginTop: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 14,
    backgroundColor: "#2563eb",
  },

  startButtonText: {
    fontSize: 14,
    fontWeight: "800",
    color: "#ffffff",
  },

  disabledButton: {
    opacity: 0.45,
  },

  disclaimer: {
    marginTop: 8,
    textAlign: "center",
    fontSize: 9,
    color: "#a1a1aa",
  },

  navigationArea: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 18,
    paddingHorizontal: 12,
  },

  navigationCard: {
    padding: 14,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e4e4e7",
    shadowColor: "#000000",
    shadowOpacity: 0.18,
    shadowRadius: 15,
    shadowOffset: {
      width: 0,
      height: -3,
    },
    elevation: 12,
  },

  navigationHeader: {
    flexDirection: "row",
    alignItems: "center",
  },

  navigationIcon: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "#2563eb",
  },

  navigationInfo: {
    flex: 1,
    marginLeft: 10,
  },

  navigationLabel: {
    fontSize: 9,
    fontWeight: "700",
    color: "#71717a",
  },

  navigationDestination: {
    marginTop: 2,
    fontSize: 14,
    fontWeight: "800",
    color: "#18181b",
  },

  navigationClose: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: "#f4f4f5",
  },

  navigationStats: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 13,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: "#f4f4f5",
  },

  navigationStat: {
    flex: 1,
    alignItems: "center",
  },

  navigationValue: {
    fontSize: 17,
    fontWeight: "800",
    color: "#18181b",
  },

  navigationSmallLabel: {
    marginTop: 2,
    fontSize: 10,
    color: "#71717a",
  },

  navigationDivider: {
    width: 1,
    height: 28,
    backgroundColor: "#e4e4e7",
  },
});