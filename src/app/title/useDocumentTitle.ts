import { useEffect } from 'react';
import { setDocumentTitle } from '../../platform';

export function useDocumentTitle(title: string): void {
  useEffect(() => {
    setDocumentTitle(title);
  }, [title]);
}
