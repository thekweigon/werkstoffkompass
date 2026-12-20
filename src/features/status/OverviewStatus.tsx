import { CatalogCheckButton } from './CatalogCheckButton';
import { CatalogStatusLine } from './CatalogStatusLine';
import { useManualCheck } from './useManualCheck';

/** Composition point for the status area of the overview (US-007 status line, US-008 manual check). */
export function OverviewStatus() {
  const check = useManualCheck();
  return (
    <>
      <CatalogStatusLine silent={check.silent} />
      <CatalogCheckButton check={check} />
    </>
  );
}
