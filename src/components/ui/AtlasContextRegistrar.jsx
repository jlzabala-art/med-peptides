/**
 * AtlasContextRegistrar — thin "use client" leaf component.
 *
 * Purpose: inject a minimal Atlas AI context into pages that are Server Components
 * and therefore cannot call useRegisterAtlasContext directly (hooks require "use client").
 *
 * Usage in a Server Component page:
 *   import AtlasContextRegistrar from '@/components/ui/AtlasContextRegistrar';
 *   // inside JSX:
 *   <AtlasContextRegistrar label="Guide Title" page="guide-slug" />
 *
 * This satisfies Regla #69 (GlobalBottomStickyBar always visible) for static/editorial
 * pages that do not register context via useRegisterAtlasContext themselves.
 */
'use client';

import { useRegisterAtlasContext } from '@/context/AtlasContextProvider';

/**
 * @param {object} props
 * @param {string} props.label   - Display label for Atlas AI context (shown in dock)
 * @param {string} [props.page]  - Slug/identifier for the page (for analytics)
 * @param {boolean} [props.hidden] - If true, hides the dock on this page
 */
export default function AtlasContextRegistrar({ label = 'Atlas Health', page = '', hidden = false }) {
  useRegisterAtlasContext(
    { label, page, hidden },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [label, page, hidden]
  );
  return null; // This component renders nothing — purely side-effect
}
