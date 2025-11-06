// src/setupProxy.js
const { createProxyMiddleware } = require('http-proxy-middleware');

module.exports = function(app) {
  // Proxy for customer service (port 8081)
  app.use(
    '/bank/customer',
    createProxyMiddleware({
      target: 'http://localhost:8081',
      changeOrigin: true,
      logLevel: 'debug',
      onProxyReq: (proxyReq, req, res) => {
        console.log('🔀 Proxying:', req.method, req.path, '→', 'http://localhost:8081' + req.path);
      },
    })
  );

  // Proxy for verification service (port 8080)
  app.use(
    '/bank/verification',
    createProxyMiddleware({
      target: 'http://localhost:8080',
      changeOrigin: true,
      logLevel: 'debug',
      onProxyReq: (proxyReq, req, res) => {
        console.log('🔀 Proxying:', req.method, req.path, '→', 'http://localhost:8080' + req.path);
      },
    })
  );

  // Proxy for account service (port 8082)
  app.use(
    '/bank/account',
    createProxyMiddleware({
      target: 'http://localhost:8082',
      changeOrigin: true,
      logLevel: 'debug',
    })
  );

  // Proxy for transaction service (port 8084)
  app.use(
    '/bank/transaction',
    createProxyMiddleware({
      target: 'http://localhost:8084',
      changeOrigin: true,
      logLevel: 'debug',
    })
  );
};
