'use client';

import dynamic from 'next/dynamic';

// Floating extras that are never needed for the first paint: load them after the page is
// interactive so their code isn't part of every page's initial JavaScript.
const AccessibilityWidget = dynamic(() => import('./accessibility-widget').then((m) => m.AccessibilityWidget), { ssr: false });
const CompareBar = dynamic(() => import('./compare-bar').then((m) => m.CompareBar), { ssr: false });
const InstallPrompt = dynamic(() => import('./install-prompt').then((m) => m.InstallPrompt), { ssr: false });

export function DeferredWidgets() {
  return (
    <>
      <CompareBar />
      <InstallPrompt />
      <AccessibilityWidget />
    </>
  );
}
