import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import fs from 'fs'
import path from 'path'
import { publicPaths, redirectPaths } from './src/seo.js'

// Charger manuellement les variables .env dans process.env pour le serveur de dev local
try {
  const envPath = path.resolve(process.cwd(), '.env');
  if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8');
    envConfig.split(/\r?\n/).forEach(line => {
      const parts = line.split('=');
      if (parts.length >= 2) {
        const key = parts[0].trim();
        const value = parts.slice(1).join('=').trim().replace(/^['"]|['"]$/g, '');
        if (key && !key.startsWith('#')) {
          process.env[key] = value;
        }
      }
    });
  }
} catch (e) {
  console.error("Impossible de charger le fichier .env dans vite.config.js :", e);
}

let contactHandler; // formulaire de contact du serveur de dev

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'prerendered-preview',
      configurePreviewServer(server) {
        // Vite's SPA fallback otherwise serves the home HTML for every deep link.
        server.middlewares.use((req, res, next) => {
          if (!['GET', 'HEAD'].includes(req.method)) return next();
          const url = new URL(req.url, 'http://localhost');
          const pathname = url.pathname;
          if (redirectPaths[pathname]) {
            res.writeHead(301, { Location: redirectPaths[pathname] + (['/game', '/devlog'].includes(pathname) ? url.search : '') });
            return res.end();
          }
          if (pathname !== '/' && pathname.endsWith('/')) {
            res.writeHead(301, { Location: pathname.replace(/\/+$/, '') + url.search });
            return res.end();
          }
          const known = publicPaths.includes(pathname) || pathname === '/portfolio/admin';
          const isDocument = known || (!pathname.startsWith('/api/') && (!path.extname(pathname) || path.extname(pathname) === '.html'));
          if (!isDocument) return next();
          const filename = known ? path.join(server.config.build.outDir, pathname.slice(1), 'index.html') : path.join(server.config.build.outDir, '404.html');
          if (!fs.existsSync(filename)) return next();
          res.statusCode = known ? 200 : 404;
          res.setHeader('Content-Type', 'text/html; charset=utf-8');
          if (pathname === '/portfolio/admin') res.setHeader('X-Robots-Tag', 'noindex, follow');
          return res.end(req.method === 'HEAD' ? undefined : fs.readFileSync(filename));
        });
      },
    },
    {
      name: 'api-contact-middleware',
      configureServer(server) {
        server.middlewares.use(async (req, res, next) => {
          const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
          const pathname = parsedUrl.pathname;

          // 1. Contact Form API Interception
          if (pathname === '/api/contact' && req.method === 'POST') {
            try {
              let body = '';
              req.on('data', chunk => {
                body += chunk;
              });
              req.on('end', async () => {
                try {
                  const parsedBody = JSON.parse(body);
                  
                  // Mock req & res for local Vercel handler
                  const mockReq = {
                    method: 'POST',
                    body: parsedBody
                  };
                  
                  const mockRes = {
                    status(code) {
                      res.statusCode = code;
                      return this;
                    },
                    json(data) {
                      res.setHeader('Content-Type', 'application/json');
                      res.end(JSON.stringify(data));
                      return this;
                    }
                  };

                  const { createContactHandler } = await import('./api/contact/handler.js');
                  contactHandler ??= createContactHandler(); // une seule fois : il garde en mémoire les limites
                  await contactHandler(mockReq, mockRes);
                } catch (err) {
                  console.error("Erreur d'exécution de l'API locale contact :", err);
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: err.message }));
                }
              });
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: err.message }));
            }
          } 
          // 2. Portfolio Blog API Interception (GET, POST, DELETE)
          else if (pathname.startsWith('/api/posts')) {
            try {
              let body = '';
              req.on('data', chunk => {
                body += chunk;
              });
              req.on('end', async () => {
                try {
                  const parsedBody = body ? JSON.parse(body) : {};
                  
                  // Mock req & res for local Vercel handler
                  const mockReq = {
                    method: req.method,
                    url: req.url,
                    headers: req.headers,
                    query: Object.fromEntries(parsedUrl.searchParams),
                    body: parsedBody
                  };
                  
                  const mockRes = {
                    status(code) {
                      res.statusCode = code;
                      return this;
                    },
                    json(data) {
                      res.setHeader('Content-Type', 'application/json');
                      res.end(JSON.stringify(data));
                      return this;
                    },
                    setHeader(name, value) {
                      res.setHeader(name, value);
                      return this;
                    },
                    send(data) {
                      res.end(data);
                      return this;
                    },
                    end(data) {
                      res.end(data);
                      return this;
                    }
                  };

                  // Dynamically import posts.js API route handler
                  const { default: handler } = await import('./api/posts.js');
                  await handler(mockReq, mockRes);
                } catch (err) {
                  console.error("Erreur d'exécution de l'API locale posts :", err);
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: err.message }));
                }
              });
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: err.message }));
            }
          } 
          // 3. Media Upload API Interception (/api/upload)
          else if (pathname.startsWith('/api/upload')) {
            try {
              let body = '';
              req.on('data', chunk => {
                body += chunk;
              });
              req.on('end', async () => {
                try {
                  const parsedBody = body ? JSON.parse(body) : {};
                  
                  const mockReq = {
                    method: req.method,
                    url: req.url,
                    headers: req.headers,
                    body: parsedBody
                  };
                  
                  const mockRes = {
                    status(code) {
                      res.statusCode = code;
                      return this;
                    },
                    json(data) {
                      res.setHeader('Content-Type', 'application/json');
                      res.end(JSON.stringify(data));
                      return this;
                    },
                    setHeader(name, value) {
                      res.setHeader(name, value);
                      return this;
                    },
                    end(data) {
                      res.end(data);
                      return this;
                    }
                  };

                  const { default: handler } = await import('./api/upload.js');
                  await handler(mockReq, mockRes);
                } catch (err) {
                  console.error("Erreur d'exécution de l'API locale upload :", err);
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: err.message }));
                }
              });
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: err.message }));
            }
          }
          // 4. Settings API Interception (/api/settings)
          else if (pathname.startsWith('/api/settings')) {
            try {
              let body = '';
              req.on('data', chunk => {
                body += chunk;
              });
              req.on('end', async () => {
                try {
                  const parsedBody = body ? JSON.parse(body) : {};
                  
                  const mockReq = {
                    method: req.method,
                    url: req.url,
                    headers: req.headers,
                    query: Object.fromEntries(parsedUrl.searchParams),
                    body: parsedBody
                  };
                  
                  const mockRes = {
                    status(code) {
                      res.statusCode = code;
                      return this;
                    },
                    json(data) {
                      res.setHeader('Content-Type', 'application/json');
                      res.end(JSON.stringify(data));
                      return this;
                    },
                    setHeader(name, value) {
                      res.setHeader(name, value);
                      return this;
                    },
                    end(data) {
                      res.end(data);
                      return this;
                    }
                  };

                  const { default: handler } = await import('./api/settings.js');
                  await handler(mockReq, mockRes);
                } catch (err) {
                  console.error("Erreur d'exécution de l'API locale settings :", err);
                  res.statusCode = 500;
                  res.setHeader('Content-Type', 'application/json');
                  res.end(JSON.stringify({ error: err.message }));
                }
              });
            } catch (err) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: err.message }));
            }
          }
          // 5. Static files & assets pass-through
          else {
            next();
          }
        });
      }
    }
  ],
})
