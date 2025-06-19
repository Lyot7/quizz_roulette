"use client";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function NetworkStatusHandler() {
  const router = useRouter();
  const pathname = usePathname();
  // Ref pour mémoriser la dernière page en ligne
  const lastOnlinePath = useRef<string>("/");

  useEffect(() => {
    // Mémorise le dernier pathname en ligne (hors /offline)
    if (pathname && pathname !== "/offline") {
      lastOnlinePath.current = pathname;
    }
    
    function handleOnline() {
      if (pathname === "/offline") {
        router.replace(lastOnlinePath.current);
      }
    }
    
    function handleOffline() {
      if (pathname && pathname !== "/offline") {
        router.replace("/offline");
      }
    }
    
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    
    // Vérification immédiate à l'ouverture
    if (!navigator.onLine && pathname && pathname !== "/offline") {
      router.replace("/offline");
    }
    
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [pathname, router]);

  return null;
} 