import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import JSZip from 'jszip';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PROJECT_ROOT = path.resolve(__dirname, 'spring-boot-project');
const isProd = process.env.NODE_ENV === 'production';

interface ProjectFileEntry {
  path: string;
  size: number;
  language: string;
}

function detectLanguage(filePath: string): string {
  if (filePath.endsWith('.java')) return 'java';
  if (filePath.endsWith('.html')) return 'html';
  if (filePath.endsWith('.xml')) return 'xml';
  if (filePath.endsWith('.sql')) return 'sql';
  if (filePath.endsWith('.properties')) return 'properties';
  if (filePath.endsWith('.css')) return 'css';
  if (filePath.endsWith('.md')) return 'markdown';
  return 'text';
}

function collectFiles(dir: string, base: string = dir): ProjectFileEntry[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const results: ProjectFileEntry[] = [];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, base));
    } else if (entry.isFile()) {
      const relative = path.relative(base, fullPath).replace(/\\/g, '/');
      const stat = fs.statSync(fullPath);
      results.push({
        path: relative,
        size: stat.size,
        language: detectLanguage(relative),
      });
    }
  }

  return results.sort((a, b) => a.path.localeCompare(b.path));
}

function resolveSafeProjectFile(requestedPath: string): string | null {
  if (!requestedPath || requestedPath.includes('\0')) return null;
  const normalized = path.normalize(requestedPath).replace(/^(\.\.(\/|\\|$))+/, '');
  const resolved = path.resolve(PROJECT_ROOT, normalized);
  if (!resolved.startsWith(PROJECT_ROOT + path.sep)) return null;
  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) return null;
  return resolved;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json());

  app.get('/api/project/files', (_req: Request, res: Response) => {
    const files = collectFiles(PROJECT_ROOT);
    res.json({
      projectName: 'crime-records-management-system',
      stack: ['Java 21', 'Spring Boot 3.3.5', 'MySQL 8', 'Hibernate ORM', 'Spring Security 6', 'Thymeleaf'],
      fileCount: files.length,
      files,
    });
  });

  app.get('/api/project/file', (req: Request, res: Response) => {
    const requested = typeof req.query.path === 'string' ? req.query.path : '';
    const safePath = resolveSafeProjectFile(requested);
    if (!safePath) {
      res.status(404).json({ error: 'File not found in Spring Boot project.' });
      return;
    }
    const content = fs.readFileSync(safePath, 'utf-8');
    res.json({
      path: path.relative(PROJECT_ROOT, safePath).replace(/\\/g, '/'),
      language: detectLanguage(safePath),
      content,
    });
  });

  app.get('/api/project/download', async (_req: Request, res: Response) => {
    try {
      const files = collectFiles(PROJECT_ROOT);
      const zip = new JSZip();
      const folder = zip.folder('crime-records-management-system');
      if (!folder) {
        res.status(500).json({ error: 'Failed to create zip archive.' });
        return;
      }

      for (const file of files) {
        const safePath = resolveSafeProjectFile(file.path);
        if (safePath) {
          folder.file(file.path, fs.readFileSync(safePath));
        }
      }

      const buffer = await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' });
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', 'attachment; filename="crime-records-spring-boot.zip"');
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
    } catch (err) {
      console.error('ZIP export failed:', err);
      res.status(500).json({ error: 'Could not generate project ZIP.' });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
