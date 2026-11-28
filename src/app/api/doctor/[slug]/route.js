import { getDoctorPortalData, updateDoctorProfile } from '@/lib/doctorCache';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const dynamic = 'force-dynamic';

/**
 * GET /api/doctor/[slug]
 * Resolves doctor profile, clinical prescriptions, operational KPIs, and patient-centric tasks.
 * Backed by Layer 1 in-memory RAM cache (0ms latency).
 */
export const GET = withApiHandler(async ({ params, searchParams }) => {
  const { slug } = params || {};
  const cleanSlug = decodeURIComponent(slug || '').trim();
  const forceRefresh = searchParams.get('fresh') === '1' || searchParams.get('force') === '1';

  const data = await getDoctorPortalData(cleanSlug, { forceRefresh });

  if (!data || !data.success) {
    return Response.json({ success: false, error: 'Physician profile not found' }, { status: 404 });
  }

  return Response.json(data, {
    headers: {
      'Cache-Control': forceRefresh ? 'no-store' : 'public, s-maxage=60, stale-while-revalidate=300',
    },
  });
});

/**
 * PUT /api/doctor/[slug]
 * Updates physician profile in Firestore and invalidates cache.
 */
export const PUT = withApiHandler(async ({ params, body }) => {
  const { slug } = params || {};
  const cleanSlug = decodeURIComponent(slug || '').trim();

  const updatedData = await updateDoctorProfile(cleanSlug, body);

  if (!updatedData || !updatedData.success) {
    return Response.json({ success: false, error: 'Failed to update physician profile' }, { status: 400 });
  }

  return Response.json(updatedData, {
    headers: {
      'Cache-Control': 'no-store',
    },
  });
});
