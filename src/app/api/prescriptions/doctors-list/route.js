import { getDoctorsWithPrescriptions } from '@/lib/doctorCache';
import { withApiHandler } from '@/lib/api/withApiHandler';

export const dynamic = 'force-dynamic';

/**
 * GET /api/prescriptions/doctors-list
 * Returns list of doctors who have active prescriptions in the system.
 */
export const GET = withApiHandler(async ({ searchParams }) => {
  const forceRefresh = searchParams.get('refresh') === 'true';
  const doctors = await getDoctorsWithPrescriptions({ forceRefresh });

  return Response.json(
    {
      success: true,
      count: doctors.length,
      doctors,
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=120, stale-while-revalidate=600',
      },
    }
  );
});
