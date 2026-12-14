/* Atlas Health — UI Component Library barrel */
import './ui.css';

/* New design-system components */
export { default as Button } from './Button';
export { default as Card, CardHeader, CardContent, CardTitle, CardDescription, CardFooter } from './Card';
export { default as MetricCard } from './MetricCard';
export { default as Badge } from './Badge';
export { default as Modal } from './Modal';
export { default as Skeleton } from './Skeleton';
export { default as EmptyState } from './EmptyState';
export { default as InlineAlert } from './InlineAlert';
export { default as DataTable } from './DataTable';
export { default as Sidebar } from './Sidebar';
export { default as Header } from './Header';
export { default as Tabs } from './Tabs';
export { default as TextField } from './TextField';
export { default as Select } from './Select';
export { default as Toggle } from './Toggle';
export { default as Checkbox } from './Checkbox';
export { default as StatusChip } from './StatusChip';
export { default as StatusBadge } from './StatusBadge';
export { default as RoleBadge } from './RoleBadge';
export { default as CopyableId } from './CopyableId';
export { default as CopyActionButton } from './CopyActionButton';
export { default as OptionChipGroup } from './OptionChipGroup';
export { default as FilterBar } from './FilterBar';
export { default as Autocomplete } from './Autocomplete';
export { default as SearchableSelect } from './SearchableSelect';
export { default as AccountManagerSelect } from './AccountManagerSelect';
export { default as CountrySelect } from './CountrySelect';
export { default as CanonicalGoalSelect } from './CanonicalGoalSelect';
export { default as CanonicalAllergySelect } from './CanonicalAllergySelect';
export { default as UniversalForm } from '../shared/UniversalFormDrawer';
export { default as AppActionGroup } from './AppActionGroup';
export { default as KpiScopeBar } from './KpiScopeBar';

/* Legacy GCP-style components (preserved for backward compatibility) */
export { default as GcpButton } from './GcpButton';

/* Search & Loading */
export { default as GlobalSearchBar } from './GlobalSearchBar';
export { default as DataTableSkeleton } from './skeletons/DataTableSkeleton';
export { default as GridSkeleton } from './skeletons/GridSkeleton';
export { default as GcpSideDrawer } from './GcpSideDrawer';
export { default as StandardDrawer } from './StandardDrawer';
export { default as HighDensityDrawer } from './HighDensityDrawer';
export { default as LinkableId } from './LinkableId';
export { default as TabSkeleton } from './TabSkeleton';
export { default as SupplierSelect } from './SupplierSelect';
export { default as QuoteQuickActionDropdown } from './QuoteQuickActionDropdown';
export { default as UnifiedFiltersDrawer } from './UnifiedFiltersDrawer';
export { default as ComponentErrorBoundary } from './ComponentErrorBoundary';
export { default as UniversalShareDrawer } from './UniversalShareDrawer';
export { default as AIContextBadge } from './AIContextBadge';
export { default as GcpTableToolbar } from './GcpTableToolbar';
export { default as GcpActiveRecommender } from './GcpActiveRecommender';

/* Owned Radix/cmdk GCP Primitives */
export * from './primitives';

