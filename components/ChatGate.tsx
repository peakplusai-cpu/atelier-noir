"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const ChatWidget = dynamic(() => import("@/components/ChatWidget").then((mod) => mod.ChatWidget), {
  ssr: false,
});

/** Loads the assistant only after the server says AI Gateway is configured. */
export function ChatGate() {
  const pathname = usePathname() || "/";
  const staffDesk = pathname.startsWith("/admin");
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (staffDesk) return;
    const controller = new AbortController();
    fetch("/api/chat", { method: "GET", signal: controller.signal, cache: "no-store", credentials: "same-origin" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        if (!data || typeof data !== "object" || !("enabled" in data)) return;
        if ((data as { enabled: unknown }).enabled === true) setEnabled(true);
      })
      .catch(() => {
        /* The rest of the site keeps working when this check fails. */
      });
    return () => controller.abort();
  }, [staffDesk]);

  if (staffDesk || !enabled) return null;
  return <ChatWidget />;
}
