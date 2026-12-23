/**
 * Gujarati Unicode support ke saath reliable Print / Save-as-PDF generator.
 * Android Chrome / WebView PrintManager se direct PDF save/save-as-PDF hota hai
 * bina heavy external PDF library ke.
 */
export async function generatePrintablePaper(questions, options = {}) {
  const title = options.title || 'પ્રિન્ટેબલ મોકટેસ્ટ';
  const includeAnswerKey = options.includeAnswerKey !== false;

  const questionHtml = questions.map((q, idx) => `
    <div class="q-block">
      <div class="q-title">પ્રશ્ન ${idx + 1}: ${escapeHtml(q.questionText)}</div>
      <ol class="opts" type="A">
        ${(q.options || []).map((opt) => `<li>${escapeHtml(opt.text)}</li>`).join('')}
      </ol>
    </div>
  `).join('');

  const answerKeyHtml = includeAnswerKey ? `
    <div class="page-break"></div>
    <h2>ઉત્તર કી (Answer Key)</h2>
    <table class="ans-table">
      <thead><tr><th>પ્રશ્ન</th><th>સાચો જવાબ</th></tr></thead>
      <tbody>
        ${questions.map((q, idx) => {
          const correctOpt = (q.options || []).find((o) => o.id === q.correctOptionId);
          const keyLetter = correctOpt
            ? ['A', 'B', 'C', 'D'][(q.options || []).findIndex((o) => o.id === q.correctOptionId)]
            : '-';
          return `<tr><td>${idx + 1}</td><td><strong>${keyLetter}</strong> - ${escapeHtml(correctOpt?.text || '')}</td></tr>`;
        }).join('')}
      </tbody>
    </table>
  ` : '';

  const html = `
    <!DOCTYPE html>
    <html lang="gu">
    <head>
      <meta charset="UTF-8" />
      <title>${escapeHtml(title)} - PDF</title>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Gujarati:wght@400;600;700&display=swap" rel="stylesheet">
      <style>
        body { font-family: 'Noto Sans Gujarati', sans-serif; padding: 24px; color: #111; line-height: 1.6; }
        h1 { text-align: center; font-size: 20px; margin-bottom: 4px; }
        .meta { text-align: center; font-size: 12px; color: #555; margin-bottom: 20px; }
        .q-block { margin-bottom: 14px; page-break-inside: avoid; }
        .q-title { font-weight: 600; margin-bottom: 4px; }
        .opts { margin-left: 22px; }
        .page-break { page-break-before: always; margin-top: 24px; }
        .ans-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
        .ans-table th, .ans-table td { border: 1px solid #999; padding: 6px 8px; text-align: left; }
      </style>
    </head>
    <body>
      <h1>${escapeHtml(title)}</h1>
      <div class="meta">કુલ પ્રશ્નો: ${questions.length} | PYQ Exam App</div>
      ${questionHtml}
      ${answerKeyHtml}
      <script>
        window.onload = () => {
          setTimeout(() => { window.print(); }, 400);
        };
      <\/script>
    </body>
    </html>
  `;
  if (window.AndroidSecurity?.printHtml) { window.AndroidSecurity.printHtml(html); return; }
  document.getElementById('print-frame')?.remove();
  const frame = document.createElement('iframe');
  frame.id = 'print-frame';
  frame.style.cssText = 'position:fixed;width:0;height:0;border:0;';
  frame.srcdoc = html;
  document.body.appendChild(frame);
}

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
