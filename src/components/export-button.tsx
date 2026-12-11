"use client";

import { useState } from "react";
import { useLanguage } from "@/components/language-provider";

/**
 * Export is a download, not a page. Fetching the document here means a failed
 * request says so in a fixed status chip instead of navigating the tab to a
 * JSON error, and a success is a real file the browser saves.
 *
 * The chip is fixed so progress and errors never widen the header row, which
 * has no room to spare on a laptop.
 */
export function ExportButton() {
  const { t } = useLanguage();
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState("");

  async function download() {
    if (working) {
      return;
    }
    setWorking(true);
    setMessage(t("export.preparing"));

    try {
      const response = await fetch("/api/export", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });

      if (response.status === 401) {
        setMessage(t("export.signInAgain"));
        return;
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!response.ok || !contentType.includes("application/json")) {
        setMessage(t("export.failed"));
        return;
      }

      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") ?? "";
      const filename =
        /filename="([^"]+)"/.exec(disposition)?.[1] ?? "again-archive.json";

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 0);

      setMessage(t("export.downloaded"));
    } catch {
      setMessage(t("export.failed"));
    } finally {
      setWorking(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={download}
        disabled={working}
        aria-busy={working}
        className="text-xs uppercase tracking-widest text-zinc-500 underline-offset-4 hover:underline disabled:opacity-60 dark:text-zinc-400"
      >
        {t("export.label")}
      </button>
      {message ? (
        <span
          role="status"
          aria-live="polite"
          className="fixed bottom-4 right-4 z-50 rounded-md bg-zinc-900 px-3 py-2 text-xs text-zinc-50 shadow-lg dark:bg-zinc-50 dark:text-zinc-900"
        >
          {message}
        </span>
      ) : null}
    </>
  );
}
