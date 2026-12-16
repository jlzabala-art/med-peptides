"use client";

import React, { useMemo, useState, useEffect } from 'react';
import UniversalFormDrawer from '../shared/UniversalFormDrawer';
import { db } from '../../firebase';
import { collection, addDoc, updateDoc, doc, arrayUnion } from '@/repositories/uiDataRepository';
import { useToast } from '../../hooks/useToast';
import { logAction } from '../../services/auditLogger';
import { useAuth } from '../../context/AuthContext';
import { useFirestoreCollection } from '../../hooks/data/useFirestoreCollection';
import ClinicFormDrawer from './clinics/ClinicFormDrawer';

import { approveUserRoleAction } from '../../actions/adminActions';
import { CANONICAL_ROLES, PRICING_MARKETS, normalizeRole, normalizePricingMarket } from '../../constants/roles';
import { AVAILABLE_SCHEDULE_IDS } from '../../constants/roleNavigationRegistry';
import { z } from 'zod';
import { canonicalFormResolver } from '../../schemas/firestoreConverters';

const userFormValidationSchema = z.object({
  fullName: z.string().trim().min(1, 'Full name is required'),
  email: z.string().trim().email('Valid email address is required'),
  roles: z.array(z.string()).min(1, 'At least one role is required'),
});

export default function UserFormDrawer({
  isOpen,
  onClose,
  user = null,
  initialMode = 'view',
  defaultRole = 'guest',
  doctors = [],
  wholesalers = [],
  onSuccess
}) {
  const { user: authUser } = useAuth();
  const { toast } = useToast();

  const isCreating = !user;
  const initialRoles = isCreating ? [normalizeRole(defaultRole || 'guest')] : (user?.roles || (user?.role ? [normalizeRole(user.role)] : [normalizeRole(defaultRole || 'guest')]));
  
  const [currentRoles, setCurrentRoles] = useState(initialRoles);
  const [isClinicDrawerOpen, setIsClinicDrawerOpen] = useState(false);
  const { data: clinics } = useFirestoreCollection('clinics', { limitCount: 100 });

  // Sync state if user or modal open changes
  useEffect(() => {
    if (isOpen) {
      setCurrentRoles(initialRoles);
    }
  }, [isOpen, user, defaultRole]);

  const schema = useMemo(() => {
    const baseSchema = [
      { name: 'fullName', label: 'Full Name', type: 'text', required: true },
      { name: 'email', label: 'Email Address', type: 'email', required: true },
      { name: 'phone', label: 'Phone Number', type: 'text', required: false },
      { 
        name: 'roles', 
        label: 'Roles', 
        type: 'checkbox-group', 
        required: true,
        options: [
          { value: CANONICAL_ROLES.PATIENT, label: 'Patient' },
          { value: CANONICAL_ROLES.DOCTOR, label: 'Physician / Prescriber' },
          { value: CANONICAL_ROLES.MEDICAL_DIRECTOR, label: 'Medical Director' },
          { value: CANONICAL_ROLES.CLINIC, label: 'Clinic / Institution' },
          { value: CANONICAL_ROLES.COMPOUNDING_PHARMACY, label: 'Compounding Pharmacy' },
          { value: CANONICAL_ROLES.DISTRIBUTOR, label: 'Distributor (+15%)' },
          { value: CANONICAL_ROLES.WHOLESALER, label: 'Wholesaler (+15% + 15%)' },
          { value: CANONICAL_ROLES.SUPPLIER, label: 'Supplier / Manufacturer' },
          { value: CANONICAL_ROLES.ACCOUNT_MANAGER, label: 'Account Manager' },
          { value: CANONICAL_ROLES.SALES_AGENT, label: 'Sales Agent' },
          { value: CANONICAL_ROLES.STAFF, label: 'Clinical Staff' },
          { value: CANONICAL_ROLES.GUEST, label: 'Guest (B2C)' },
          { value: CANONICAL_ROLES.ADMIN, label: 'Super Admin' }
        ]
      },
      {
        name: 'market',
        label: 'Pricing Market / Country',
        type: 'select',
        required: false,
        options: PRICING_MARKETS.map((m) => ({
          value: m.id,
          label: `${m.labelEn} (${m.badge})${m.id === 'global' ? ' — Default 15%+15%' : ''}`,
        })),
      },
      {
        name: 'preferredCurrency',
        label: 'Preferred Currency',
        type: 'select',
        required: false,
        options: [
          { value: '', label: 'Auto (By Market)' },
          { value: 'EUR', label: 'EUR (€)' },
          { value: 'USD', label: 'USD ($)' },
          { value: 'AED', label: 'AED' },
          { value: 'QAR', label: 'QAR' },
        ],
      },
      {
        name: 'priceMarkupPercent',
        label: 'Custom Markup Override % (optional — blank uses Role + Market)',
        type: 'number',
        required: false,
      },
      {
        name: 'allowedSchedules',
        label: 'Allowed Price Schedules (optional — blank = all schedules for role)',
        type: 'checkbox-group',
        required: false,
        options: AVAILABLE_SCHEDULE_IDS.map((s) => ({
          value: s.id,
          label: s.labelEn,
        })),
      },
      { 
        name: 'institution', 
        label: 'Institution / Clinic', 
        type: 'searchable-select', 
        required: false,
        placeholder: 'Search clinics...',
        options: [{ value: '', label: 'None' }, ...(clinics || []).map(c => ({ value: c.id, label: c.name || c.legalName || 'Unknown Clinic' }))],
        onCreateNew: () => setIsClinicDrawerOpen(true)
      }
    ];

    if (currentRoles.includes('patient')) {
      baseSchema.push({
        name: 'doctorId',
        label: 'Assigned Physician',
        type: 'searchable-select',
        required: false,
        placeholder: 'Search physicians...',
        options: [{ value: '', label: 'None' }, ...doctors.map(d => ({ value: d.id, label: d.displayName || d.fullName || d.email }))]
      });
    }

    if (currentRoles.includes('doctor') || currentRoles.includes('patient')) {
      baseSchema.push({
        name: 'wholesalerId',
        label: 'Assigned Wholesaler',
        type: 'searchable-select',
        required: false,
        placeholder: 'Search wholesalers...',
        options: [{ value: '', label: 'None' }, ...wholesalers.map(w => ({ value: w.id, label: w.companyName || w.fullName || w.email }))]
      });
    }

    return baseSchema;
  }, [currentRoles, doctors, wholesalers, clinics]);

  const handleSubmit = async (formData) => {
    try {
      const { errors: zodErrors } = await canonicalFormResolver(userFormValidationSchema)(
        {
          fullName: formData.fullName || '',
          email: formData.email || '',
          roles: Array.isArray(formData.roles) && formData.roles.length > 0 ? formData.roles : [defaultRole],
        },
        {},
        { fields: {} }
      );
      if (zodErrors && Object.keys(zodErrors).length > 0) {
        const firstErr = Object.values(zodErrors)[0]?.message || 'Please complete required user fields.';
        toast.error(firstErr);
        return;
      }
      if (isCreating) {
        // Create Logic
        const selectedRoles = Array.isArray(formData.roles) && formData.roles.length > 0 ? formData.roles : [defaultRole];
        const resolvedMarket = normalizePricingMarket(formData.market || 'global');
        const parsedMarkup =
          formData.priceMarkupPercent !== '' && formData.priceMarkupPercent != null && !Number.isNaN(Number(formData.priceMarkupPercent))
            ? Number(formData.priceMarkupPercent)
            : null;
        const newUser = {
          fullName: formData.fullName,
          email: formData.email.toLowerCase(),
          phone: formData.phone || '',
          role: selectedRoles[0], // legacy
          roles: selectedRoles,
          market: resolvedMarket,
          preferredCurrency: formData.preferredCurrency || '',
          ...(parsedMarkup != null ? { priceMarkupPercent: parsedMarkup } : {}),
          allowedSchedules: Array.isArray(formData.allowedSchedules) ? formData.allowedSchedules : [],
          approved: true,
          createdAt: new Date().toISOString(),
          institution: formData.institution || '',
          isArchived: false,
          isDeleted: false,
          assignedDoctorIds: formData.doctorId ? [formData.doctorId] : [],
        };

        const userRef = await addDoc(collection(db, 'users'), newUser);
        const newUserId = userRef.id;

        if (formData.doctorId) {
          const docRel = {
            patientId: newUserId,
            doctorId: formData.doctorId,
            status: 'active',
            initiatedBy: 'admin',
            initiatedByRole: 'admin',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            activatedAt: new Date().toISOString(),
          };
          await addDoc(collection(db, 'doctor_patient_relationships'), docRel);

          const docUserRef = doc(db, 'users', formData.doctorId);
          await updateDoc(docUserRef, { assignedPatientIds: arrayUnion(newUserId) });
        }

        if (formData.wholesalerId) {
          const wsRel = {
            patientId: newUserId,
            doctorId: formData.wholesalerId,
            status: 'active',
            initiatedBy: 'admin',
            initiatedByRole: 'admin',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            activatedAt: new Date().toISOString(),
          };
          await addDoc(collection(db, 'doctor_patient_relationships'), wsRel);
        }

        await logAction(authUser?.uid || 'admin', 'admin', 'ADMIN_CREATE_USER', newUserId, { formData });
        toast.success(`${formData.role} created successfully.`);
      } else {
        // Update Logic
        const userRef = doc(db, 'users', user.id);
        const selectedRoles = Array.isArray(formData.roles) && formData.roles.length > 0 ? formData.roles : [defaultRole];
        
        const resolvedMarket = normalizePricingMarket(formData.market || 'global');
        const parsedMarkup =
          formData.priceMarkupPercent !== '' && formData.priceMarkupPercent != null && !Number.isNaN(Number(formData.priceMarkupPercent))
            ? Number(formData.priceMarkupPercent)
            : null;
        const updates = {
          fullName: formData.fullName,
          email: formData.email.toLowerCase(),
          phone: formData.phone || '',
          role: selectedRoles[0], // legacy
          roles: selectedRoles,
          market: resolvedMarket,
          preferredCurrency: formData.preferredCurrency || '',
          priceMarkupPercent: parsedMarkup,
          allowedSchedules: Array.isArray(formData.allowedSchedules) ? formData.allowedSchedules : [],
          institution: formData.institution || '',
          updatedAt: new Date().toISOString(),
        };

        await updateDoc(userRef, updates);

        // Sync Firebase Auth Custom Claims via Server Action
        try {
          await approveUserRoleAction(user.id, selectedRoles[0]);
        } catch (claimErr) {
          console.warn('[UserFormDrawer] Custom claims sync notice:', claimErr.message);
        }

        await logAction(authUser?.uid || 'admin', 'admin', 'ADMIN_UPDATE_USER', user.id, { updates });
        toast.success(`User updated successfully.`);
      }

      if (onSuccess) onSuccess();
    } catch (err) {
      console.error('Error saving user:', err);
      toast.error(`Failed to save user details.`);
      throw err;
    }
  };

  return (
    <>
      <UniversalFormDrawer
        isOpen={isOpen}
        onClose={onClose}
        title={isCreating ? `Create New ${defaultRole}` : `User Profile`}
        schema={schema}
        initialData={
          user
            ? {
                ...user,
                fullName: user.fullName || user.displayName || '',
                roles: initialRoles,
                market: normalizePricingMarket(user.market || user.countryCode || 'global'),
                preferredCurrency: user.preferredCurrency || '',
                priceMarkupPercent: user.priceMarkupPercent ?? '',
                allowedSchedules: Array.isArray(user.allowedSchedules) ? user.allowedSchedules : [],
              }
            : { roles: [defaultRole], market: 'global', preferredCurrency: '', priceMarkupPercent: '', allowedSchedules: [] }
        }
        initialMode={initialMode}
        onSubmit={handleSubmit}
        onValuesChange={(newValues) => {
          if (newValues.roles) {
            setCurrentRoles(newValues.roles);
          }
        }}
        submitLabel={isCreating ? "Create User" : "Save Changes"}
        width="600px"
      />
      
      <ClinicFormDrawer 
        isOpen={isClinicDrawerOpen}
        onClose={() => setIsClinicDrawerOpen(false)}
        onComplete={(newClinicId) => {
          setIsClinicDrawerOpen(false);
          toast.success("Clinic created successfully. You can now select it from the dropdown.");
        }}
      />
    </>
  );
}
