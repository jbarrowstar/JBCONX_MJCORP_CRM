import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

export interface MapMarkerItem {
  id: string;
  latitude: number;
  longitude: number;
  label: string;
  sublabel?: string;
  color?: 'brand' | 'emerald' | 'amber' | 'rose';
  selected?: boolean;
  onClick?: () => void;
}

export interface MapTrailPoint {
  latitude: number;
  longitude: number;
  recordedAt?: string;
}

interface LeafletMapProps {
  center?: [number, number];
  zoom?: number;
  markers?: MapMarkerItem[];
  trail?: MapTrailPoint[];
  interactivePin?: boolean;
  onPickLocation?: (lat: number, lng: number) => void;
  className?: string;
  ariaLabel?: string;
}

const PIN_COLORS: Record<NonNullable<MapMarkerItem['color']>, string> = {
  brand: '#00529C',
  emerald: '#10B981',
  amber: '#F59E0B',
  rose: '#E11D48',
};

const createPinIcon = (color: string, selected = false) =>
  L.divIcon({
    className: 'jbconx-map-pin',
    html: `<div style="width:${selected ? 22 : 16}px;height:${selected ? 22 : 16}px;border-radius:9999px;background:${color};border:3px solid #ffffff;box-shadow:0 2px 6px rgba(15,23,42,0.45);"></div>`,
    iconSize: selected ? [22, 22] : [16, 16],
    iconAnchor: selected ? [11, 11] : [8, 8],
  });

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Interactive OpenStreetMap component powered by Leaflet.
 * Safe in happy-dom/SSR environments when container dimensions are zero.
 */
export const LeafletMap: React.FC<LeafletMapProps> = ({
  center = [20.5937, 78.9629],
  zoom = 5,
  markers = [],
  trail = [],
  interactivePin = false,
  onPickLocation,
  className = 'w-full h-72 rounded-xl overflow-hidden border border-slate-200',
  ariaLabel = 'Interactive map',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);
  const onPickRef = useRef(onPickLocation);
  onPickRef.current = onPickLocation;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let map: L.Map;
    try {
      map = L.map(el, { zoomControl: true, attributionControl: true }).setView(center, zoom);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);
      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerRef.current = group;

      if (interactivePin) {
        map.on('click', (ev: L.LeafletMouseEvent) => {
          onPickRef.current?.(
            Number(ev.latlng.lat.toFixed(6)),
            Number(ev.latlng.lng.toFixed(6))
          );
        });
      }
    } catch {
      /* happy-dom test environments may lack canvas/layout */
      return;
    }

    return () => {
      mapRef.current?.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, [interactivePin]);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds: L.LatLngExpression[] = [];

    if (trail.length > 0) {
      const latlngs = trail.map((p) => [p.latitude, p.longitude] as [number, number]);
      L.polyline(latlngs, { color: '#00529C', weight: 3.5, opacity: 0.85 }).addTo(group);
      latlngs.forEach((pt) => bounds.push(pt));
      const start = trail[0];
      const end = trail[trail.length - 1];
      L.circleMarker([start.latitude, start.longitude], { radius: 5, color: '#047857', fillColor: '#10B981', fillOpacity: 1 })
        .bindPopup('Trail start')
        .addTo(group);
      L.circleMarker([end.latitude, end.longitude], { radius: 6, color: '#00529C', fillColor: '#2C74B8', fillOpacity: 1 })
        .bindPopup('Latest point')
        .addTo(group);
    }

    for (const m of markers) {
      const marker = L.marker([m.latitude, m.longitude], {
        icon: createPinIcon(PIN_COLORS[m.color ?? 'brand'], m.selected),
        draggable: interactivePin,
      }).addTo(group);

      marker.bindPopup(
        `<div style="font-size:12px"><strong>${escapeHtml(m.label)}</strong>${m.sublabel ? `<div style="color:#475569;margin-top:2px">${escapeHtml(m.sublabel)}</div>` : ''}</div>`
      );
      if (m.onClick) marker.on('click', m.onClick);
      if (interactivePin) {
        marker.on('dragend', () => {
          const pos = marker.getLatLng();
          onPickRef.current?.(Number(pos.lat.toFixed(6)), Number(pos.lng.toFixed(6)));
        });
      }
      bounds.push([m.latitude, m.longitude]);
    }

    try {
      if (bounds.length === 1) {
        map.setView(bounds[0], Math.max(zoom, 15));
      } else if (bounds.length > 1) {
        map.fitBounds(L.latLngBounds(bounds), { padding: [32, 32], maxZoom: 16 });
      } else {
        map.setView(center, zoom);
      }
    } catch {
      /* ignore layout errors in headless test runners */
    }
  }, [markers, trail, center, zoom, interactivePin]);

  return <div ref={containerRef} className={className} role="region" aria-label={ariaLabel} data-testid="leaflet-map" />;
};
