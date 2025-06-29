"use client";
import { useEffect } from "react";

export default function RegisterServiceWorker() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      let registered = false;
      const register = () => {
        if (registered) return;
        registered = true;
        navigator.serviceWorker.getRegistrations().then(registrations => {
          const alreadyRegistered = registrations.some(reg =>
            reg.scope === window.location.origin + '/'
          );
          if (alreadyRegistered) {
            console.log("Un service worker est déjà actif pour ce scope.");
            return;
          }
          console.log("Tentative d'enregistrement du service worker...");
          navigator.serviceWorker.register("/sw-custom.js").then((registration) => {
            console.log("Service worker enregistré !", registration);
            
            registration.addEventListener('updatefound', () => {
              const newWorker = registration.installing;
              if (newWorker) {
                newWorker.addEventListener('statechange', () => {
                  if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
                    console.log('Nouvelle version du service worker disponible');
                    if (confirm('Une nouvelle version est disponible. Voulez-vous recharger la page ?')) {
                      window.location.reload();
                    }
                  }
                });
              }
            });
          }).catch(err => {
            console.error("Service worker registration failed:", err);
          });
        });
      };
      if (document.readyState === "complete") {
        register();
      } else {
        window.addEventListener("load", register);
        return () => {
          window.removeEventListener("load", register);
        };
      }
    } else {
      console.warn("Service worker non supporté par ce navigateur.");
    }
  }, []);
  return null;
} 