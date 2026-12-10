export interface SeoConfig {
  title?: string;
  description?: string;
  noindex?: boolean;
}

const DEFAULT_ROBOTS =
  'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Synchronizes document title, canonical URL, OpenGraph URL, and robots meta
 * for client-side navigation without rendering any visible UI.
 */
export function syncDocumentSeo(config: SeoConfig = {}): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  if (config.title) {
    document.title = config.title;
  }

  if (config.description) {
    upsertMeta('name', 'description', config.description);
  }

  upsertMeta('name', 'robots', config.noindex ? 'noindex, nofollow' : DEFAULT_ROBOTS);

  const normalizedPath = window.location.pathname === '/' ? '/' : window.location.pathname.replace(/\/+$/, '');
  const canonicalUrl = `${window.location.origin}${normalizedPath}`;
  upsertCanonical(canonicalUrl);
  upsertMeta('property', 'og:url', canonicalUrl);
  upsertMeta('name', 'twitter:url', canonicalUrl);
}
