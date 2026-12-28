/** Sets the browser tab title (WCAG 2.4.2); the only place that touches `document.title` (ADR-0005). */
export function setDocumentTitle(title: string): void {
  document.title = title;
}
