import { getAllAttempts } from '../../db/attempt_history_repo.js';
import { analyzeProgress } from './progress_analyzer.js';
import { navigate } from '../../core/router.js';

export async function renderProgressScreen(container) {
  const attempts = await getAllAttempts();
  const report = analyzeProgress(attempts);

  container.innerHTML = `
    <section class="profile-card">
      <h2 style="font-size:1.08rem; font-weight:700; margin-bottom:10px;">📊 પ્રોગ્રેસ કાર્ડ</h2>
      <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px; margin-bottom:12px;">
        <div class="profile-field" style="flex-direction:column; align-items:flex-start; margin:0;">
          <span style="font-size:0.78rem; color:var(--text-muted);">કુલ પરીક્ષા</span>
          <strong>${report.totalTests}</strong>
        </div>
        <div class="profile-field" style="flex-direction:column; align-items:flex-start; margin:0;">
          <span style="font-size:0.78rem; color:var(--text-muted);">કુલ પ્રશ્નો</span>
          <strong>${report.totalQuestions}</strong>
        </div>
        <div class="profile-field" style="flex-direction:column; align-items:flex-start; margin:0;">
          <span style="font-size:0.78rem; color:var(--text-muted);">સાચા જવાબ</span>
          <strong style="color:var(--success);">${report.totalCorrect}</strong>
        </div>
        <div class="profile-field" style="flex-direction:column; align-items:flex-start; margin:0;">
          <span style="font-size:0.78rem; color:var(--text-muted);">એક્યુરેસી</span>
          <strong style="color:var(--primary);">${report.overallAccuracy}%</strong>
        </div>
      </div>
      <div style="background:var(--amber-soft); color:var(--text-primary); padding:10px 12px; border-radius:8px; font-size:0.88rem;">
        💡 <strong>તૈયારીની સલાહ:</strong> ${report.adviceText}
      </div>
    </section>

    <section class="profile-card">
      <h3 style="font-size:1rem; font-weight:700; margin-bottom:10px;">📋 વિષય પ્રમાણે રિપોર્ટ કાર્ડ</h3>
      ${report.allSubjects.length === 0 ? `<p style="font-size:0.88rem; color:var(--text-muted);">ટેસ્ટ આપ્યા પછી વિષય પ્રમાણે વિશ્લેષણ દેખાશે.</p>` : ''}
      ${report.allSubjects.map((s) => {
        const isWeak = s.accuracy < 60;
        return `
          <div style="margin-bottom:12px; padding-bottom:10px; border-bottom:1px solid var(--border-color);">
            <div style="display:flex; justify-content:space-between; font-size:0.9rem; font-weight:600;">
              <span>${s.subject}</span>
              <span style="color:${isWeak ? 'var(--danger)' : 'var(--success)'};">${s.accuracy}% સાચા</span>
            </div>
            <div style="font-size:0.82rem; color:var(--text-muted); margin:4px 0;">
              કુલ ${s.total} માંથી ${s.wrong} ખોટા (${s.wrongPercent}% ભૂલ)
              ${isWeak ? '– આ વિષય પર વધુ ધ્યાન આપો!' : ''}
            </div>
            ${isWeak ? `
              <button class="btn-primary" style="padding:6px 10px; font-size:0.8rem;"
                data-practice-subject="${s.subject}">આ વિષયની પ્રેક્ટિસ કરો</button>
            ` : ''}
          </div>
        `;
      }).join('')}
    </section>

    <section class="profile-card">
      <h3 style="font-size:1rem; font-weight:700; margin-bottom:10px;">🗂 પરીક્ષાનો ઇતિહાસ (Attempted Papers)</h3>
      ${attempts.length === 0 ? `<p style="font-size:0.88rem; color:var(--text-muted);">હજી કોઈ પરીક્ષા આપી નથી.</p>` : ''}
      ${attempts.map((att) => `
        <div class="profile-field" style="justify-content:space-between;">
          <div>
            <div style="font-weight:600; font-size:0.9rem;">${att.title || 'મોકટેસ્ટ'}</div>
            <div style="font-size:0.78rem; color:var(--text-muted);">
              ${new Date(att.createdAt).toLocaleString('gu-IN')} | ગુણ: <strong>${att.score}</strong>
            </div>
          </div>
          <button class="btn-primary" style="padding:6px 10px; font-size:0.8rem;"
            data-review-id="${att.id}">પેપર જુઓ</button>
        </div>
      `).join('')}
    </section>
  `;

  container.querySelectorAll('[data-practice-subject]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const subj = btn.getAttribute('data-practice-subject');
      navigate('#/pyq');
      // Filter apply hook via custom event or direct state
      window.dispatchEvent(new CustomEvent('pyq:apply-subject-filter', { detail: { subject: subj } }));
    });
  });

  container.querySelectorAll('[data-review-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate(`#/progress/review/${btn.getAttribute('data-review-id')}`);
    });
  });
}
