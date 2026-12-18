// Preloaded with `node --import` by info.test.mjs. Replaces every Node API
// that can open a network connection or resolve a host name, so a command run
// under it fails loudly instead of reaching the network.
import dgram from 'node:dgram';
import dns from 'node:dns';
import http from 'node:http';
import http2 from 'node:http2';
import https from 'node:https';
import { syncBuiltinESMExports } from 'node:module';
import net from 'node:net';
import tls from 'node:tls';

const blocked = (name) =>
  function networkBlocked() {
    throw new Error(`network blocked: ${name}`);
  };

const targets = [
  ['net', net, ['connect', 'createConnection', 'createServer']],
  ['tls', tls, ['connect', 'createServer']],
  ['http', http, ['request', 'get', 'createServer']],
  ['https', https, ['request', 'get', 'createServer']],
  ['http2', http2, ['connect', 'createServer', 'createSecureServer']],
  ['dgram', dgram, ['createSocket']],
  [
    'dns',
    dns,
    [
      'lookup',
      'lookupService',
      'resolve',
      'resolve4',
      'resolve6',
      'resolveAny',
    ],
  ],
  [
    'dns.promises',
    dns.promises,
    [
      'lookup',
      'lookupService',
      'resolve',
      'resolve4',
      'resolve6',
      'resolveAny',
    ],
  ],
];
for (const [label, target, names] of targets)
  for (const name of names) target[name] = blocked(`${label}.${name}`);
net.Socket.prototype.connect = blocked('net.Socket#connect');
globalThis.fetch = blocked('fetch');
globalThis.WebSocket = blocked('WebSocket');
globalThis.EventSource = blocked('EventSource');
syncBuiltinESMExports();
