// Main layout component that wraps all pages
// Provides consistent structure, navigation, and styling
// Updated: 2024-12-19 - Removed Mixpanel analytics

import type { Child } from 'hono/jsx';
import { SITE_CONFIG } from '@listentomore/config';
import type { User } from '@listentomore/db';
import { globalStyles } from '../../styles/globals';
import { jsonForInlineScript } from '../../utils/inline-script';
import { NavBar } from './NavBar';
import { Banner } from './Banner';

interface LayoutProps {
  children: Child;
  title?: string;
  description?: string;
  image?: string;
  /** Absolute canonical URL (no query string). Also used for og:url. */
  url?: string;
  /** Keep this page out of search indexes while still following its links. */
  noindex?: boolean;
  internalToken?: string;
  currentUser?: User | null;
}

// Default fallback image for social sharing
const DEFAULT_OG_IMAGE = 'https://file.elezea.com/listentomore-og.png';

export function Layout({ children, title, description, image, url, noindex, internalToken, currentUser }: LayoutProps) {
  const pageTitle = title ? `${title} | ${SITE_CONFIG.name}` : SITE_CONFIG.name;
  const pageDescription = description || SITE_CONFIG.description;
  const ogImage = image || DEFAULT_OG_IMAGE;

  return (
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{pageTitle}</title>
        <meta name="description" content={pageDescription} />
        {url && <link rel="canonical" href={url} />}
        {noindex && <meta name="robots" content="noindex, follow" />}

        {/* Open Graph */}
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content={SITE_CONFIG.name} />
        <meta property="og:image" content={ogImage} />
        <meta property="og:image:width" content="640" />
        <meta property="og:image:height" content="640" />
        <meta property="og:image:type" content="image/jpeg" />
        {url && <meta property="og:url" content={url} />}

        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={pageDescription} />
        <meta name="twitter:image" content={ogImage} />

        {/* Favicons */}
        <link rel="shortcut icon" type="image/x-icon" href="/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />

        {/* PWA */}
        <link rel="manifest" href="/manifest.json" />
        <meta name="theme-color" content="#fafafa" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#121212" media="(prefers-color-scheme: dark)" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />

        {/* Global Styles */}
        <style dangerouslySetInnerHTML={{ __html: globalStyles }} />

        {/* Markdown parser for AI summaries */}
        <script src="https://cdn.jsdelivr.net/npm/marked/lib/marked.umd.js"></script>

        {/* Theme Script - runs before render to prevent flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var theme = localStorage.getItem('theme');
                  if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                    document.documentElement.setAttribute('data-theme', 'dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />

        {/* Auth flag - always set for client-side gating */}
        <script dangerouslySetInnerHTML={{ __html: `window.__IS_AUTHENTICATED__ = ${!!currentUser};` }} />

        {/* Internal API Token - for progressive loading fetch calls */}
        {internalToken && (
          <script
            dangerouslySetInnerHTML={{
              __html: `
                window.__INTERNAL_TOKEN__ = ${jsonForInlineScript(internalToken)};
                window.internalFetch = function(url, options) {
                  options = options || {};
                  options.headers = options.headers || {};
                  options.headers['X-Internal-Token'] = window.__INTERNAL_TOKEN__;
                  return fetch(url, options);
                };
              `,
            }}
          />
        )}
      </head>
      <body>
        <NavBar currentUser={currentUser} />
        <Banner />

        <main class="main-content">{children}</main>

        <footer class="footer">
          <p>
            Built with 🎧 by <a href="https://elezea.com" target="_blank" rel="noopener noreferrer">Rian van der Merwe</a>
            <br />
            <a href="https://github.com/rianvdm/listentomore/issues" target="_blank" rel="noopener noreferrer">
              Submit a bug
            </a>
            {' | '}
            <a href="https://github.com/rianvdm/listentomore/releases" target="_blank" rel="noopener noreferrer">
              Release notes
            </a>
            {' | '}
            <a href="/privacy">Privacy</a>
            {' | '}
            <a href="/terms">Terms</a>
          </p>
        </footer>

        {/* Banner Dismiss Script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var banner = document.getElementById('announcement-banner');
                if (!banner) return;
                var expires = banner.getAttribute('data-expires');
                if (expires && new Date(expires + 'T23:59:59') < new Date()) return;
                var id = banner.getAttribute('data-banner-id');
                var key = 'banner-dismissed-' + id;
                if (localStorage.getItem(key)) return;
                banner.style.display = '';
                var btn = banner.querySelector('.banner-dismiss');
                if (btn) {
                  btn.addEventListener('click', function() {
                    banner.style.display = 'none';
                    localStorage.setItem(key, '1');
                  });
                }
              })();
            `,
          }}
        />

        {/* Theme Toggle Script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var toggle = document.getElementById('theme-toggle');
                if (!toggle) return;

                function updateIcon() {
                  var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
                  toggle.textContent = isDark ? '☀️' : '🌙';
                  toggle.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
                }

                toggle.addEventListener('click', function() {
                  var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
                  var newTheme = isDark ? 'light' : 'dark';
                  document.documentElement.setAttribute('data-theme', newTheme === 'dark' ? 'dark' : '');
                  localStorage.setItem('theme', newTheme);
                  updateIcon();
                });

                updateIcon();
              })();
            `,
          }}
        />

        {/* User Menu Dropdown Script */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                var toggle = document.getElementById('user-menu-toggle');
                var dropdown = document.getElementById('user-dropdown');
                if (!toggle || !dropdown) return;

                toggle.addEventListener('click', function(e) {
                  e.stopPropagation();
                  dropdown.classList.toggle('open');
                });

                document.addEventListener('click', function(e) {
                  if (!dropdown.contains(e.target) && !toggle.contains(e.target)) {
                    dropdown.classList.remove('open');
                  }
                });
              })();
            `,
          }}
        />
      </body>
    </html>
  );
}

export default Layout;
