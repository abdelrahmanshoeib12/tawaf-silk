import crypto from 'node:crypto';
import net from 'node:net';
import dns from 'node:dns/promises';
import { db, getAllSettingsAdmin } from './db.ts';
import { sendAdminNotificationEmail } from './email.ts';

export interface MonitoringProviderResult {
  providerName: string;
  httpStatus: number | null;
  outcome: 'verified_reachable' | 'redirect_detected' | 'unreachable_needs_manual_check' | 'blocked_unsafe_url' | 'potential_update';
  notes: string;
  detectedChange?: {
    fieldName: string;
    oldValue: string;
    suggestedValue: string;
    sourceUrl: string;
  };
}

export interface MonitoringProvider {
  name: string;
  checkDestination(task: {
    destinationId: string;
    destinationNameAr: string;
    targetUrl: string;
    currentPriceAr: string;
    monitorType: string;
  }): Promise<MonitoringProviderResult>;
}

// Strict SSRF protection: allow only public http/https URLs and block private/loopback/link-local IPs
function isPrivateOrLocalIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const parts = ip.split('.').map(Number);
    if (parts[0] === 127) return true; // loopback
    if (parts[0] === 10) return true; // 10.0.0.0/8
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true; // 172.16.0.0/12
    if (parts[0] === 192 && parts[1] === 168) return true; // 192.168.0.0/16
    if (parts[0] === 169 && parts[1] === 254) return true; // link-local / cloud metadata
    if (parts[0] === 0) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return lower === '::1' || lower.startsWith('fc') || lower.startsWith('fd') || lower.startsWith('fe80');
  }
  return true;
}

export async function validateSafePublicUrl(rawUrl: string): Promise<{ safe: boolean; url?: URL; reason?: string }> {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { safe: false, reason: 'Only HTTP/HTTPS protocols are permitted' };
    }
    const host = parsed.hostname.toLowerCase();
    if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
      return { safe: false, reason: 'Local hostnames are blocked' };
    }
    if (net.isIP(host)) {
      if (isPrivateOrLocalIp(host)) return { safe: false, reason: 'Private IP ranges are blocked' };
      return { safe: true, url: parsed };
    }
    const records = await dns.lookup(host, { all: true }).catch(() => []);
    if (!records.length) {
      return { safe: false, reason: 'Hostname could not be resolved' };
    }
    for (const rec of records) {
      if (isPrivateOrLocalIp(rec.address)) {
        return { safe: false, reason: 'Resolved IP belongs to restricted network range' };
      }
    }
    return { safe: true, url: parsed };
  } catch {
    return { safe: false, reason: 'Malformed URL' };
  }
}

export class LiveOfficialUrlProvider implements MonitoringProvider {
  name = 'LiveOfficialUrlProvider';

  async checkDestination(task: {
    destinationId: string;
    destinationNameAr: string;
    targetUrl: string;
    currentPriceAr: string;
    monitorType: string;
  }): Promise<MonitoringProviderResult> {
    const validation = await validateSafePublicUrl(task.targetUrl);
    if (!validation.safe || !validation.url) {
      return {
        providerName: this.name,
        httpStatus: null,
        outcome: 'blocked_unsafe_url',
        notes: validation.reason || 'Blocked unsafe URL'
      };
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(validation.url.href, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: { 'User-Agent': 'TAWAF-Monthly-Verifier/1.0 (+https://tawaf.vercel.app)' }
      });
      clearTimeout(timeout);

      // Note: A failed URL request alone MUST NEVER be treated as proof that a destination closed!
      if (!res.ok) {
        return {
          providerName: this.name,
          httpStatus: res.status,
          outcome: 'unreachable_needs_manual_check',
          notes: `HTTP ${res.status} returned. Temporary outage or bot protection possible — requires human review, not treated as closure.`
        };
      }

      if (res.url && new URL(res.url).hostname !== validation.url.hostname) {
        return {
          providerName: this.name,
          httpStatus: res.status,
          outcome: 'redirect_detected',
          notes: `Official URL redirected to ${res.url}`,
          detectedChange: {
            fieldName: 'official_website',
            oldValue: task.targetUrl,
            suggestedValue: res.url,
            sourceUrl: res.url
          }
        };
      }

      return {
        providerName: this.name,
        httpStatus: res.status,
        outcome: 'verified_reachable',
        notes: `HTTP ${res.status} verified reachable on ${new Date().toISOString().slice(0, 10)}.`
      };
    } catch (err: any) {
      clearTimeout(timeout);
      return {
        providerName: this.name,
        httpStatus: null,
        outcome: 'unreachable_needs_manual_check',
        notes: `Request error (${err?.message || 'timeout'}). Requires manual verification before changing status.`
      };
    }
  }
}

export async function runMonitoringCycle(options: { limit?: number; triggerSource?: string } = {}) {
  const limit = Math.min(options.limit || 15, 50);
  const provider = new LiveOfficialUrlProvider();
  const tasks = db.prepare(`
    SELECT mt.id, mt.destination_id, mt.monitor_type, mt.target_url,
           dt.name as name_ar, dt.price_display as price_ar
    FROM monitoring_tasks mt
    JOIN destinations d ON d.id = mt.destination_id
    JOIN destination_translations dt ON dt.destination_id = d.id AND dt.lang = 'ar'
    WHERE mt.target_url IS NOT NULL AND d.status = 'published'
    ORDER BY COALESCE(mt.last_checked_at, '1970-01-01') ASC
    LIMIT ?
  `).all(limit) as Array<{
    id: string;
    destination_id: string;
    monitor_type: string;
    target_url: string;
    name_ar: string;
    price_ar: string;
  }>;

  const insertResult = db.prepare(`
    INSERT INTO monitoring_results (id, task_id, destination_id, provider_name, http_status, outcome, notes, checked_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
  `);
  const updateTask = db.prepare(`UPDATE monitoring_tasks SET last_checked_at = datetime('now'), last_status = ? WHERE id = ?`);
  const insertSuggestion = db.prepare(`
    INSERT INTO suggested_updates (id, destination_id, field_name, old_value, suggested_value, source_url, verified_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
  `);
  const insertNotification = db.prepare(`
    INSERT INTO notifications (id, category, title_ar, title_en, message_ar, message_en, related_destination_id, related_update_id, email_sent)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const today = new Date().toISOString().slice(0, 10);
  const resultsSummary: Array<{ destinationId: string; nameAr: string; outcome: string; httpStatus: number | null }> = [];
  let suggestionsCreated = 0;

  for (const t of tasks) {
    const check = await provider.checkDestination({
      destinationId: t.destination_id,
      destinationNameAr: t.name_ar,
      targetUrl: t.target_url,
      currentPriceAr: t.price_ar,
      monitorType: t.monitor_type
    });

    insertResult.run(crypto.randomUUID(), t.id, t.destination_id, check.providerName, check.httpStatus, check.outcome, check.notes);
    updateTask.run(check.outcome, t.id);
    resultsSummary.push({
      destinationId: t.destination_id,
      nameAr: t.name_ar,
      outcome: check.outcome,
      httpStatus: check.httpStatus
    });

    if (check.detectedChange) {
      const sugId = crypto.randomUUID();
      insertSuggestion.run(
        sugId,
        t.destination_id,
        check.detectedChange.fieldName,
        check.detectedChange.oldValue,
        check.detectedChange.suggestedValue,
        check.detectedChange.sourceUrl,
        today
      );
      suggestionsCreated++;

      const settings = getAllSettingsAdmin();
      const adminEmail = settings?.notifications_config?.admin_notification_email || '';
      const emailEnabled = Boolean(settings?.notifications_config?.email_enabled);
      let emailSent = false;
      if (emailEnabled && adminEmail) {
        const res = await sendAdminNotificationEmail({
          toEmail: adminEmail,
          subject: `TAWAF Update Suggestion: ${t.name_ar}`,
          htmlBody: `<p>A suggested update was detected for <strong>${t.name_ar}</strong> (${check.detectedChange.fieldName}). Please review and approve inside the TAWAF Admin Dashboard.</p>`
        });
        emailSent = res.sent;
      }

      insertNotification.run(
        crypto.randomUUID(),
        'info_change',
        `تحديث مقترح: ${t.name_ar}`,
        `Suggested update: ${t.name_ar}`,
        `تم رصد تغيير محتمل في (${check.detectedChange.fieldName}). يرجى المراجعة والاعتماد قبل النشر.`,
        `Potential change detected in (${check.detectedChange.fieldName}). Review and approve before publishing.`,
        t.destination_id,
        sugId,
        emailSent ? 1 : 0
      );
    }
  }

  return {
    checkedCount: tasks.length,
    suggestionsCreated,
    triggerSource: options.triggerSource || 'manual',
    results: resultsSummary
  };
}
