// Helper: converts a standard Drive share link (/file/d/ID/view...) into a direct download link
function formatDriveDownloadUrl(url) {
  if (!url) return '';
  const match = url.match(/\/file\/d\/([^/]+)/);
  return match ? `https://drive.google.com/uc?export=download&id=${match[1]}` : url;
}

// Inside your blog card rendering loop:
const downloadHref = formatDriveDownloadUrl(post.pdfUrl);
const pdfButtonHtml = downloadHref
  ? `<div style="margin-top: 1rem;">
       <a href="${escapeHTML(downloadHref)}"
          target="_blank"
          rel="noopener noreferrer"
          class="btn-primary"
          style="display:inline-flex; align-items:center; gap:0.45rem; text-decoration:none;">
         📥 ${escapeHTML(post.pdfLabel || 'Download PDF')}
       </a>
     </div>`
  : '';
