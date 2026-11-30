'use strict';
// All computations are local. No network calls or Azure credentials required.
const $ = (id) => document.getElementById(id);
const inputs = ['reads', 'ru', 'hit', 'writes', 'readRate', 'freshness', 'refresh'];
const defaults = { reads: 1000000, ru: 5, hit: 85, writes: 0, readRate: 300, freshness: 'eventual', refresh: 30000 };
const number = (v) => Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 });
const pct = (v) => `${v.toFixed(1)}%`;
const short = (v) => {
  const a = Math.abs(v), sign = v < 0 ? '−' : '';
  if (a >= 1e9) return sign + (a / 1e9).toFixed(2) + 'B';
  if (a >= 1e6) return sign + (a / 1e6).toFixed(2) + 'M';
  if (a >= 1e3) return sign + (a / 1e3).toFixed(1) + 'K';
  return sign + number(a);
};
let current = null;
function readInputs() {
  return {
    reads: Number($('reads').value), ru: Number($('ru').value),
    hit: Number($('hit').value), writes: Number($('writes').value),
    readRate: Number($('readRate').value), freshness: $('freshness').value,
    refresh: Number($('refresh').value)
  };
}
function classify(s) {
  if (s.freshness === 'authoritative') return {
    graph: 'graphCritical', name: 'Authoritative access',
    description: 'Correctness-sensitive operations should validate against the authoritative data source. Cached values can still help with non-binding displays.',
    approach: 'Bypass for critical reads', ttl: 'Not applicable',
    warning: 'The global hit-rate slider is an independent traffic assumption. For a fully authoritative workload, set hit rate to 0%.'
  };
  const hot = s.readRate >= 100;
  const volatile = s.writes >= 1;
  if (hot && !volatile) return {
    graph: 'graphStable', name: 'Hot · Stable',
    description: 'High reuse and infrequent mutations make this document an excellent candidate for cache-aside.',
    approach: 'Longer TTL + invalidation', ttl: 'Illustrative: 1 hour',
    warning: 'Change notifications, version fencing and fallback handling are still necessary.'
  };
  if (hot && volatile) return {
    graph: 'graphVolatile', name: 'Hot · Volatile',
    description: 'Frequent reads justify caching, but frequent changes require tighter freshness controls.',
    approach: 'Short TTL + change events', ttl: s.freshness === 'bounded' ? 'Illustrative: 5 seconds' : 'Illustrative: 10 seconds',
    warning: 'A short TTL does not guarantee correctness. Track change-stream lag and stale reads.'
  };
  if (!hot && !volatile) return {
    graph: 'graphCold', name: 'Cold · Stable',
    description: 'Low repeat access often does not justify cache admission unless DB reads are unusually expensive.',
    approach: 'Selective cache or direct', ttl: 'Optional: 5 minutes',
    warning: 'Consider RU-weighted reuse and Redis memory cost before caching.'
  };
  return {
    graph: 'graphCold', name: 'Cold · Volatile',
    description: 'Infrequent reads combined with frequent updates may make refresh and invalidation overhead exceed the benefit.',
    approach: 'Prefer direct reads', ttl: 'Usually disabled',
    warning: 'Cache only after measuring the read-RU benefit against maintenance overhead.'
  };
}
function render() {
  const s = readInputs();
  const baseline = s.reads * s.ru;
  const cacheHits = s.reads * (s.hit / 100);
  const avoided = cacheHits * s.ru;
  const remaining = (s.reads - cacheHits + s.refresh) * s.ru;
  const reduction = baseline === 0 ? 0 : ((baseline - remaining) / baseline) * 100;
  const policy = classify(s);
  current = { ...s, baseline, cacheHits, avoided, remaining, reduction, policy };
  $('readsValue').textContent = short(s.reads);
  $('ruValue').textContent = number(s.ru) + ' RU';
  $('hitValue').textContent = s.hit + '%';
  $('writesValue').textContent = number(s.writes) + ' / min';
  $('readRateValue').textContent = number(s.readRate) + ' / min';
  $('refreshValue').textContent = short(s.refresh);
  $('baselineMetric').textContent = short(baseline);
  $('avoidedMetric').textContent = short(avoided);
  $('remainingMetric').textContent = short(remaining);
  $('reductionMetric').textContent = pct(reduction);
  $('beforeLabel').textContent = number(baseline);
  $('afterLabel').textContent = number(remaining);
  const max = Math.max(baseline, remaining, 1);
  $('beforeBar').style.width = (baseline / max * 100) + '%';
  $('afterBar').style.width = (remaining / max * 100) + '%';
  $('trafficLine').textContent = `${number(cacheHits)} daily reads served by cache · ${number(s.reads - cacheHits)} daily read misses · ${number(s.refresh)} extra refresh reads.`;
  $('interpretation').textContent = reduction >= 0
    ? `The modeled cache avoids ${number(avoided)} read RUs/day. After including ${number(s.refresh * s.ru)} RUs/day of modeled refresh reads, net read-RU demand is reduced by ${pct(reduction)}. These are demand calculations, not a billed-cost projection.`
    : `The modeled refresh overhead exceeds read savings by ${number(remaining - baseline)} RUs/day. A less aggressive refresh policy or selective cache admission may be more appropriate.`;
  $('policyName').textContent = policy.name;
  $('policyDescription').textContent = policy.description;
  $('policyApproach').textContent = policy.approach;
  $('policyTTL').textContent = policy.ttl;
  $('policyWarning').textContent = policy.warning;
  ['graphStable', 'graphVolatile', 'graphCold', 'graphCritical'].forEach((id) => $(id).classList.toggle('active', policy.graph === id));
}
function reset() {
  for (const [key, val] of Object.entries(defaults)) $(key).value = val;
  render();
  toast('Example defaults restored');
}
let toastTimeout;
function toast(message) {
  const t = $('toast'); t.textContent = message; t.classList.add('show');
  clearTimeout(toastTimeout); toastTimeout = setTimeout(() => t.classList.remove('show'), 2500);
}
function summary() {
  const s = current;
  return `Cosmos DB Caching Simulator — scenario\n` +
    `Daily read requests: ${number(s.reads)}\n` +
    `RU per uncached read: ${number(s.ru)}\n` +
    `Assumed cache hit ratio: ${s.hit}%\n` +
    `Additional refresh reads/day: ${number(s.refresh)}\n` +
    `Baseline read RUs/day: ${number(s.baseline)}\n` +
    `Avoided read RUs/day: ${number(s.avoided)}\n` +
    `Remaining + refresh RUs/day: ${number(s.remaining)}\n` +
    `Net modeled read-RU change: ${pct(s.reduction)} reduction\n` +
    `Document read frequency: ${number(s.readRate)}/minute\n` +
    `Document mutation frequency: ${number(s.writes)}/minute\n` +
    `Correctness setting: ${s.freshness}\n` +
    `Workload classification: ${s.policy.name}\n` +
    `Suggested approach: ${s.policy.approach}\n\n` +
    `Illustrative only: not an Azure pricing or billing estimate.`;
}
inputs.forEach((id) => $(id).addEventListener('input', render));
$('reset').addEventListener('click', reset);
$('resetTop').addEventListener('click', reset);
$('copyScenario').addEventListener('click', async () => {
  const value = summary();
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(value);
    } else {
      const area = document.createElement('textarea'); area.value = value;
      area.style.position = 'fixed'; area.style.opacity = '0';
      document.body.appendChild(area); area.select();
      const ok = document.execCommand('copy'); area.remove();
      if (!ok) throw new Error('Copy unavailable');
    }
    toast('Scenario summary copied');
  } catch (_) {
    toast('Copy unavailable in this browser');
  }
});
render();
