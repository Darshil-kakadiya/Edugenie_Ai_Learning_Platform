"use client";
import { useEffect } from "react";

export default function ServiceWorkerCleanup() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          registration.unregister().then((success) => {
            if (success) {
              console.log("Stale Service Worker unregistered successfully.");
              // Reload once after clearing to ensure the browser stops requesting sw.js
              window.location.reload();
            }
          });
        }
      });
    }
  }, []);

  return null;
}
