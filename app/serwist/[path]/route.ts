import { createSerwistRoute } from '@serwist/turbopack';

const serwistRoute = createSerwistRoute({
  swSrc: 'app/sw.ts',
});

export const dynamic = serwistRoute.dynamic;
export const dynamicParams = serwistRoute.dynamicParams;
export const revalidate = serwistRoute.revalidate;
export const generateStaticParams = serwistRoute.generateStaticParams;
export const GET = serwistRoute.GET;
