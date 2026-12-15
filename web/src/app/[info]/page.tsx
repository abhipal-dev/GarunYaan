import { notFound, redirect } from 'next/navigation';
import { routes, type PublicRoute } from '@/components/Marketing';

export const dynamicParams = false;
export function generateStaticParams() {
  return routes.map((info) => ({ info }));
}
type Props = { params: Promise<{ info: string }> };
export async function generateMetadata({ params }: Props) {
  const { info } = await params;
  return {
    title:
      (info === 'faq' ? 'FAQ' : info[0].toUpperCase() + info.slice(1).replaceAll('-', ' ')) +
      ' | GarunYaan',
  };
}
export default async function Page({ params }: Props) {
  const { info } = await params;
  if (!routes.includes(info as PublicRoute)) notFound();
  redirect('/#' + info);
}
