import { NextResponse } from 'next/server';
import { withApiHandler } from '@/lib/api/withApiHandler';
import {
  PUBLIC_CERTIFIED_CLINICS,
  matchCertifiedClinics,
  B2C_GOALS,
} from '@/data/b2c/discoverTriageEngine';

export const dynamic = 'force-dynamic';

/**
 * GET /api/b2c/referrals
 * Public directory of Atlas Certified Clinics (strips all private PII/pricing)
 * or authenticated referral summary for a specific doctor/clinic.
 */
export const GET = withApiHandler(
  async ({ searchParams, db }) => {
    const goal = searchParams?.get('goal') || B2C_GOALS.SKIN_HAIR;

    let liveClinics;
    try {
      const snap = await db.collection('users').where('role', '==', 'doctor').limit(30).get();
      liveClinics = snap.docs
        .map((d) => {
          const u = d.data() || {};
          if (u.status === 'suspended' || u.status === 'archived' || !u.clinicName) return null;
          const slug = u.portalSlug || u.slug || '';
          if (!slug) return null;
          return {
            slug,
            clinicName: u.clinicName,
            doctorName: u.displayName || u.name || 'Certified Specialist',
            city: u.city || u.country || 'International',
            country: u.country || '',
            specialties: Array.isArray(u.specialties) && u.specialties.length > 0
              ? u.specialties
              : [B2C_GOALS.SKIN_HAIR, B2C_GOALS.NUTRITION_WEIGHT, B2C_GOALS.ENERGY_HORMONES],
            badgeEs: 'Clínica Certificada Atlas',
            badgeEn: 'Atlas Certified Clinic',
          };
        })
        .filter(Boolean);
    } catch {
      liveClinics = [];
    }

    // Merge live public clinics with canonical showcase clinics (deduped by slug)
    const seen = new Set(liveClinics.map((c) => c.slug));
    const merged = [
      ...liveClinics,
      ...PUBLIC_CERTIFIED_CLINICS.filter((c) => !seen.has(c.slug)),
    ];

    return NextResponse.json({
      ok: true,
      clinics: matchCertifiedClinics(merged, goal),
    });
  },
  { requireDb: true }
);

/**
 * POST /api/b2c/referrals
 * Creates a qualified B2C -> B2B patient referral in Firestore `patient_referrals`.
 */
export const POST = withApiHandler(
  async ({ body, db }) => {
    const {
      patientName,
      email,
      phone = '',
      city = '',
      goal = B2C_GOALS.SKIN_HAIR,
      preference = 'clinic_aesthetic',
      sampleId = '',
      sourceSurface = 'discover_gateway',
      targetClinicSlug = 'transcend-healthcare',
      targetClinicName = '',
      notes = '',
    } = body || {};

    if (!patientName || !email) {
      return NextResponse.json(
        { ok: false, error: 'Name and email are required.' },
        { status: 400 }
      );
    }

    const cleanEmail = String(email).trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid email format.' },
        { status: 400 }
      );
    }

    const referralDoc = {
      patientName: String(patientName).trim().slice(0, 120),
      email: cleanEmail,
      phone: String(phone || '').trim().slice(0, 40),
      city: String(city || '').trim().slice(0, 80),
      goal: String(goal).trim(),
      preference: String(preference).trim(),
      sampleId: String(sampleId || '').trim().slice(0, 64),
      sourceSurface: String(sourceSurface).trim().slice(0, 80),
      targetClinicSlug: String(targetClinicSlug || 'transcend-healthcare').trim(),
      targetClinicName: String(targetClinicName || '').trim().slice(0, 140),
      notes: String(notes || '').trim().slice(0, 600),
      status: 'new_referral',
      channel: 'b2c_to_b2b',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const ref = await db.collection('patient_referrals').add(referralDoc);

    // Non-blocking notification for Admin / Clinic Network visibility
    try {
      await db.collection('notifications').add({
        type: 'b2c_referral',
        targetRole: ['admin', 'doctor'],
        title: `New B2C Patient Referral -> ${referralDoc.targetClinicName || referralDoc.targetClinicSlug}`,
        message: `${referralDoc.patientName} (${referralDoc.goal})${referralDoc.sampleId ? ` · Sample ${referralDoc.sampleId}` : ''}`,
        referralId: ref.id,
        sampleId: referralDoc.sampleId || null,
        read: false,
        createdAt: new Date(),
      });
    } catch { /* non-blocking */ }

    return NextResponse.json({
      ok: true,
      referralId: ref.id,
      targetClinicSlug: referralDoc.targetClinicSlug,
      message: 'Referral registered and routed to the selected Atlas Certified Clinic.',
    });
  },
  { requireDb: true }
);
