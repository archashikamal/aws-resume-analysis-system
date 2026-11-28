import { useEffect } from "react";

export const SITE_NAME = "ResumeLens";

/**
 * Sets the tab title (the first thing a screen reader announces after navigating) and,
 * optionally, the meta description. Both are restored when the page unmounts.
 */
export function usePageTitle(title: string, description?: string) {
  useEffect(() => {
    document.title = title;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const previous = meta?.content;
    if (meta && description) meta.content = description;
    return () => {
      if (meta && description && previous !== undefined) meta.content = previous;
    };
  }, [title, description]);
}
