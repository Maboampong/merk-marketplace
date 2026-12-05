Homepage growth update
- Responsive preloaded composite hero (one image instead of five); no blocking page rendering.
- Local illustrated category atlas covers all 43 categories shown in the supplied screenshots. New unknown categories use the Other icon until mapped.
- Clean transparent skyline without SVG colour filter.
- Fresh feed shows eight cards; nonempty category shelves show up to eight each, with View all links. Shelves reflect the existing latest 100 active listings query, not the entire database. Older inventory remains accessible through search.
- First four cards eager-load; below-fold cards lazy-load. Product title contrast fixed.
- JSX syntax checked with TypeScript parser. Full Vite build unavailable because npm dependencies were not cached in the environment. Verify Vercel preview before production deployment.
