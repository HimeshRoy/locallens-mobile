import { useCallback, useEffect, useState } from "react";
import * as Location from "expo-location";

import { locationApi } from "../api/location.api";

export const useLocation = () => {
  const [city, setCity] = useState("");
  const [state, setState] = useState("");
  const [country, setCountry] = useState("");
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshLocation = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const { status } =
        await Location.requestForegroundPermissionsAsync();

      if (status !== "granted") {
        setError("Location permission denied.");
        setLoading(false);
        return null;
      }

      const currentLocation =
        await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });

      const currentLatitude = currentLocation.coords.latitude;
      const currentLongitude = currentLocation.coords.longitude;

      setLatitude(currentLatitude);
      setLongitude(currentLongitude);

      const response = await locationApi.reverse(
        currentLatitude,
        currentLongitude
      );

      const location = response?.data;

      setCity(location?.city ?? "");
      setState(location?.state ?? "");
      setCountry(location?.country ?? "");

      setLoading(false);

      return {
        city: location?.city ?? "",
        state: location?.state ?? "",
        country: location?.country ?? "",
        latitude: currentLatitude,
        longitude: currentLongitude,
      };
    } catch (error: any) {
      console.log(
        "Location Error:",
        error?.response?.data ?? error?.message ?? error
      );

      setError("Failed to fetch your location.");
      setLoading(false);

      return null;
    }
  }, []);

  useEffect(() => {
    refreshLocation();
  }, [refreshLocation]);

  return {
    city,
    state,
    country,
    latitude,
    longitude,
    loading,
    error,
    refreshLocation,
  };
};