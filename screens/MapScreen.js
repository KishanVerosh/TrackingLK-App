import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  ActivityIndicator,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Platform,
} from "react-native";
import MapView, { Marker, Polyline } from "react-native-maps";
import * as Location from "expo-location";

// 👇 your backend base URL
const MAP_URL = "http://192.168.100.181:6000"; // ⚠️ Make sure matches your LAN IP

export default function MapScreen({ route }) {
  const { postID } = route.params;
  const [path, setPath] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentLocation, setCurrentLocation] = useState(null);
  const mapRef = useRef(null);

  useEffect(() => {
    const fetchMapData = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${MAP_URL}/maps/${postID}`);
        if (!res.ok) throw new Error(`Server error: ${res.status}`);

        const data = await res.json();

        if (!data || !data.path?.length) {
          Alert.alert("No path found", `No path data found for post ${postID}`);
          setPath([]);
        } else {
          setPath(data.path);
        }
      } catch (err) {
        console.error(err);
        Alert.alert("Error", "Failed to load map data. Check your server.");
        setPath([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMapData();
  }, [postID]);

  useEffect(() => {
    const getCurrentLocation = async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Permission denied", "Allow location access to show your position.");
        return;
      }

      let location = await Location.getCurrentPositionAsync({});
      setCurrentLocation({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      });
    };

    getCurrentLocation();
  }, []);

  const fitMap = (coords) => {
    if (!mapRef.current || !coords?.length) return;
    mapRef.current.fitToCoordinates(
      coords.map((p) => ({ latitude: p.lat, longitude: p.lng })),
      {
        edgePadding: { top: 50, bottom: 50, left: 50, right: 50 },
        animated: true,
      }
    );
  };

  if (loading) {
    return <ActivityIndicator style={{ flex: 1 }} size="large" color="#0000ff" />;
  }

  if (!path.length) {
    return (
      <View style={styles.center}>
        <Text>No map data found for this post.</Text>
      </View>
    );
  }

  const start = path[0];
  const end = path[path.length - 1];

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={mapRef}
        style={{ flex: 1 }}
        initialRegion={{
          latitude: start.lat,
          longitude: start.lng,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }}
        showsUserLocation={true} // 👈 shows user's current location
        followsUserLocation={true} // 👈 map follows the user if you want
      >
        {/* Draw polyline */}
        <Polyline
          coordinates={path.map((p) => ({ latitude: p.lat, longitude: p.lng }))}
          strokeWidth={4}
          strokeColor="#FF0000"
        />

        {/* Start marker */}
        <Marker coordinate={{ latitude: start.lat, longitude: start.lng }} title="Start" pinColor="green" />

        {/* Intermediate markers */}
        {path.slice(1, -1).map((p, i) => (
          <Marker key={i} coordinate={{ latitude: p.lat, longitude: p.lng }} title={`Point ${i + 2}`} />
        ))}

        {/* End marker */}
        <Marker coordinate={{ latitude: end.lat, longitude: end.lng }} title="End" pinColor="red" />

        {/* Optional: Current location marker if you want custom marker */}
        {currentLocation && (
          <Marker
            coordinate={currentLocation}
            title="You are here"
            pinColor="blue"
          />
        )}
      </MapView>

      <TouchableOpacity style={styles.button} onPress={() => fitMap(path)}>
        <Text style={styles.text}>Fit to route</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    position: "absolute",
    top: 40,
    right: 10,
    backgroundColor: "#fff",
    padding: 8,
    borderRadius: 8,
    elevation: 2,
  },
  text: { color: "#000" },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
});
