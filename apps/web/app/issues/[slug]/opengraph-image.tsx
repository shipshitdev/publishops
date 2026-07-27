import { notFound } from 'next/navigation';
import { ImageResponse } from 'next/og';
import { getOgFonts } from '../../lib/og-assets';
import { OgCard } from '../../lib/og-card';
import { formatIssueDate, getPublishedIssue } from '../../lib/publication';

export const alt = 'PublishOps field note';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function OpenGraphImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const issue = await getPublishedIssue(slug);
  if (!issue) notFound();

  return new ImageResponse(
    <OgCard
      title={issue.title}
      subtitle={issue.subtitle}
      eyebrow={`Field note / ${formatIssueDate(issue.publishedAt)}`}
    />,
    {
      ...size,
      fonts: await getOgFonts(),
    },
  );
}
