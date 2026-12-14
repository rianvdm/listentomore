// Global CSS styles for Listen To More
// Embedded as a string for Cloudflare Workers SSR

export const globalStyles = `
/* Root Variables and Theme Settings */
:root {
  --c-bg: #fafafa;
  --c-bg-rgb: 250, 250, 250;
  --c-accent: #ff6c00;
  --c-accent-rgb: 255, 108, 0;
  --c-base: #000000;
  --c-base-rgb: 0, 0, 0;
}

[data-theme='dark'] {
  --c-bg: #121212;
  --c-bg-rgb: 18, 18, 18;
  --c-accent: #ffa500;
  --c-accent-rgb: 255, 165, 0;
  --c-base: #ffffff;
  --c-base-rgb: 255, 255, 255;
}

/* Reset and Base Styles */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html {
  font-family: Optima, Candara, 'Noto Sans', source-sans-pro, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  overscroll-behavior-y: auto;
  -webkit-overflow-scrolling: touch;
}

body {
  background-color: var(--c-bg);
  color: var(--c-base);
  min-height: 100vh;
  transition: background-color 0.3s, color 0.3s;
}

/* Typography */
p, .footnote {
  color: var(--c-base);
  margin: 1em auto;
  line-height: 1.4em;
  max-width: 800px;
}

p {
  font-size: 18px;
}

.footnote {
  font-size: 12px;
}

/* Links */
a {
  color: var(--c-accent);
  text-decoration: none;
  transition: opacity 0.2s;
}

a:hover {
  opacity: 0.8;
}

/* Headings */
h1 {
  color: var(--c-accent);
  text-align: center;
  margin: 0.4em 0 0.8em;
  font-size: 2rem;
}

h2, h3, h4 {
  color: var(--c-base);
}

h2 {
  text-align: center;
  margin: 2.2em 0 1em;
  font-size: 1.5rem;
}

h3, h4 {
  text-align: left;
  margin: 2em auto 0.5em;
  max-width: 800px;
}

h4 {
  font-size: 18px;
}

/* Main Content Container */
.main-content {
  padding: 1rem;
  max-width: 900px;
  margin: 0 auto;
}

/* Announcement Banner */
.banner {
  background-color: var(--c-accent);
  color: #000;
  font-size: 14px;
  line-height: 1.4;
}

.banner-content {
  max-width: 900px;
  margin: 0 auto;
  padding: 8px 1rem;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.banner-message a {
  color: #000;
  font-weight: 600;
}

.banner-dismiss {
  background: none;
  border: none;
  color: #000;
  font-size: 20px;
  cursor: pointer;
  padding: 0 4px;
  line-height: 1;
  opacity: 0.8;
  flex-shrink: 0;
}

.banner-dismiss:hover {
  opacity: 1;
}

/* Navigation */
.nav {
  background-color: var(--c-bg);
  border-bottom: 1px solid rgba(var(--c-base-rgb), 0.1);
  position: sticky;
  top: 0;
  z-index: 100;
}

.nav-container {
  max-width: 900px;
  margin: 0 auto;
  padding: 0 1rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 60px;
}

.nav-links {
  display: flex;
  gap: 0.5rem;
  align-items: center;
  flex-wrap: wrap;
}

.nav-link {
  color: var(--c-accent);
  padding: 0.5rem 0.75rem;
  border-radius: 4px;
  font-size: 15px;
  transition: background-color 0.2s;
}

.nav-link:hover {
  background-color: rgba(var(--c-accent-rgb), 0.1);
  opacity: 1;
}

.nav-link.active {
  font-weight: bold;
}

.nav-brand {
  font-weight: bold;
  font-size: 1.1rem;
}

.theme-toggle {
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.5rem;
  font-size: 1.2rem;
  color: var(--c-base);
  transition: opacity 0.2s;
}

.theme-toggle:hover {
  opacity: 0.7;
}

/* User Menu in Nav */
.nav-user-menu {
  position: relative;
  display: inline-block;
}

.nav-user-button {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0.4rem 0.75rem;
  border-radius: 4px;
  color: var(--c-accent);
  font-family: inherit;
  font-size: 15px;
  transition: background-color 0.2s;
}

.nav-user-button:hover {
  background-color: rgba(var(--c-accent-rgb), 0.1);
}

.nav-avatar {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
}

.nav-avatar-placeholder {
  font-size: 1.2rem;
}

.nav-username {
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.nav-dropdown-arrow {
  font-size: 0.7rem;
  opacity: 0.7;
}

.nav-dropdown {
  display: none;
  position: absolute;
  top: 100%;
  right: 0;
  min-width: 180px;
  background-color: var(--c-bg);
  border: 1px solid rgba(var(--c-base-rgb), 0.1);
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  padding: 0.5rem 0;
  z-index: 1000;
  margin-top: 0.25rem;
}

.nav-dropdown.open {
  display: block;
}

.nav-dropdown-item {
  display: block;
  padding: 0.6rem 1rem;
  color: var(--c-base);
  text-decoration: none;
  transition: background-color 0.2s;
}

.nav-dropdown-item:hover {
  background-color: rgba(var(--c-accent-rgb), 0.1);
  color: var(--c-accent);
}

.nav-dropdown-divider {
  border: none;
  border-top: 1px solid rgba(var(--c-base-rgb), 0.1);
  margin: 0.5rem 0;
}

.nav-signin {
  font-weight: 500;
}

/* Dropdown Menu */
.dropdown {
  position: relative;
}

.dropdown-toggle {
  background: none;
  border: none;
  color: var(--c-accent);
  padding: 0.5rem 0.75rem;
  font-size: 15px;
  cursor: pointer;
  font-family: inherit;
}

.dropdown-menu {
  position: absolute;
  top: 100%;
  right: 0;
  background-color: var(--c-bg);
  border: 1px solid rgba(var(--c-base-rgb), 0.1);
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
  min-width: 180px;
  opacity: 0;
  visibility: hidden;
  transform: translateY(-10px);
  transition: opacity 0.2s, transform 0.2s, visibility 0.2s;
  z-index: 200;
}

.dropdown:hover .dropdown-menu,
.dropdown:focus-within .dropdown-menu {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
}

.dropdown-item {
  display: block;
  padding: 0.75rem 1rem;
  color: var(--c-accent);
  width: 100%;
}

.dropdown-item:hover {
  background-color: rgba(var(--c-accent-rgb), 0.1);
  opacity: 1;
}

/* Responsive Navigation */
@media (max-width: 768px) {
  .nav-container {
    flex-wrap: wrap;
    height: auto;
    padding: 0.5rem 1rem;
    gap: 0.5rem;
  }

  .nav-links {
    order: 3;
    width: 100%;
    justify-content: center;
    padding-bottom: 0.5rem;
  }

  .nav-link {
    padding: 0.4rem 0.5rem;
    font-size: 14px;
  }
}

/* Buttons */
.button {
  background-color: var(--c-accent);
  color: var(--c-bg);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  font-weight: bold;
  font-size: 16px;
  font-family: inherit;
  border: none;
  border-radius: 4px;
  padding: 8px 16px;
  cursor: pointer;
  transition: background-color 0.3s, opacity 0.3s;
  min-width: 100px;
}

.button:hover {
  background-color: rgba(var(--c-accent-rgb), 0.85);
}

.button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.button--secondary {
  background-color: transparent;
  border: 2px solid var(--c-accent);
  color: var(--c-accent);
}

.button--secondary:hover {
  background-color: var(--c-accent);
  color: var(--c-bg);
}

.button--small {
  padding: 4px 8px;
  font-size: 14px;
  min-width: 80px;
}

.button--large {
  padding: 12px 20px;
  font-size: 18px;
  min-width: 120px;
}

/* Time Toggle (for user stats page) */
.time-toggle-container {
  text-align: center;
  margin: 3em 0 2em;
}

.time-toggle {
  display: inline-flex;
  background: rgba(var(--c-base-rgb), 0.05);
  border-radius: 8px;
  padding: 4px;
  gap: 4px;
}

.time-toggle-btn {
  padding: 10px 20px;
  border: none;
  background: transparent;
  border-radius: 6px;
  cursor: pointer;
  font-size: 15px;
  font-weight: 500;
  font-family: inherit;
  color: var(--c-base);
  opacity: 0.6;
  transition: all 0.2s ease;
  min-height: 44px;
}

.time-toggle-btn:hover {
  opacity: 0.9;
}

.time-toggle-btn.active {
  background: var(--c-accent);
  color: var(--c-bg);
  opacity: 1;
}

.time-toggle-btn:disabled {
  opacity: 0.3;
  cursor: not-allowed;
}

@media (max-width: 500px) {
  .time-toggle-btn {
    padding: 10px 16px;
    font-size: 14px;
  }
}

/* User Profile Subnavigation */
.profile-nav {
  display: flex;
  justify-content: center;
  gap: 2rem;
  margin: 0 auto 2rem;
  max-width: 800px;
  padding: 0 1rem;
}

.profile-nav-link {
  padding: 0.75rem 0;
  color: var(--c-base);
  opacity: 0.6;
  text-decoration: none;
  font-weight: 500;
  font-size: 16px;
  border-bottom: 2px solid transparent;
  transition: all 0.2s ease;
}

.profile-nav-link:hover {
  opacity: 0.9;
}

.profile-nav-link.active {
  opacity: 1;
  border-bottom-color: var(--c-accent);
  color: var(--c-accent);
}

@media (max-width: 600px) {
  .profile-nav {
    gap: 1.5rem;
  }

  .profile-nav-link {
    font-size: 15px;
  }
}

/* User Profile Header - Static header above tabs */
.profile-header {
  text-align: center;
  margin: 0.5rem auto 1.5rem;
  max-width: 800px;
  padding: 0 1rem;
}

.profile-header h1 {
  font-size: 2rem;
  font-weight: 700;
  margin: 0;
  line-height: 1.2;
}

.profile-header h1 a {
  color: var(--c-base);
  text-decoration: none;
  transition: color 0.2s ease;
}

.profile-header h1 a:hover {
  color: var(--c-accent);
}

/* Optional: Profile picture styles for future use
.profile-picture {
  margin: 1.5rem auto 0;
}

.profile-picture img {
  width: 150px;
  height: 150px;
  border-radius: 50%;
  object-fit: cover;
}
*/

@media (max-width: 600px) {
  .profile-header h1 {
    font-size: 1.75rem;
  }
}

/* Inputs */
.input {
  background-color: var(--c-bg);
  color: var(--c-base);
  border: 2px solid rgba(var(--c-base-rgb), 0.2);
  border-radius: 4px;
  padding: 10px 14px;
  font-size: 16px;
  font-family: inherit;
  width: 100%;
  max-width: 400px;
  transition: border-color 0.2s, box-shadow 0.2s;
}

.input:focus {
  outline: none;
  border-color: var(--c-accent);
  box-shadow: 0 0 0 3px rgba(var(--c-accent-rgb), 0.2);
}

.input::placeholder {
  color: rgba(var(--c-base-rgb), 0.5);
}

/* Search Form */
.search-form,
#search-form {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 0.75rem;
  margin: 2rem auto;
  padding: 0 1rem;
  max-width: 800px;
}

@media (max-width: 600px) {
  .search-form,
  #search-form {
    flex-direction: column;
  }

  .search-form .input,
  #search-form .input {
    max-width: 100%;
  }

  .search-form .button,
  #search-form .button {
    width: 100%;
  }
}

/* Image Text Wrapper (for detail pages) */
.image-text-wrapper {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 1.5rem;
  max-width: 800px;
  margin: 0 auto 2rem;
}

/* The cover or photo with the Spotify logo under it; spotify-art sets the image's radius. */
.detail-cover {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  flex-shrink: 0;
}

.detail-cover > img.spotify-art {
  max-width: 220px;
  height: auto;
  flex-shrink: 0;
}

@media (max-width: 768px) {
  .image-text-wrapper {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .detail-cover {
    align-items: center;
  }

  .image-text-wrapper .no-wrap-text {
    align-self: stretch;
    text-align: left;
  }
}

/* No Wrap Text */
.no-wrap-text {
  flex: 1;
  min-width: 0;
}

.no-wrap-text p {
  margin-top: 0;
  margin-bottom: 0.5em;
  max-width: none;
  line-height: 1.4em;
  font-size: 18px;
}

/* The artist page's Spotify link: set apart from the popular albums list so it doesn't read as one of them. */
.no-wrap-text #popular-albums + p {
  margin-top: 0.8em;
}

.no-wrap-text ul,
.main-content .no-wrap-text ul {
  list-style-type: none;
  padding-left: 0;
  margin: 0;
}

.no-wrap-text li,
.main-content .no-wrap-text li {
  font-size: 16px;
  margin-bottom: 0.1em;
}

/* Track Grid */
.track-grid {
  display: grid;
  gap: 35px;
  max-width: 800px;
  margin: 2rem auto;
  justify-items: center;
  padding: 0 1rem;
}

@media (min-width: 500px) {
  .track-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 750px) {
  .track-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

/* Track Card */
.track {
  border-radius: 5px;
  max-width: 200px;
  width: 100%;
}

.track-image {
  width: 100%;
  aspect-ratio: 1;
  border-radius: 10px;
  object-fit: cover;
  transition: transform 180ms ease-in-out;
}

.track-image:hover {
  transform: translateY(-5px) rotate(-3deg);
}

.track-content {
  margin-top: 8px;
}

.track-artist {
  color: var(--c-accent);
  font-size: 16px;
  margin: 0;
  font-weight: 500;
}

.track-name {
  font-size: 15px;
  margin: 2px 0 0;
  color: var(--c-base);
}

.track-album {
  font-size: 14px;
  margin: 2px 0 0;
  font-style: italic;
  opacity: 0.8;
}

.track-playcount {
  font-size: 14px;
  color: var(--c-base);
  opacity: 0.7;
  margin-top: 4px;
}

.track-subtitle {
  font-size: 13px;
  color: var(--c-accent);
  opacity: 0.85;
  margin-top: 4px;
  font-style: italic;
}

/* Loading Spinner */
.spinner {
  display: inline-block;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.loading-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 3rem;
  gap: 1rem;
  color: var(--c-base);
}

.loading-text {
  font-size: 16px;
  opacity: 0.7;
}

/* Error Message */
.error-message {
  color: #e53935;
  text-align: center;
  padding: 1rem;
  background-color: rgba(229, 57, 53, 0.1);
  border-radius: 4px;
  max-width: 600px;
  margin: 1rem auto;
}

/* Footer */
.footer {
  color: var(--c-base);
  margin: 5em auto 2em;
  text-align: center;
  line-height: 1.5em;
  max-width: 800px;
  padding: 0 1rem;
  opacity: 0.7;
}

.footer p {
  font-size: 14px;
}

.footer a {
  color: var(--c-accent);
}

/* Highlight */
.highlight {
  background-color: var(--c-accent);
  color: var(--c-bg);
  padding: 0 4px;
  border-radius: 4px;
}

/* Select/Dropdown */
.select {
  background-color: var(--c-bg);
  color: var(--c-base);
  border: 2px solid var(--c-accent);
  border-radius: 4px;
  padding: 8px 32px 8px 12px;
  font-size: 16px;
  font-family: inherit;
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml;utf8,<svg fill='%23FF6C00' height='24' viewBox='0 0 24 24' width='24' xmlns='http://www.w3.org/2000/svg'><path d='M7 10l5 5 5-5z'/></svg>");
  background-repeat: no-repeat;
  background-position: right 8px center;
  min-width: 150px;
}

.select:focus {
  outline: none;
  box-shadow: 0 0 0 3px rgba(var(--c-accent-rgb), 0.2);
}

/* Filter Container */
.filter-container {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  margin-bottom: 1rem;
}

.filter-label {
  font-size: 14px;
  color: var(--c-base);
  opacity: 0.8;
}

/* Code Blocks */
code {
  font-family: 'SF Mono', Monaco, 'Courier New', monospace;
  background-color: rgba(var(--c-accent-rgb), 0.1);
  color: var(--c-base);
  padding: 2px 6px;
  border-radius: 3px;
  font-size: 0.9em;
}

pre {
  font-family: 'SF Mono', Monaco, 'Courier New', monospace;
  background-color: rgba(var(--c-accent-rgb), 0.1);
  color: var(--c-base);
  padding: 1rem;
  border-radius: 5px;
  overflow-x: auto;
  line-height: 1.6em;
  white-space: pre-wrap;
}

/* Blockquote */
blockquote {
  border-left: 3px solid var(--c-accent);
  padding: 0 1rem;
  margin: 1rem auto;
  max-width: 800px;
  font-style: italic;
}

/* Artist/Album Detail Styles */
.detail-header {
  display: flex;
  gap: 1.5rem;
  max-width: 800px;
  margin: 2rem auto;
  padding: 0 1rem;
}

.detail-image {
  width: 200px;
  height: 200px;
  border-radius: 10px;
  object-fit: cover;
  flex-shrink: 0;
}

.detail-info {
  flex: 1;
  min-width: 0;
}

.detail-title {
  color: var(--c-accent);
  margin: 0 0 0.5rem;
  text-align: left;
}

.detail-subtitle {
  font-size: 1.2rem;
  color: var(--c-base);
  margin: 0 0 1rem;
}

.detail-meta {
  font-size: 14px;
  opacity: 0.7;
}

@media (max-width: 600px) {
  .detail-header {
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  .detail-title {
    text-align: center;
  }
}

/* Genre Tags */
.genre-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 1rem 0;
}

.genre-tag {
  background-color: rgba(var(--c-accent-rgb), 0.15);
  color: var(--c-accent);
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;
}

/* Streaming Links */
.streaming-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  margin: 1rem 0;
}

.streaming-link {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 8px 14px;
  border: 1px solid rgba(var(--c-base-rgb), 0.2);
  border-radius: 20px;
  font-size: 14px;
  transition: border-color 0.2s, background-color 0.2s;
}

.streaming-link:hover {
  border-color: var(--c-accent);
  background-color: rgba(var(--c-accent-rgb), 0.05);
  opacity: 1;
}

/* Section */
.section {
  margin: 3rem auto;
  max-width: 800px;
  padding: 0 1rem;
}

.section-title {
  margin-bottom: 1.5rem;
}

/* Card */
.card {
  background-color: rgba(var(--c-base-rgb), 0.03);
  border: 1px solid rgba(var(--c-base-rgb), 0.08);
  border-radius: 8px;
  padding: 1.5rem;
  max-width: 800px;
  margin: 1rem auto;
}

/* AI Summary and Citations */
.ai-summary {
  max-width: 800px;
  margin: 0 auto;
}

.ai-summary p {
  margin: 0.8em 0;
  max-width: none;
}

.ai-summary > p:first-child {
  margin-top: 1.5em;
}

.ai-summary div {
  margin: 0;
}

.ai-summary ul {
  margin: 0.5em 0;
  padding-left: 1.5em;
  list-style-type: disc;
}

.ai-summary li {
  font-size: 18px;
  margin-bottom: 0.5em;
  line-height: 1.4em;
}

/* Similar Artists (outside image-text-wrapper) */
#similar-artists {
  max-width: 800px;
  margin: 0 auto;
}

#similar-artists p {
  margin: 1em 0 0.2em;
  max-width: none;
}

#similar-artists ul {
  list-style-type: none;
  padding-left: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.1em;
}

#similar-artists li {
  font-size: 16px;
  margin: 0;
}

/* Genre Grid (for genre search page) */
.genre-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  gap: 1rem;
  max-width: 800px;
  margin: 2rem auto;
  padding: 0 1rem;
}

.genre-card {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background-color: rgba(var(--c-accent-rgb), 0.1);
  border-radius: 8px;
  text-align: center;
  font-weight: 500;
  transition: background-color 0.2s, transform 0.2s;
}

.genre-card:hover {
  background-color: rgba(var(--c-accent-rgb), 0.2);
  transform: translateY(-2px);
  opacity: 1;
}

/* Track List (for recommendations page) */
.track-list {
  max-width: 800px;
  margin: 2rem auto;
  padding: 0 1rem;
}

.track-item {
  display: flex;
  gap: 1.25rem;
  margin-bottom: 1.5rem;
  padding-bottom: 1.5rem;
  border-bottom: 1px solid rgba(var(--c-base-rgb), 0.1);
}

.track-item:last-child {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}

.track-item-image {
  width: 150px;
  height: 150px;
  flex-shrink: 0;
}

.track-item-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  border-radius: 8px;
}

.track-item-image .placeholder-image {
  width: 100%;
  height: 100%;
  background-color: rgba(var(--c-base-rgb), 0.1);
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.track-item-content {
  flex: 1;
  min-width: 0;
}

.track-item-content p {
  margin: 0 0 0.5em;
  max-width: none;
}

.track-item-content p:last-child {
  margin-bottom: 0;
}

.track-links {
  font-size: 14px;
}

.loading-inline {
  font-style: italic;
  animation: pulse 1.5s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.7; }
}

@media (max-width: 500px) {
  .track-item {
    flex-direction: column;
    gap: 0.75rem;
  }

  .track-item-image {
    width: 120px;
    height: 120px;
  }
}

/* Content Lists (for about, legal pages etc) */
.main-content > ul,
.main-content > ol,
.main-content section ul,
.main-content section ol {
  max-width: 800px;
  margin: 1em auto;
  padding-left: 2em;
}

.main-content > ul,
.main-content section ul {
  list-style-type: disc;
}

.main-content > ol,
.main-content section ol {
  list-style-type: decimal;
}

.main-content li {
  font-size: 18px;
  line-height: 1.4em;
  margin-bottom: 0.5em;
}

.main-content li strong {
  color: var(--c-base);
}

/* Utility Classes */
.text-center { text-align: center; }
.text-left { text-align: left; }
.text-right { text-align: right; }
.text-muted { opacity: 0.7; }
.mt-1 { margin-top: 0.5rem; }
.mt-2 { margin-top: 1rem; }
.mt-3 { margin-top: 1.5rem; }
.mt-4 { margin-top: 2rem; }
.mb-1 { margin-bottom: 0.5rem; }
.mb-2 { margin-bottom: 1rem; }
.mb-3 { margin-bottom: 1.5rem; }
.mb-4 { margin-bottom: 2rem; }

/* Visually Hidden (for accessibility) */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}

/* Homepage Hero Section */
.hero {
  text-align: center;
  padding: 2rem 1rem 3rem;
  max-width: 700px;
  margin: 0 auto;
}

.hero-illustration {
  font-size: 4rem;
  line-height: 1;
  margin-bottom: 1.5rem;
  user-select: none;
}

.hero-vinyl {
  display: inline-block;
  animation: spin-slow 8s linear infinite;
  filter: drop-shadow(0 4px 12px rgba(var(--c-accent-rgb), 0.3));
}

@keyframes spin-slow {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.hero h1 {
  font-size: 2.5rem;
  margin: 0 0 0.75rem;
  line-height: 1.2;
}

.hero-subtitle {
  font-size: 1.15rem;
  opacity: 0.85;
  margin: 0 auto 2rem;
  max-width: 500px;
  line-height: 1.5;
}

.hero-cta {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.hero-cta .button {
  padding: 14px 28px;
  font-size: 1.1rem;
}

.hero-secondary-link {
  font-size: 0.95rem;
  opacity: 0.8;
}

@media (max-width: 600px) {
  .hero {
    padding: 1.5rem 1rem 2rem;
  }

  .hero-illustration {
    font-size: 3rem;
  }

  .hero h1 {
    font-size: 1.85rem;
  }

  .hero-subtitle {
    font-size: 1rem;
  }
}

/* Feature Cards */
.features {
  max-width: 800px;
  margin: 0 auto 3rem;
  padding: 0 1rem;
}

.features h2 {
  margin-bottom: 1.5rem;
}

.feature-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 1rem;
}

.feature-card {
  background: rgba(var(--c-base-rgb), 0.03);
  border: 1px solid rgba(var(--c-base-rgb), 0.08);
  border-radius: 12px;
  padding: 1.25rem;
  text-align: left;
  transition: border-color 0.2s, transform 0.2s;
}

.feature-card:hover {
  border-color: rgba(var(--c-accent-rgb), 0.3);
  transform: translateY(-2px);
}

.feature-card-icon {
  font-size: 1.75rem;
  margin-bottom: 0.5rem;
}

.feature-card h3 {
  font-size: 1.1rem;
  margin: 0 0 0.5rem;
  color: var(--c-accent);
}

.feature-card p {
  font-size: 0.95rem;
  margin: 0;
  opacity: 0.8;
  line-height: 1.4;
}

@media (max-width: 500px) {
  .feature-grid {
    grid-template-columns: 1fr;
  }

  .feature-card {
    padding: 1rem;
  }
}

/* Homepage Quick Links (for logged-in users) */
.quick-links {
  display: flex;
  justify-content: center;
  gap: 1rem;
  flex-wrap: wrap;
  margin: 1.5rem auto 2rem;
  padding: 0 1rem;
}

.quick-link {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem 1.25rem;
  background: rgba(var(--c-accent-rgb), 0.1);
  border-radius: 8px;
  font-weight: 500;
  transition: background-color 0.2s;
}

.quick-link:hover {
  background: rgba(var(--c-accent-rgb), 0.2);
  opacity: 1;
}

/* Homepage CTA Box */
.cta-box {
  background: linear-gradient(135deg, rgba(var(--c-accent-rgb), 0.1) 0%, rgba(var(--c-accent-rgb), 0.05) 100%);
  border: 1px solid rgba(var(--c-accent-rgb), 0.2);
  border-radius: 12px;
  padding: 1.5rem;
  text-align: center;
  max-width: 500px;
  margin: 2rem auto;
}

/* The global h3 rule left-aligns headings; CTA boxes centre theirs with the rest of the box */
.cta-box h3 {
  text-align: center;
}

.cta-box p {
  margin: 0 0 1rem;
  font-size: 1rem;
}

.cta-box .button {
  margin: 0;
}

/* About page */
.about-lede {
  text-align: center;
  font-size: 20px;
  max-width: 640px;
}

.about-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  max-width: 800px;
  margin-left: auto;
  margin-right: auto;
}

.about-tile {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border: 1px solid rgba(var(--c-base-rgb), 0.12);
  border-radius: 8px;
  overflow: hidden;
  color: var(--c-base);
  transition: border-color 0.2s;
}

.about-tile:hover {
  border-color: rgba(var(--c-accent-rgb), 0.5);
  opacity: 1;
}

.about-tile img {
  display: block;
  width: 100%;
  height: auto;
  border-bottom: 1px solid rgba(var(--c-base-rgb), 0.12);
}

.about-tile-text {
  display: block;
  padding: 0.75rem 0.9rem 0.9rem;
}

.about-tile-title {
  display: block;
  margin-bottom: 0.25rem;
  color: var(--c-accent);
  font-weight: bold;
  font-size: 17px;
}

.about-tile-description {
  display: block;
  font-size: 15px;
  line-height: 1.4;
  opacity: 0.8;
}

.about-cta {
  text-align: center;
  margin: 1.5rem auto 0.5rem;
}

@media (max-width: 768px) {
  .about-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (max-width: 480px) {
  .about-grid {
    grid-template-columns: 1fr;
  }

  .about-lede {
    font-size: 18px;
  }
}

/* Spotify attribution. Keep this block last: img.spotify-art must win over the
   .track-item-image img and .track-image:hover rules above. */
.spotify-logo {
  display: inline-block;
  line-height: 0;
  margin: 11px 0;
}

.spotify-logo img {
  width: 78px;
  height: auto;
  border-radius: 0;
  max-width: none;
}

.spotify-logo-dark {
  display: none;
}

[data-theme='dark'] .spotify-logo-light {
  display: none;
}

[data-theme='dark'] .spotify-logo-dark {
  display: inline;
}

.spotify-set-line {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  max-width: 800px;
  margin: 1.5rem auto 0;
  /* 1px on top keeps the rule outside the logo's 11px clear space. */
  padding: 1px 1rem 0;
}

/* The rule above the line, inset like the padding so it matches the width of the set it closes. */
.spotify-set-line::before {
  content: '';
  position: absolute;
  top: 0;
  left: 1rem;
  right: 1rem;
  border-top: 1px solid rgba(var(--c-base-rgb), 0.1);
}

.spotify-set-line[hidden] {
  display: none;
}

@media (max-width: 500px) {
  .spotify-set-line {
    flex-direction: column;
    align-items: flex-start;
    gap: 0;
  }
}

img.spotify-art {
  border-radius: 8px;
  transition: none;
}

img.spotify-art:hover {
  transform: none;
}

@media (max-width: 768px) {
  img.spotify-art {
    border-radius: 4px;
  }
}

img.spotify-art--small {
  border-radius: 4px;
}
`;

export default globalStyles;
