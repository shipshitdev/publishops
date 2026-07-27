import { ImageResponse } from 'next/og';
import { getOgFonts } from './lib/og-assets';
import { OgCard } from './lib/og-card';

export const alt = 'PublishOps — The publication API for agents';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage() {
  return new ImageResponse(
    <OgCard
      title="The publication API for agents."
      subtitle="Editorial state, approval, delivery, and membership—without the dashboard bottleneck."
    />,
    {
      ...size,
      fonts: await getOgFonts(),
    },
  );
}
