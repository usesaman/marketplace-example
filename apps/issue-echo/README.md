# Issue echo

An `http` app: saman calls **your** server at the address the administrator enters at install. Every request is
signed; see `docs/signing.md` in extension-sdk, section "Calls from saman to an app". A receiver in Node:

```js
import { createHmac, timingSafeEqual } from 'node:crypto';

// SECRET is what saman showed the app in the `installed` call. Keep it in your environment, not in code.
export function verifyWork(req, rawBody, secret) {
  const ts = req.headers['x-saman-timestamp'];
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const want = createHmac('sha256', secret).update(`${ts}.${rawBody}`).digest('hex');
  const got = String(req.headers['x-saman-signature'] ?? '').replace(/^sha256=/, '');
  return got.length === want.length && timingSafeEqual(Buffer.from(got), Buffer.from(want));
}
```
