import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { useNavigate } from 'react-router-dom';
import type { Destination, Governorate } from '../types';
import { useApp } from '../context/AppContext';

interface EgyptMapProps {
  destinations: Destination[];
  selectedGov?: Governorate | null;
  heightClass?: string;
  singleMode?: boolean;
}

export const EgyptMap: React.FC<EgyptMapProps> = ({
  destinations,
  selectedGov = null,
  heightClass = 'h-[480px]',
  singleMode = false
}) => {
  const { lang, t } = useApp();
  const navigate = useNavigate();
  const mapElRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!mapElRef.current || mapInstanceRef.current) return;

    const map = L.map(mapElRef.current, {
      center: [26.8206, 30.8025],
      zoom: singleMode ? 11 : 6,
      scrollWheelZoom: !singleMode
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;
    markersLayerRef.current = layer;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, [singleMode]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    const verifiedDests = destinations.filter(
      (d) => d.coordinates_verified && typeof d.latitude === 'number' && typeof d.longitude === 'number'
    );

    const markerIcon = L.divIcon({
      className: 'tawaf-map-pin',
      html: `<div style="width:26px;height:26px;border-radius:9999px;background:#183D35;border:2.5px solid #C18A45;box-shadow:0 3px 10px rgba(0,0,0,0.28);display:flex;align-items:center;justify-content:center;"><span style="width:7px;height:7px;border-radius:9999px;background:#F7F4EC;"></span></div>`,
      iconSize: [26, 26],
      iconAnchor: [13, 13],
      popupAnchor: [0, -14]
    });

    verifiedDests.forEach((d) => {
      const tr = d.translations[lang] || d.translations.ar;
      const gov = lang === 'ar' ? d.gov_name_ar : d.gov_name_en;
      const cover = d.images.find((i) => i.is_cover) || d.images[0];

      const container = document.createElement('div');
      container.style.width = '240px';
      container.style.direction = lang === 'ar' ? 'rtl' : 'ltr';

      if (cover) {
        const img = document.createElement('img');
        img.src = cover.url;
        img.alt = lang === 'ar' ? cover.alt_ar : cover.alt_en;
        img.style.width = '100%';
        img.style.height = '115px';
        img.style.objectFit = 'cover';
        img.style.display = 'block';
        container.appendChild(img);
      }

      const body = document.createElement('div');
      body.style.padding = '10px 12px';

      const meta = document.createElement('div');
      meta.textContent = gov;
      meta.style.fontSize = '11px';
      meta.style.color = '#C18A45';
      meta.style.fontWeight = '600';
      body.appendChild(meta);

      const title = document.createElement('div');
      title.textContent = tr?.name || d.slug;
      title.style.fontSize = '14px';
      title.style.fontWeight = '700';
      title.style.marginTop = '2px';
      body.appendChild(title);

      const intro = document.createElement('p');
      intro.textContent = (tr?.short_intro || '').slice(0, 88) + ((tr?.short_intro?.length || 0) > 88 ? '...' : '');
      intro.style.fontSize = '12px';
      intro.style.opacity = '0.8';
      intro.style.margin = '4px 0 8px';
      intro.style.lineHeight = '1.4';
      body.appendChild(intro);

      if (!singleMode) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = lang === 'ar' ? 'فتح صفحة الوجهة' : 'View Destination';
        btn.style.background = '#183D35';
        btn.style.color = '#F7F4EC';
        btn.style.border = 'none';
        btn.style.borderRadius = '6px';
        btn.style.padding = '6px 10px';
        btn.style.fontSize = '12px';
        btn.style.fontWeight = '600';
        btn.style.cursor = 'pointer';
        btn.onclick = () => navigate(`/destinations/${d.slug}`);
        body.appendChild(btn);
      }

      container.appendChild(body);

      const marker = L.marker([d.latitude!, d.longitude!], { icon: markerIcon }).bindPopup(container);
      marker.addTo(layer);
    });

    if (singleMode && verifiedDests.length === 1) {
      map.setView([verifiedDests[0].latitude!, verifiedDests[0].longitude!], 11);
    } else if (selectedGov) {
      map.setView([selectedGov.center_lat, selectedGov.center_lng], 9);
    } else if (verifiedDests.length > 0 && verifiedDests.length < 15) {
      const bounds = L.latLngBounds(verifiedDests.map((d) => [d.latitude!, d.longitude!] as [number, number]));
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 10 });
    } else {
      map.setView([26.8206, 30.8025], 6);
    }
  }, [destinations, selectedGov, lang, singleMode, navigate]);

  return (
    <div className="overflow-hidden rounded-xl border border-[#183D35]/15 dark:border-white/12 bg-[#EFECE2] dark:bg-[#142521]">
      <div ref={mapElRef} className={`w-full ${heightClass}`} aria-label={t('خريطة مصر التفاعلية', 'Interactive Map of Egypt')} />
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#183D35]/10 dark:border-white/10 px-4 py-2 text-[11px] text-[#182924]/70 dark:text-[#EDF2EF]/70">
        <span>{t('بيانات الخرائط من OpenStreetMap (مجانية ومفتوحة المصدر)', 'Map data © OpenStreetMap contributors')}</span>
        <span className="tabular-nums">
          {t(`${destinations.filter((d) => d.coordinates_verified).length} موقع بإحداثيات موثّقة`, `${destinations.filter((d) => d.coordinates_verified).length} verified coordinates shown`)}
        </span>
      </div>
    </div>
  );
};
