const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 5500;
const ROOT = process.cwd();
const VERSION_FILE = path.join(ROOT, 'js', 'version.js');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css':  'text/css',
  '.js':   'application/javascript',
  '.json': 'application/json',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif':  'image/gif',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.svg':  'image/svg+xml',
  '.ico':  'image/x-icon',
  '.woff2':'font/woff2',
  '.woff': 'font/woff',
  '.ttf':  'font/ttf',
};

function getMime(filePath) {
  return MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream';
}

function getCacheVersion() {
  try {
    const source = fs.readFileSync(VERSION_FILE, 'utf8');
    const match = source.match(/export\s+const\s+CACHE_VERSION\s*=\s*(\d+)\s*;/);
    return match ? match[1] : '';
  } catch (_) {
    return '';
  }
}

function isLocalAssetUrl(value) {
  return Boolean(value)
    && !/^(?:[a-z][a-z\d+.-]*:|\/\/|#)/i.test(value)
    && !value.startsWith('/cdn-cgi/');
}

function addCacheVersion(value, cacheVersion) {
  if (!cacheVersion || !isLocalAssetUrl(value)) return value;

  const hashIndex = value.indexOf('#');
  const base = hashIndex === -1 ? value : value.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : value.slice(hashIndex);
  const versionParameter = `v=${encodeURIComponent(cacheVersion)}`;

  if (/[?&]v=[^&#]*/i.test(base)) {
    return `${base.replace(/([?&])v=[^&#]*/i, `$1${versionParameter}`)}${hash}`;
  }

  return `${base}${base.includes('?') ? '&' : '?'}${versionParameter}${hash}`;
}

function isVersionableHtmlAsset(value) {
  return isLocalAssetUrl(value)
    && /\.(?:css|js|json|png|jpe?g|gif|webp|avif|svg|ico|woff2?|ttf)(?:[?#]|$)/i.test(value);
}

function rewriteHtmlAssets(source, cacheVersion) {
  return source.replace(
    /(\b(?:href|src)\s*=\s*)(["'])([^"']+)\2/gi,
    (match, prefix, quote, value) => (
      isVersionableHtmlAsset(value)
        ? `${prefix}${quote}${addCacheVersion(value, cacheVersion)}${quote}`
        : match
    ),
  );
}

function rewriteCssAssets(source, cacheVersion) {
  return source.replace(
    /url\(\s*(["']?)([^"')]+)\1\s*\)/gi,
    (match, quote, value) => (
      isLocalAssetUrl(value)
        ? `url(${quote}${addCacheVersion(value, cacheVersion)}${quote})`
        : match
    ),
  );
}

function versionModuleSpecifier(value, cacheVersion) {
  if (!value.startsWith('./') && !value.startsWith('../')) return value;
  return addCacheVersion(value, cacheVersion);
}

function rewriteModuleImports(source, cacheVersion) {
  const rewrite = (match, prefix, value, quote) => (
    `${prefix}${versionModuleSpecifier(value, cacheVersion)}${quote}`
  );

  return source
    .replace(/(\bfrom\s*["'])([^"']+)(["'])/g, rewrite)
    .replace(/(\bimport\s*["'])([^"']+)(["'])/g, rewrite)
    .replace(/(\bimport\s*\(\s*["'])([^"']+)(["'])/g, rewrite);
}

function transformResponse(filePath, data, cacheVersion) {
  const extension = path.extname(filePath).toLowerCase();
  if (!['.html', '.css', '.js'].includes(extension)) return data;

  const source = data.toString('utf8');
  if (extension === '.html') return Buffer.from(rewriteHtmlAssets(source, cacheVersion));
  if (extension === '.css') return Buffer.from(rewriteCssAssets(source, cacheVersion));
  return Buffer.from(rewriteModuleImports(source, cacheVersion));
}

function serveFile(filePath, res, notFoundMsg, cacheVersion) {
  fs.readFile(filePath, (err, data) => {
    if (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
        res.end(notFoundMsg || '404 Not Found');
      } else {
        res.writeHead(500, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' });
        res.end('500 Internal Server Error');
      }
      return;
    }

    res.writeHead(200, {
      'Content-Type': getMime(filePath),
      'Cache-Control': 'no-store, max-age=0, must-revalidate',
      Pragma: 'no-cache',
      Expires: '0',
    });
    res.end(transformResponse(filePath, data, cacheVersion));
  });
}

const server = http.createServer((req, res) => {
  const requestUrl = new URL(req.url, 'http://localhost');
  let url = requestUrl.pathname;
  const requestedVersion = requestUrl.searchParams.get('v');
  const cacheVersion = /^\d+$/.test(requestedVersion || '')
    ? requestedVersion
    : getCacheVersion();

  if (url.startsWith('/api/') || url === '/api') {
    res.writeHead(404, { 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  if (url === '/' || url === '') {
    url = '/views/index.html';
  } else if (!url.includes('.') && !url.startsWith('/views/')) {
    url = `/views${url}.html`;
  }

  const filePath = path.join(ROOT, url);

  if (!fs.existsSync(filePath)) {
    if (url.endsWith('.html') && !url.startsWith('/views/')) {
      const altPath = path.join(ROOT, 'views', path.basename(url));
      if (fs.existsSync(altPath)) {
        return serveFile(altPath, res, `404 Not Found: ${url}`, cacheVersion);
      }
    }
    return serveFile(filePath, res, `404 Not Found: ${url}`, cacheVersion);
  }

  serveFile(filePath, res, undefined, cacheVersion);
});

server.listen(PORT, () => {
  console.log(`Frontend running at http://localhost:${PORT}`);
  console.log(`Serving from: ${ROOT}`);
});
