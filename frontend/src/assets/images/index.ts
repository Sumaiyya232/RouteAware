import heroHunza from './hero-hunza.jpg';
import routeKkhGorge from './route-kkh-gorge.jpg';
import routeAttabad from './route-attabad.jpg';
import routePassu from './route-passu.jpg';
import routeKhunjerab from './route-khunjerab.jpg';
import routeKarimabad from './route-karimabad.jpg';

export interface RouteImageAsset {
  src: string;
  alt: string;
  objectPosition?: string;
}

export const HERO_IMAGE: RouteImageAsset = {
  src: heroHunza,
  alt: 'Panoramic sunrise view over Hunza Valley, terraced orchards, and the winding Karakoram Highway beneath snow-capped peaks',
  objectPosition: 'center 42%',
};

export const ROUTE_IMAGES: Record<string, RouteImageAsset> = {
  R01: {
    src: routeKkhGorge,
    alt: 'Karakoram Highway winding through a sunlit mountain river gorge between Gilgit and Jaglot',
    objectPosition: 'center center',
  },
  R02: {
    src: heroHunza,
    alt: 'Scenic valley approach along the Karakoram Highway from Gilgit toward Aliabad in Hunza',
    objectPosition: 'left 45%',
  },
  R03: {
    src: routeKarimabad,
    alt: 'Terraced green hillsides and pale blush apricot blossoms around Aliabad and Karimabad overlooking Hunza peaks',
    objectPosition: 'center center',
  },
  R04: {
    src: routeAttabad,
    alt: 'Calm glacial blue water of Attabad Lake reflecting steep Karakoram cliffs near Karimabad',
    objectPosition: 'center center',
  },
  R05: {
    src: routePassu,
    alt: 'Passu Cones mountain spires rising above the Karakoram Highway between Attabad Lake and Passu',
    objectPosition: 'center center',
  },
  R06: {
    src: routeKhunjerab,
    alt: 'High-altitude alpine road crossing snow-dusted plateau approaching Khunjerab Pass',
    objectPosition: 'center center',
  },
};

export function getRouteImage(routeId: string): RouteImageAsset {
  return (
    ROUTE_IMAGES[routeId] ?? {
      src: routeKkhGorge,
      alt: 'Scenic Northern Pakistan mountain highway corridor',
      objectPosition: 'center center',
    }
  );
}
