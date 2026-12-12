import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import fs from "fs";

function resolveSiteUrl(): string {
  const raw =
    process.env.VITE_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "") ||
    (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "") ||
    "https://tic-tac-toe-vexlyra.vercel.app";

  const trimmed = raw.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

function seoStaticFilesPlugin(): Plugin {
  const siteUrl = resolveSiteUrl();
  let outDir = "dist";
  let isBuild = false;

  return {
    name: "neon-grid-seo-files",
    configResolved(config) {
      outDir = config.build.outDir || "dist";
      isBuild = config.command === "build";
    },
    transformIndexHtml(html) {
      return html.replace(/__SITE_URL__/g, siteUrl);
    },
    closeBundle() {
      if (!isBuild) return;
      const distPath = path.resolve(__dirname, outDir);
      if (!fs.existsSync(distPath)) return;

      const lastmod = new Date().toISOString().split("T")[0];

      const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;

      const robotsTxt = `User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: Twitterbot
Allow: /

User-agent: facebookexternalhit
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: *
Allow: /

Sitemap: ${siteUrl}/sitemap.xml
`;

      fs.writeFileSync(path.join(distPath, "sitemap.xml"), sitemapXml, "utf-8");
      fs.writeFileSync(path.join(distPath, "robots.txt"), robotsTxt, "utf-8");

      // Inject all Vite-built hashed JS/CSS/font/image assets into dist/sw.js for full offline app-shell caching
      const swPath = path.join(distPath, "sw.js");
      if (fs.existsSync(swPath)) {
        const assetsDir = path.join(distPath, "assets");
        const builtAssets: string[] = [];
        if (fs.existsSync(assetsDir)) {
          const walk = (dir: string, prefix: string) => {
            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
              const full = path.join(dir, entry.name);
              const rel = `${prefix}/${entry.name}`;
              if (entry.isDirectory()) {
                // Skip raw user-uploaded reference screenshots in assets/aistudio
                if (entry.name === "aistudio") continue;
                walk(full, rel);
              } else if (/\.(?:js|mjs|css|woff|woff2|png|jpg|jpeg|webp|svg|ico)$/i.test(entry.name)) {
                builtAssets.push(rel);
              }
            }
          };
          walk(assetsDir, "/assets");
        }

        // Compute deterministic short version hash from built asset list
        let hash = 2166136261;
        for (const item of builtAssets) {
          for (let i = 0; i < item.length; i += 1) {
            hash ^= item.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
          }
        }
        const versionTag = `vexlyra-${(hash >>> 0).toString(36)}`;

        let swContent = fs.readFileSync(swPath, "utf-8");
        swContent = swContent
          .replace('"/*__CACHE_VERSION__*/ngm-pwa-v8"', JSON.stringify(versionTag))
          .replace("/*__PRECACHE_MANIFEST__*/ []", JSON.stringify(builtAssets));
        fs.writeFileSync(swPath, swContent, "utf-8");
      }
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(() => ({
  base: "./",
  server: {
    host: "::",
    port: 3000,
  },
  plugins: [
    react(),
    seoStaticFilesPlugin(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes("node_modules")) return;
          if (id.includes("framer-motion")) return "vendor-motion";
          if (id.includes("@supabase")) return "vendor-supabase";
          if (id.includes("@radix-ui") || id.includes("sonner") || id.includes("lucide-react")) {
            return "vendor-ui";
          }
          if (id.includes("react-dom") || id.includes("react-router") || id.includes("/react/")) {
            return "vendor-react";
          }
        },
      },
    },
  },
}));
