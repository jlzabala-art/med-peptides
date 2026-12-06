import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';

const SAFE_SAMPLE_PATTERN = /^[a-zA-Z0-9_-]{3,64}$/;

/**
 * /api/genomics/patient-state
 * ─────────────────────────────────────────────────────────────────────────────
 * Cross-device Firestore Living Profile for a DNA patient:
 *   genomic_reports/{sampleCode}/portal_state/profile
 *
 * Persists:
 *   - preferences: { dislikes: string[], lifestyleNote: string }
 *   - mealSwaps: { [`day_${day}_${slot}`]: { mealText, swappedAt, ingredients[] } }
 *   - dailyCheckins: { [`YYYY-MM-DD`]: { breakfast: bool, lunch: bool, dinner: bool, supplements: bool } }
 *   - recentMessages: lightweight text-only chat history (max 12, NO base64 images)
 */
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const sampleCode = String(searchParams.get('sampleCode') || '').trim();

  if (!sampleCode || !SAFE_SAMPLE_PATTERN.test(sampleCode)) {
    return NextResponse.json({ ok: false, error: 'Valid sampleCode is required' }, { status: 400 });
  }

  if (!adminDb) {
    return NextResponse.json({
      ok: true,
      state: { preferences: { dislikes: [], lifestyleNote: '' }, mealSwaps: {}, dailyCheckins: {}, recentMessages: [], anthropometrics: null, bloodLabs: null },
      source: 'offline',
    });
  }

  try {
    const docSnap = await adminDb
      .collection('genomic_reports')
      .doc(sampleCode)
      .collection('portal_state')
      .doc('profile')
      .get();

    const data = docSnap.exists ? docSnap.data() : {};
    return NextResponse.json({
      ok: true,
      source: 'firestore',
      state: {
        preferences: {
          excludedFoodIds: Array.isArray(data?.preferences?.excludedFoodIds) ? data.preferences.excludedFoodIds.slice(0, 40) : [],
          dislikes: Array.isArray(data?.preferences?.dislikes) ? data.preferences.dislikes.slice(0, 40) : [],
          lifestyleTags: Array.isArray(data?.preferences?.lifestyleTags) ? data.preferences.lifestyleTags.slice(0, 24) : [],
          lifestyleNote: String(data?.preferences?.lifestyleNote || '').slice(0, 300),
        },
        mealSwaps: data?.mealSwaps && typeof data.mealSwaps === 'object' ? data.mealSwaps : {},
        dailyCheckins: data?.dailyCheckins && typeof data.dailyCheckins === 'object' ? data.dailyCheckins : {},
        recentMessages: Array.isArray(data?.recentMessages) ? data.recentMessages.slice(-12) : [],
        anthropometrics: data?.anthropometrics && typeof data.anthropometrics === 'object' ? data.anthropometrics : null,
        bloodLabs: data?.bloodLabs && typeof data.bloodLabs === 'object' ? data.bloodLabs : null,
        rawGsa24Snps: data?.rawGsa24Snps && typeof data.rawGsa24Snps === 'object' ? data.rawGsa24Snps : null,
      },
    });
  } catch (err) {
    console.warn('[/api/genomics/patient-state] GET warning:', err.message);
    return NextResponse.json({
      ok: true,
      source: 'fallback',
      state: { preferences: { dislikes: [], lifestyleNote: '' }, mealSwaps: {}, dailyCheckins: {}, recentMessages: [], anthropometrics: null, bloodLabs: null },
    });
  }
}

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const sampleCode = String(body?.sampleCode || '').trim();

    if (!sampleCode || !SAFE_SAMPLE_PATTERN.test(sampleCode)) {
      return NextResponse.json({ ok: false, error: 'Valid sampleCode is required' }, { status: 400 });
    }

    const updatePayload = { updatedAtIso: new Date().toISOString() };

    if (body?.preferences && typeof body.preferences === 'object') {
      updatePayload.preferences = {
        excludedFoodIds: Array.isArray(body.preferences.excludedFoodIds)
          ? body.preferences.excludedFoodIds.map((s) => String(s || '').trim().slice(0, 50)).filter(Boolean).slice(0, 40)
          : [],
        dislikes: Array.isArray(body.preferences.dislikes)
          ? body.preferences.dislikes.map((s) => String(s || '').trim().slice(0, 60)).filter(Boolean).slice(0, 40)
          : [],
        lifestyleTags: Array.isArray(body.preferences.lifestyleTags)
          ? body.preferences.lifestyleTags.map((s) => String(s || '').trim().slice(0, 50)).filter(Boolean).slice(0, 24)
          : [],
        lifestyleNote: String(body.preferences.lifestyleNote || '').trim().slice(0, 300),
      };
    }

    if (body?.mealSwaps && typeof body.mealSwaps === 'object') {
      const cleanSwaps = {};
      Object.entries(body.mealSwaps)
        .slice(0, 35)
        .forEach(([key, val]) => {
          if (!/^day_[1-7]_(breakfast|lunch|snack|dinner)$/.test(key)) return;
          if (val === null) {
            cleanSwaps[key] = null;
          } else if (val && typeof val === 'object' && val.mealText) {
            cleanSwaps[key] = {
              mealText: String(val.mealText).trim().slice(0, 320),
              swappedAt: val.swappedAt || new Date().toISOString(),
              ingredients: Array.isArray(val.ingredients) ? val.ingredients.slice(0, 8).map(String) : [],
            };
          }
        });
      updatePayload.mealSwaps = cleanSwaps;
    }

    if (body?.dailyCheckins && typeof body.dailyCheckins === 'object') {
      const cleanCheckins = {};
      Object.entries(body.dailyCheckins)
        .filter(([dateKey]) => /^\d{4}-\d{2}-\d{2}$/.test(dateKey))
        .sort(([a], [b]) => b.localeCompare(a))
        .slice(0, 14)
        .forEach(([dateKey, entry]) => {
          if (!entry || typeof entry !== 'object') return;
          cleanCheckins[dateKey] = {
            breakfast: Boolean(entry.breakfast),
            lunch: Boolean(entry.lunch),
            dinner: Boolean(entry.dinner),
            supplements: Boolean(entry.supplements),
          };
        });
      updatePayload.dailyCheckins = cleanCheckins;
    }

    if (Array.isArray(body?.recentMessages)) {
      updatePayload.recentMessages = body.recentMessages.slice(-12).map((m) => ({
        id: String(m?.id || '').slice(0, 40),
        role: m?.role === 'user' ? 'user' : 'assistant',
        text: String(m?.text || '').slice(0, 1200),
        scanMode: m?.scanMode ? String(m.scanMode).slice(0, 24) : undefined,
        nutritionVerdict: m?.nutritionVerdict || null,
        suggestedGroceryItems: Array.isArray(m?.suggestedGroceryItems) ? m.suggestedGroceryItems.slice(0, 6) : [],
        chefShareText: m?.chefShareText ? String(m.chefShareText).slice(0, 800) : null,
        followUps: Array.isArray(m?.followUps) ? m.followUps.slice(0, 3) : [],
      }));
    }

    if (body?.anthropometrics && typeof body.anthropometrics === 'object') {
      const a = body.anthropometrics;
      updatePayload.anthropometrics = {
        age: Math.max(12, Math.min(110, Number(a.age) || 0)),
        sex: String(a.sex || 'male').toLowerCase().startsWith('f') ? 'female' : 'male',
        heightCm: Math.max(100, Math.min(240, Number(a.heightCm) || 0)),
        weightKg: Math.max(30, Math.min(250, Number(a.weightKg) || 0)),
        goalWeightKg: a.goalWeightKg ? Math.max(30, Math.min(250, Number(a.goalWeightKg))) : null,
        activityLevel: ['sedentary', 'light', 'moderate', 'active'].includes(String(a.activityLevel || '').toLowerCase())
          ? String(a.activityLevel).toLowerCase()
          : 'light',
      };
    }

    if (body?.rawGsa24Snps && typeof body.rawGsa24Snps === 'object') {
      const cleanSnps = {};
      Object.entries(body.rawGsa24Snps)
        .slice(0, 120)
        .forEach(([k, v]) => {
          const rs = String(k || '').trim().toLowerCase();
          const gt = String(v || '').trim().toUpperCase();
          if (/^rs\d{2,12}$/.test(rs) && /^[ACGTDI-]{1,4}$/.test(gt)) {
            cleanSnps[rs] = gt;
          }
        });
      if (Object.keys(cleanSnps).length > 0) {
        updatePayload.rawGsa24Snps = cleanSnps;
      }
    }

    if (body?.bloodLabs && typeof body.bloodLabs === 'object') {
      const ALLOWED_LAB_KEYS = ['homocysteine', 'vitamin_d_25oh', 'hba1c', 'apob', 'ferritin'];
      const cleanLabs = {};
      ALLOWED_LAB_KEYS.forEach((key) => {
        const raw = body.bloodLabs[key];
        if (raw === '' || raw === null || raw === undefined) return;
        const num = Number(raw);
        if (Number.isFinite(num) && num > 0 && num <= 2000) {
          cleanLabs[key] = Math.round(num * 100) / 100;
        }
      });
      updatePayload.bloodLabs = cleanLabs;
    }

    if (adminDb) {
      await adminDb
        .collection('genomic_reports')
        .doc(sampleCode)
        .collection('portal_state')
        .doc('profile')
        .set(updatePayload, { merge: true });
      if (updatePayload.anthropometrics || updatePayload.rawGsa24Snps || updatePayload.bloodLabs) {
        await adminDb
          .collection('genomic_reports')
          .doc(sampleCode)
          .set(
            {
              ...(updatePayload.anthropometrics ? { anthropometrics: updatePayload.anthropometrics } : {}),
              ...(updatePayload.rawGsa24Snps ? { rawGsa24Snps: updatePayload.rawGsa24Snps } : {}),
              ...(updatePayload.bloodLabs ? { bloodLabs: updatePayload.bloodLabs } : {}),
            },
            { merge: true }
          );
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.warn('[/api/genomics/patient-state] POST warning:', err.message);
    return NextResponse.json({ ok: false, error: 'Failed to save patient state' }, { status: 500 });
  }
}
