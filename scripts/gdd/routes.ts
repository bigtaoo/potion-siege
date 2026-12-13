// The routes block of docs/events.md (`npm run gdd`): every route the collector charges to a
// budget, read from `rateOf` in server/collectorLimits.mjs as text (one `if (...) return '<budget>'`
// a line), each checked against the real `rateOf` and given its budget a minute per client address
// from `RATES`, plus `GET /health`, which the collector answers before any budget. A route without
// a line in ROUTE_NOTES, or a line for a route rateOf lacks, fails `npm run check:gdd`.

import { RATES, rateOf } from '../../server/collectorLimits.mjs';
import { readText } from './files';
import { table } from './markdown';

/** What each route does, by `METHOD path` as routesOf prints it. */
export const ROUTE_NOTES: Record<string, string> = {
  'POST /e': '一批玩家事件，按第 2 节的白名单清洗后追加',
  'GET /b?…': '加载信标，见第 3 节',
  'POST /r': '一局的回放（`server/replayShelf.mjs`），过期按天删',
  'POST /s': '存一份存档副本（`server/saveVault.mjs`）',
  'POST /s/get': '取回存档副本（凭副本 id 和密钥）',
  'GET /s?…': '旧的按账号取存档，只回 204，不再给出任何存档',
  'POST /l': '提交分数到我们自己的排行榜（`server/leaderboard.mjs`），每个分数都带平台；内购核对不过的副本回 422',
  'GET /l?…': '读一张榜（`?board=…`）',
  'GET /c': '远程配置：负责人签过名的表（`server/remoteConfig.mjs`，`remote.json`），没有或被拒时 204；暴露 `Date` 和 `Age` 给游戏当服务器时间',
  'GET /c?…': '同上，带查询串时',
  'POST /p': '无尽和周榜前 50 的回放证明：塔的回放 + 存档 + 周，排队在 `proofs/`，在工作线程里用游戏的模拟重放（`server/proofDesk.mjs`）',
  'POST /f': '好友码和好友列表（`server/friends.mjs`）：`me`、`list`、`add`、`remove`、`block`、`reset`、`rename`',
  'POST /d': '好友对决（`server/duels.mjs`）：`send`、`inbox`、`answer`；每局先进证明队列重放',
  'POST /iap': '网页内购的订单和平台凭证（`server/iap.mjs`）：Playgama 转其核对接口，Yandex 用 HMAC，iOS 不核对；同一订单只认一次',
};

const HEALTH = '目录可写且磁盘剩余足够时 200，否则 503，给容器健康检查用；不计入任何限额';

export interface Route {
  method: string;
  path: string;
  rate: string;
}

/** The routes `rateOf`'s source names, in its order: each path takes the method named last before
 *  it on its line; `url?.startsWith('/x?')` is printed `/x?…`. */
export function routesOf(src: string): Route[] {
  const body = /export function rateOf\([^)]*\)\s*{([\s\S]*?)\n}/.exec(src)?.[1];
  if (!body) throw new Error('rateOf not found');
  const out: Route[] = [];
  for (const line of body.split('\n')) {
    const rate = /return '(\w+)';/.exec(line)?.[1];
    if (!rate) continue;
    let method = '';
    for (const m of line.matchAll(/method === '(\w+)'|url === '([^']+)'|url\?\.startsWith\('([^']+)'\)/g)) {
      if (m[1]) method = m[1];
      else if (!method) throw new Error(`a path before its method: ${line.trim()}`);
      else out.push({ method, path: m[2] ?? `${m[3]}…`, rate });
    }
  }
  return out;
}

/** The budget a minute, as a cell: requests, and body bytes when any. */
function budget(rate: string): string {
  const b = (RATES as Record<string, { requests: number; bytes: number }>)[rate];
  if (!b) throw new Error(`no budget for ${rate}`);
  const kb = b.bytes / 1024;
  const bytes = b.bytes === 0 ? '无请求体' : kb >= 1024 ? `${kb / 1024} MB` : `${kb} KB`;
  return `${b.requests} 次 · ${bytes}`;
}

export function routeBlocks(limitsPath: string, collectorPath: string): Record<string, string> {
  const routes = routesOf(readText(limitsPath));
  const keys = routes.map((r) => `${r.method} ${r.path}`);
  for (const r of routes) {
    // the parse against the real thing: a `…` path stands for any query
    const url = r.path.replace('…', 'x=1');
    if (rateOf(r.method, url) !== r.rate) throw new Error(`${r.method} ${r.path} is not ${r.rate} in rateOf`);
  }
  const undescribed = keys.filter((k) => !ROUTE_NOTES[k]);
  const stale = Object.keys(ROUTE_NOTES).filter((k) => !keys.includes(k));
  if (undescribed.length || stale.length) {
    throw new Error(`routes without a note: ${undescribed.join(', ') || '-'}; notes without a route: ${stale.join(', ') || '-'}`);
  }
  if (!readText(collectorPath).includes("req.url === '/health'")) throw new Error('the collector no longer answers GET /health');
  const rows = routes.map((r, i) => [`\`${keys[i]}\``, `\`${r.rate}\``, budget(r.rate), ROUTE_NOTES[keys[i]!]!]);
  rows.push(['`GET /health`', '—', '—', HEALTH]);
  return { routes: table(['路由', '限额组', '每分钟每地址', '做什么'], rows) };
}
