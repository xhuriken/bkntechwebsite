/** Version mise en page du mail. Tout ce qui vient du visiteur est neutralisé : aucune balise ne passe. */
const ENTITIES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (value) => value.replace(/[&<>"']/g, (c) => ENTITIES[c]);

export function renderHtml(fields) {
  const [name, email, subject, message] = [fields.name, fields.email, fields.subject, fields.message].map(escapeHtml);
  return `
    <div style="background-color: #0c0d12; color: #f4f4f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; padding: 40px 20px; text-align: left;">
      <div style="max-width: 560px; margin: 0 auto; background-color: #12131a; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);">
        <!-- Brand Accent Line -->
        <div style="height: 4px; background: linear-gradient(90deg, #7c3aed 0%, #3b82f6 100%);"></div>

        <div style="padding: 24px;">
          <!-- Logo / Brand -->
          <div style="font-size: 11px; font-weight: 800; letter-spacing: 0.2em; text-transform: uppercase; color: #a78bfa; margin-bottom: 16px;">
            BKN Tech
          </div>

          <h2 style="font-size: 18px; font-weight: 700; color: #ffffff; margin-top: 0; margin-bottom: 16px; letter-spacing: -0.02em;">
            Nouveau message reçu sur bkntech.fr
          </h2>

          <!-- Details List -->
          <div style="border-top: 1px solid #27272a; border-bottom: 1px solid #27272a; padding: 12px 0; margin-bottom: 16px;">
            <table style="width: 100%; border-collapse: collapse;">
              <tr>
                <td style="padding: 4px 0; font-size: 13px; color: #a1a1aa; width: 100px;">Expéditeur</td>
                <td style="padding: 4px 0; font-size: 13px; font-weight: 500; color: #ffffff;">${name}</td>
              </tr>
              <tr>
                <td style="padding: 4px 0; font-size: 13px; color: #a1a1aa;">E-mail</td>
                <td style="padding: 4px 0; font-size: 13px; font-weight: 500; color: #a78bfa;">
                  <a href="mailto:${email}" style="color: #a78bfa; text-decoration: none;">${email}</a>
                </td>
              </tr>
              <tr>
                <td style="padding: 4px 0; font-size: 13px; color: #a1a1aa;">Sujet</td>
                <td style="padding: 4px 0; font-size: 13px; font-weight: 500; color: #ffffff;">${subject}</td>
              </tr>
            </table>
          </div>

          <!-- Message Blockquote -->
          <div style="font-size: 15px; line-height: 1.6; color: #e4e4e7; border-left: 2px solid #7c3aed; padding-left: 16px; margin: 0; white-space: pre-wrap; font-style: normal;">${message}</div>
        </div>
      </div>
    </div>
  `;
}
