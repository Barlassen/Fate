import React, { useEffect, useState } from "react";
import { Image, Platform, Pressable, Text, View, StyleSheet } from "react-native";
import { MapPanel, useDark } from "../ui";

const zoom = 17,
  tile = 256,
  world = tile * 2 ** zoom;
function pixel(lat, lng) {
  const sin = Math.sin((lat * Math.PI) / 180);
  return [((lng + 180) / 360) * world, (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * world];
}
const [cx, cy] = pixel(41.0306, 29.2598);
const probes = new Map();
function tileProvider(dark) {
  const layer = dark ? "dark" : "light";
  if (!probes.has(layer)) {
    const probe = new Promise((resolve) =>
      Image.getSize(
        `https://a.basemaps.cartocdn.com/${layer}_all/17/76189/49127@2x.png`,
        (width) => resolve(width === 512 ? "carto" : "osm"),
        () => resolve("osm"),
      ),
    );
    probes.set(layer, probe);
  }
  return probes.get(layer);
}
export default function Harita({ points = [], selected, onSelect, children, overlay }) {
  const dark = useDark(),
    [size, setSize] = useState({ width: 0, height: 0 }),
    [sheet, setSheet] = useState(0);
  const [source, setSource] = useState(null);
  useEffect(() => {
    let alive = true;
    tileProvider(dark).then((v) => {
      if (alive) setSource(v);
    });
    return () => {
      alive = false;
    };
  }, [dark]);
  const fallback = source === "osm";
  const filter = fallback
    ? Platform.OS === "web"
      ? dark
        ? "grayscale(1) invert(1) brightness(.80)"
        : "grayscale(1)"
      : dark
        ? [{ grayscale: 1 }, { invert: 1 }, { brightness: 0.8 }]
        : [{ grayscale: 1 }]
    : undefined;
  const { width, height } = size,
    visible = Math.max(0, height - sheet),
    left = cx - width / 2,
    top = cy - visible / 2;
  const tiles = [];
  if (source && width && height)
    for (let y = Math.floor(top / tile); y <= Math.floor((top + visible + 16) / tile); y++) {
      for (let x = Math.floor(left / tile); x <= Math.floor((left + width) / tile); x++) {
        tiles.push(
          <Image
            accessible={false}
            key={x + "," + y}
            source={{
              uri: fallback
                ? `https://tile.openstreetmap.org/17/${x}/${y}.png`
                : `https://a.basemaps.cartocdn.com/${dark ? "dark" : "light"}_all/17/${x}/${y}@2x.png`,
            }}
            style={{
              position: "absolute",
              left: x * tile - left,
              top: y * tile - top,
              width: tile,
              height: tile,
            }}
          />,
        );
      }
    }
  return (
    <View
      onLayout={(e) => setSize(e.nativeEvent.layout)}
      style={{ flex: 1, overflow: "hidden", backgroundColor: dark ? "#1F1F1F" : "#EEE" }}
    >
      <View style={[StyleSheet.absoluteFill, { filter }]}>{tiles}</View>
      {points
        .filter((n) => Number.isFinite(n.lat) && Number.isFinite(n.lng))
        .map((n, i) => {
          const [x, y] = pixel(n.lat, n.lng),
            active = selected === n.ad;
          return (
            <Pressable
              key={n.ad}
              disabled={!onSelect}
              onPress={() => onSelect(n.ad)}
              accessibilityLabel={n.ad}
              style={{
                position: "absolute",
                alignItems: "center",
                left: x - left - 18,
                top: y - top - 34,
                width: 36,
              }}
            >
              <View
                style={{
                  width: 30,
                  height: 30,
                  backgroundColor: active ? "#276EF1" : dark ? "white" : "black",
                  borderColor: dark ? "black" : "white",
                  borderWidth: 2,
                  borderRadius: 15,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Text style={{ color: active || !dark ? "white" : "black", fontWeight: "700" }}>{i + 1}</Text>
              </View>
              <View style={{ height: 5, width: 2, backgroundColor: dark ? "white" : "black" }} />
            </Pressable>
          );
        })}
      <Text
        style={{
          position: "absolute",
          bottom: sheet + 4,
          right: 5,
          fontSize: 10,
          color: dark ? "white" : "#545454",
          backgroundColor: dark ? "#141414" : "#FFFFFF",
        }}
      >
        © OpenStreetMap © CARTO
      </Text>
      {overlay}
      <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { justifyContent: "flex-end" }]}>
        <View
          pointerEvents="box-none"
          onLayout={(e) => setSheet(e.nativeEvent.layout.height)}
          style={{ maxHeight: height ? height * 0.7 : "70%", width: "100%", alignItems: "center" }}
        >
          <MapPanel.Provider value={true}>{children}</MapPanel.Provider>
        </View>
      </View>
    </View>
  );
}
