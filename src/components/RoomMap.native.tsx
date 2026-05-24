import React, { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE, Region } from "react-native-maps";
import { Location, MemberLocation } from "@/types";
import { colors, space, r } from "@/theme";

interface Props {
  myLocation: Location | null;
  members: Record<string, MemberLocation>;
  isCreator: boolean;
}

const FALLBACK_REGION: Region = {
  latitude: 37.7749,
  longitude: -122.4194,
  latitudeDelta: 0.05,
  longitudeDelta: 0.05,
};

export function RoomMap({ myLocation, members }: Props) {
  const mapRef = useRef<MapView | null>(null);
  const didCenterRef = useRef(false);

  // Recenter the camera the first time we get a real fix so the user
  // marker is actually on-screen instead of stuck on the fallback region.
  useEffect(() => {
    if (!myLocation || didCenterRef.current) return;
    didCenterRef.current = true;
    mapRef.current?.animateToRegion(
      {
        latitude: myLocation.lat,
        longitude: myLocation.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      },
      600
    );
  }, [myLocation]);

  const initialRegion: Region = myLocation
    ? {
        latitude: myLocation.lat,
        longitude: myLocation.lng,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
      }
    : FALLBACK_REGION;

  return (
    <View style={styles.mapContainer}>
      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={initialRegion}
        showsUserLocation
        showsMyLocationButton
        followsUserLocation
      >
        {myLocation && (
          <Marker
            coordinate={{
              latitude: myLocation.lat,
              longitude: myLocation.lng,
            }}
            title="You"
            pinColor={colors.primary}
          />
        )}
        {Object.values(members).map((m) => (
          <Marker
            key={m.user_id}
            coordinate={{ latitude: m.lat, longitude: m.lng }}
            title={m.email || `Member ${m.user_id.slice(0, 6)}`}
          />
        ))}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  mapContainer: {
    height: space(360),
    borderRadius: r(16),
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  map: { flex: 1 },
});
