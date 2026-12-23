import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { collection, getDocs, query, limit, orderBy } from '@/repositories/uiDataRepository';
import { db } from '../firebase';

export const usePatientStore = create(
  persist(
    (set, get) => ({
      patients: [],
      loading: false,
      lastFetched: null,
      error: null,

      fetchPatients: async (forceRefresh = false) => {
        const now = Date.now();
        const state = get();
        // Cache TTL of 10 minutes
        if (!forceRefresh && state.lastFetched && (now - state.lastFetched < 10 * 60 * 1000)) {
          return;
        }

        set({ loading: true, error: null });
        try {
          const q = query(
            collection(db, 'patients'), 
            orderBy('createdAt', 'desc'), 
            limit(300)
          );
          
          const snap = await getDocs(q);
          const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

          set({
            patients: data,
            loading: false,
            lastFetched: now,
          });
        } catch (error) {
          console.error('Failed to fetch patients:', error);
          set({ error: error.message, loading: false });
        }
      },

      invalidateCache: () => {
        set({ lastFetched: null, patients: [] });
      }
    }),
    {
      name: 'patient-storage',
      partialize: (state) => ({
        patients: state.patients,
        lastFetched: state.lastFetched,
      }),
    }
  )
);
