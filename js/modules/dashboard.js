// GENORA DIGITAL — Modul: Executive Dashboard
// Data 100% dari database aktual (RPC rpc_dashboard_stats) — bukan simulasi.
import { rpc } from '../core/api.js';
import { store } from '../core/store.js';
import { isExec } from '../core/store.js';
import { can } from '../core/rbac.js';
import { pageHeader, stateBox, loadingBlock, toast, progressBar } from '../lib/ui.js';
import { escapeHtml, fmtNumber, fmtTokens, fmtUsd, fmtDateTime, TASK_STATUS, TASK_PRIORITY, truncate } from '../lib/utils.js';
import { icon } from '../lib/icons.js';
import { lineChart, doughnutChart, barChart, PALETTE } from '../lib/charts.js';
import { decideApprovalFlow } from './approvals.js';

const ROLE_COLORS = {
  owner: PALETTE.blue, admin: PALETTE.purple, ops_manager: PALETTE.teal,
  dept_manager: PALETTE.orange, viewer: PALETTE.gray,
};

export async function render(root) {
  root.innerHTML = loadingBlock('Memuat data dashboard dari database…');
  let stats;
  try {
    stats = await rpc('rpc_dashboard_stats');
  } catch (err) {
    root.innerHTML = stateBox(String(err.message ?? err), 'Gagal memuat data', 'alert');
    return;
  }

  const role = store.profile?.role;
  const firstName = (store.profile?.full_name ?? 'CEO').split(' ')[0];
  const tbs = stats.tasks_by_status ?? {};
  const activeTasks = (tbs.queued ?? 0) + (tbs.in_progress ?? 0);
  const completed = tbs.completed ?? 0;
  const failed = tbs.failed ?? 0;
  const awaiting = tbs.awaiting_review ?? 0;

  const statsHtml = `
    <div class="grid grid-stats">
      ${statCard('robot', `var(--blue-600)`, `${stats.ai_active}/${stats.ai_total}`, 'Karyawan AI Aktif', 'dari 15 unit terdaftar')}
      ${statCard('tasks', `var(--navy-700)`, fmtNumber(activeTasks), 'Task Berjalan', `${completed} selesai · ${failed} gagal · ${awaiting} menunggu approval`)}
      ${statCard('approval', `var(--orange-500)`, fmtNumber(stats.approvals_pending ?? 0), 'Menunggu Persetujuan', 'tindakan berisiko di Approval Center')}
      ${statCard('coins', `var(--purple)`, fmtTokens(stats.tokens_month), 'Token Bulan Ini', `estimasi biaya ${fmtUsd(stats.cost_month)} · ${fmtNumber(stats.tasks_month)} task bulan ini`)}
    </div>`;

  const canDecide = can.approvalDecide(role);
  const pendingList = (stats.approvals_pending_list ?? []);
  const recentTasks = stats.recent_tasks ?? [];
  const activity = stats.recent_activity ?? [];

  root.innerHTML = `
    ${pageHeader(
      `Selamat datang, ${escapeHtml(firstName)} (CEO)`,
      'Ringkasan operasional perusahaan berbasis Multi-Agent AI — data langsung dari database.',
      `<button class="btn btn-outline" id="btn-dash-refresh">${icon('refresh')} Refresh</button>
       <a class="btn btn-primary" href="#/workspace">${icon('chat')} Buka AI Workspace</a>`,
    )}
    ${statsHtml}

    <div class="grid grid-cols-2 mt">
      <div class="card">
        <div class="card-title">Volume Pekerjaan AI — 14 Hari Terakhir</div>
        <div class="card-sub">Jumlah task dibuat vs selesai (semua karyawan AI)</div>
        <div class="chart-box"><canvas id="chart-tasks-day"></canvas></div>
      </div>
      <div class="card">
        <div class="card-title">Distribusi Status Task</div>
        <div class="card-sub">Seluruh task pada sistem</div>
        <div class="chart-box"><canvas id="chart-status"></canvas></div>
      </div>
    </div>

    <div class="grid grid-cols-2 mt">
      <div class="card">
        <div class="card-title">Top Karyawan AI (Task Selesai)</div>
        <div class="card-sub">Peringkat produktivitas berdasarkan data aktual</div>
        <div class="chart-box"><canvas id="chart-top-ai"></canvas></div>
      </div>
      <div class="card">
        <div class="card-title">Penggunaan API per Provider</div>
        <div class="card-sub">Total token sukses per provider (Gemini / OpenAI)</div>
        <div class="chart-box"><canvas id="chart-provider"></canvas></div>
      </div>
    </div>

    <div class="split mt">
      <div class="stack">
        <div class="card">
          <div class="flex-between">
            <div>
              <div class="card-title">Task Terbaru</div>
              <div class="card-sub" style="margin-bottom:0">8 pekerjaan terakhir yang didelegasikan</div>
            </div>
            <a class="btn btn-sm btn-outline" href="#/tasks">${icon('arrowRight')} Semua Task</a>
          </div>
          <div class="mt">
            ${recentTasks.length ? `
            <div class="table-wrap"><table class="data-table" style="min-width:520px">
              <thead><tr><th>Task</th><th>AI</th><th>Status</th><th>Prioritas</th><th>Dibuat</th></tr></thead>
              <tbody>
                ${recentTasks.map((t) => `
                <tr style="cursor:pointer" data-task="${t.id}">
                  <td class="t-main"><a href="#/tasks/${t.id}">${escapeHtml(truncate(t.title, 46))}</a>
                    <div class="muted small">${escapeHtml(t.task_number)}</div></td>
                  <td>${escapeHtml(t.ai_name)}</td>
                  <td>${badgeStatus(t.status)}</td>
                  <td>${badgePriority(t.priority)}</td>
                  <td class="muted small">${fmtDateTime(t.created_at)}</td>
                </tr>`).join('')}
              </tbody>
            </table></div>` : stateBox('Belum ada task. Mulai dengan mengetik perintah di AI Workspace.', 'Belum ada pekerjaan', 'tasks')}
          </div>
        </div>
      </div>

      <div class="stack">
        ${canDecide && pendingList.length ? `
        <div class="card">
          <div class="flex-between">
            <div class="card-title" style="margin-bottom:0">Perlu Keputusan CEO</div>
            <a class="btn btn-sm btn-outline" href="#/approvals">Approval Center</a>
          </div>
          <div class="stack mt" style="gap:10px">
            ${pendingList.map((a) => `
              <div class="approval-card risk-${escapeHtml(a.risk_level)}" style="padding:12px">
                <div class="flex-between">
                  <div style="min-width:0">
                    <div class="ap-title" style="font-size:13.5px">${escapeHtml(truncate(a.title, 60))}</div>
                    <div class="muted small">${escapeHtml(a.approval_number)}</div>
                  </div>
                  <div class="row-actions" style="flex:none">
                    <button class="btn-xs btn btn-success" data-approve="${a.id}" title="Setujui">${icon('check')}</button>
                    <button class="btn-xs btn btn-danger" data-reject="${a.id}" title="Tolak">${icon('x')}</button>
                  </div>
                </div>
              </div>`).join('')}
          </div>
        </div>` : ''}

        <div class="card">
          <div class="card-title">Aktivitas Terbaru</div>
          <div class="card-sub">Audit trail sistem (terbatas sesuai role Anda)</div>
          ${activity.length ? `
            <div class="timeline">
              ${activity.map((a) => `
                <div class="timeline-item ${a.actor_type === 'ai' ? 'success' : ''}">
                  <div class="flex-between">
                    <strong style="font-size:12.5px">${escapeHtml(a.action)}</strong>
                    <span class="t-time">${timeAgoSafe(a.created_at)}</span>
                  </div>
                  <div class="t-msg">${escapeHtml(truncate(a.description ?? '', 90))}</div>
                  <div class="t-time">oleh ${escapeHtml(a.actor_name ?? 'SYSTEM')}</div>
                </div>`).join('')}
            </div>` : stateBox('Log aktivitas hanya terlihat oleh Owner/Administrator, atau belum ada aktivitas tercatat.', 'Tidak ada aktivitas', 'logs')}
        </div>
      </div>
    </div>`;

  // ---- Charts ----
  const days = stats.tasks_by_day ?? [];
  if (days.length) {
    lineChart('chart-tasks-day', days.map((d) => d.day.slice(5)), [
      { label: 'Dibuat', data: days.map((d) => d.count), color: PALETTE.blue },
      { label: 'Selesai', data: days.map((d) => d.completed), color: PALETTE.green },
    ]);
  }
  const statusLabels = Object.keys(tbs).filter((k) => tbs[k] > 0);
  if (statusLabels.length) {
    doughnutChart('chart-status', statusLabels.map((s) => TASK_STATUS[s]?.label ?? s),
      statusLabels.map((s) => tbs[s]),
      statusLabels.map((s) => ({ queued: PALETTE.gray, in_progress: PALETTE.blue, awaiting_review: PALETTE.orange, completed: PALETTE.green, failed: PALETTE.red, cancelled: PALETTE.gray }[s])));
  }
  const topAi = stats.top_ai ?? [];
  if (topAi.length) {
    barChart('chart-top-ai', topAi.map((a) => `${a.employee_code}`), [
      { label: 'Task selesai', data: topAi.map((a) => a.completed), color: PALETTE.blue },
    ]);
  }
  const providers = stats.usage_by_provider ?? {};
  const provKeys = Object.keys(providers);
  if (provKeys.length) {
    doughnutChart('chart-provider', provKeys, provKeys.map((p) => providers[p].tokens ?? 0),
      provKeys.map((p) => (p === 'openai' ? PALETTE.green : PALETTE.blue)));
  }

  // ---- Events ----
  root.querySelector('#btn-dash-refresh')?.addEventListener('click', () => render(root));
  root.querySelectorAll('[data-task]').forEach((tr) => {
    tr.addEventListener('click', (e) => {
      if (e.target.closest('a')) return;
      location.hash = `#/tasks/${tr.dataset.task}`;
    });
  });
  root.querySelectorAll('[data-approve]').forEach((b) => {
    b.addEventListener('click', async () => {
      b.disabled = true;
      const ok = await decideApprovalFlow(b.dataset.approve, 'approved', 'Disetujui dari dashboard oleh CEO.');
      if (ok) render(root);
    });
  });
  root.querySelectorAll('[data-reject]').forEach((b) => {
    b.addEventListener('click', async () => {
      b.disabled = true;
      const ok = await decideApprovalFlow(b.dataset.approve, 'rejected', 'Ditolak dari dashboard oleh CEO.');
      if (ok) render(root);
    });
  });
}

function statCard(iconName, color, value, label, hint) {
  return `
    <div class="stat-card">
      <div class="stat-ico" style="background:${color}">${icon(iconName)}</div>
      <div class="stat-body">
        <div class="stat-label">${escapeHtml(label)}</div>
        <div class="stat-value">${escapeHtml(String(value))}</div>
        <div class="stat-hint">${escapeHtml(hint)}</div>
      </div>
    </div>`;
}

function badgeStatus(s) {
  const d = TASK_STATUS[s] ?? { label: s, cls: 'b-gray' };
  return `<span class="badge ${d.cls}">${escapeHtml(d.label)}</span>`;
}
function badgePriority(p) {
  const d = TASK_PRIORITY[p] ?? { label: p, cls: 'b-gray' };
  return `<span class="badge ${d.cls}">${escapeHtml(d.label)}</span>`;
}
function timeAgoSafe(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'baru saja';
  if (m < 60) return `${m} mnt lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  return new Date(iso).toLocaleDateString('id-ID');
}
