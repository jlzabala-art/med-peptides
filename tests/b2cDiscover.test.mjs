import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  B2C_GOALS,
  B2C_TRIAGE_QUESTIONS,
  PUBLIC_CERTIFIED_CLINICS,
  evaluateB2cTriage,
  matchCertifiedClinics,
} from '../src/data/b2c/discoverTriageEngine.js';

describe('B2C Discover Triage & Clinic Matching Engine', () => {
  it('defines 3 triage questions with bilingual labels and options', () => {
    assert.equal(B2C_TRIAGE_QUESTIONS.length, 3);
    for (const q of B2C_TRIAGE_QUESTIONS) {
      assert.ok(q.id);
      assert.ok(q.questionEs.length > 0);
      assert.ok(q.questionEn.length > 0);
      assert.ok(Array.isArray(q.options) && q.options.length >= 2);
      for (const opt of q.options) {
        assert.ok(opt.value);
        assert.ok(opt.labelEs);
        assert.ok(opt.labelEn);
      }
    }
  });

  it('evaluates all 3 B2C goals with valid bilingual copy and action links', () => {
    for (const goal of Object.values(B2C_GOALS)) {
      for (const lang of ['es', 'en']) {
        const res = evaluateB2cTriage({
          primaryGoal: goal,
          preference: 'medical_rx',
          hasDna: 'yes_24g',
          lang,
        });
        assert.equal(res.goal, goal);
        assert.ok(res.specialtyTag);
        assert.ok(res.headlineEs && res.headlineEn);
        assert.ok(res.summaryEs && res.summaryEn);
        assert.ok(res.b2bHandoffReasonEs && res.b2bHandoffReasonEn);
        assert.ok(res.primaryAction?.href?.startsWith('/'));
        assert.ok(res.secondaryAction?.href?.startsWith('/'));
      }
    }
  });

  it('matches certified clinics by goal and falls back cleanly', () => {
    const skinClinics = matchCertifiedClinics(PUBLIC_CERTIFIED_CLINICS, B2C_GOALS.SKIN_HAIR);
    assert.ok(skinClinics.length >= 1);
    assert.ok(
      skinClinics.every((c) => Array.isArray(c.specialties) && c.specialties.includes(B2C_GOALS.SKIN_HAIR))
    );

    const allClinics = matchCertifiedClinics(PUBLIC_CERTIFIED_CLINICS, 'unknown_goal');
    assert.equal(allClinics.length, PUBLIC_CERTIFIED_CLINICS.length);
  });

  it('exposes zero private PII (email, phone, uid, pricing) in PUBLIC_CERTIFIED_CLINICS', () => {
    for (const clinic of PUBLIC_CERTIFIED_CLINICS) {
      assert.equal(clinic.email, undefined);
      assert.equal(clinic.phone, undefined);
      assert.equal(clinic.uid, undefined);
      assert.equal(clinic.wholesalePrice, undefined);
      assert.ok(clinic.slug);
      assert.ok(clinic.clinicName);
    }
  });
});
