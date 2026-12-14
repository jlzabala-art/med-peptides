import { withApiHandler } from '@/lib/api/withApiHandler';
import { toFhirClinicalBundle } from '@/lib/fhir/atlasFhirMapper';

export const runtime = 'nodejs';

export const POST = withApiHandler(
  async ({ body, requestId }) => {
    const bundle = toFhirClinicalBundle({
      patient: body?.patient || null,
      prescriptions: Array.isArray(body?.prescriptions) ? body.prescriptions : [],
      biomarkers: Array.isArray(body?.biomarkers) ? body.biomarkers : [],
      genomics: Array.isArray(body?.genomics) ? body.genomics : [],
    });

    return new Response(JSON.stringify(bundle, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/fhir+json; charset=utf-8',
        'Content-Disposition': 'attachment; filename="atlas-clinical-bundle.fhir.json"',
        'X-Request-Id': requestId,
        'Cache-Control': 'no-store',
      },
    });
  },
  {
    auth: ['admin', 'doctor', 'clinic', 'pharmacy'],
    allowEmptyBody: false,
    rateLimit: { limit: 30, windowMs: 60_000, keyPrefix: 'fhir-export' },
  }
);
