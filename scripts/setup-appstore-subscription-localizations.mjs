#!/usr/bin/env node

/**
 * App Store Connect API — add EN / PL / ES display names and descriptions to the
 * Racefy subscription group and its four subscriptions. Locales that already exist
 * are left alone (never overwritten).
 *
 * Usage:
 *   node scripts/setup-appstore-subscription-localizations.mjs [--dry-run]
 *
 * Limits enforced by Apple: subscription name <= 30 chars, description <= 45 chars.
 * Needs the same ASC API key as setup-appstore-subscriptions.mjs (gitignored .p8).
 */

import { readFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import { importPKCS8, SignJWT } from 'jose';

const __dirname = dirname(fileURLToPath(import.meta.url));

const CONFIG = {
  issuerID: '848f5175-90a7-47f3-9cd7-99474792043f',
  keyID: 'S65JL3K3TG',
  keyPath: resolve(__dirname, '..', 'AuthKey_S65JL3K3TG.p8'),
  baseURL: 'https://api.appstoreconnect.apple.com',
  groupId: '22009722',
};

const DRY_RUN = process.argv.includes('--dry-run');

const GROUP_NAME = { 'en-US': 'Racefy Premium', pl: 'Racefy Premium', 'es-ES': 'Racefy Premium' };

const PRODUCTS = {
  racefy_plus_monthly: {
    'en-US': ['Racefy Plus – Monthly', 'AI coaching and extended features'],
    pl: ['Racefy Plus – miesięcznie', 'Trener AI i rozszerzone funkcje'],
    'es-ES': ['Racefy Plus – mensual', 'Entrenador IA y funciones ampliadas'],
  },
  racefy_plus_yearly: {
    'en-US': ['Racefy Plus – Yearly', 'AI coaching and more, billed yearly'],
    pl: ['Racefy Plus – rocznie', 'Trener AI i więcej, płatne rocznie'],
    'es-ES': ['Racefy Plus – anual', 'Entrenador IA y más, pago anual'],
  },
  racefy_pro_monthly: {
    'en-US': ['Racefy Pro – Monthly', 'Unlimited AI and all features'],
    pl: ['Racefy Pro – miesięcznie', 'Bez limitu AI i wszystkie funkcje'],
    'es-ES': ['Racefy Pro – mensual', 'IA sin límites y todas las funciones'],
  },
  racefy_pro_yearly: {
    'en-US': ['Racefy Pro – Yearly', 'Unlimited AI, billed yearly'],
    pl: ['Racefy Pro – rocznie', 'Bez limitu AI, płatne rocznie'],
    'es-ES': ['Racefy Pro – anual', 'IA sin límites, pago anual'],
  },
};

let _key;
async function jwt() {
  if (!_key) {
    const pem = readFileSync(CONFIG.keyPath, 'utf8');
    _key = await importPKCS8(pem, 'ES256');
  }
  return new SignJWT({})
    .setProtectedHeader({ alg: 'ES256', kid: CONFIG.keyID, typ: 'JWT' })
    .setIssuer(CONFIG.issuerID)
    .setIssuedAt()
    .setExpirationTime('20m')
    .setAudience('appstoreconnect-v1')
    .sign(_key);
}

async function api(method, path, body) {
  const res = await fetch(`${CONFIG.baseURL}${path}`, {
    method,
    headers: { Authorization: `Bearer ${await jwt()}`, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status}: ${text.slice(0, 400)}`);
  return text ? JSON.parse(text) : null;
}

async function main() {
  console.log(`🍎 Subscription localizations${DRY_RUN ? ' (DRY RUN)' : ''}`);

  for (const [locale, name] of Object.entries(GROUP_NAME)) {
    const existing = await api('GET', `/v1/subscriptionGroups/${CONFIG.groupId}/subscriptionGroupLocalizations?limit=50`);
    if (existing.data.some((l) => l.attributes.locale === locale)) {
      console.log(`  group ${locale}: exists, skipped`);
      continue;
    }
    console.log(`  group ${locale}: "${name}"`);
    if (!DRY_RUN) {
      await api('POST', '/v1/subscriptionGroupLocalizations', {
        data: {
          type: 'subscriptionGroupLocalizations',
          attributes: { locale, name },
          relationships: { subscriptionGroup: { data: { type: 'subscriptionGroups', id: CONFIG.groupId } } },
        },
      });
    }
  }

  const subs = await api('GET', `/v1/subscriptionGroups/${CONFIG.groupId}/subscriptions?limit=50`);
  for (const sub of subs.data) {
    const productId = sub.attributes.productId;
    const texts = PRODUCTS[productId];
    if (!texts) continue;
    console.log(`\n${productId} (${sub.id})`);
    const existing = await api('GET', `/v1/subscriptions/${sub.id}/subscriptionLocalizations?limit=50`);
    for (const [locale, [name, description]] of Object.entries(texts)) {
      if (name.length > 30 || description.length > 45) {
        throw new Error(`Too long for ${productId} ${locale}: ${name.length}/${description.length}`);
      }
      if (existing.data.some((l) => l.attributes.locale === locale)) {
        console.log(`  ${locale}: exists, skipped`);
        continue;
      }
      console.log(`  ${locale}: "${name}" / "${description}"`);
      if (!DRY_RUN) {
        await api('POST', '/v1/subscriptionLocalizations', {
          data: {
            type: 'subscriptionLocalizations',
            attributes: { locale, name, description },
            relationships: { subscription: { data: { type: 'subscriptions', id: sub.id } } },
          },
        });
      }
    }
  }
  console.log('\n✅ Done');
}

main().catch((e) => {
  console.error('💥', e.message);
  process.exit(1);
});
