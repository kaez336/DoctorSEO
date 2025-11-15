document.addEventListener('DOMContentLoaded', function() {
  const analyzeBtn = document.getElementById('analyzeBtn');
  const resultsDiv = document.getElementById('results');
  const loadingDiv = document.getElementById('loading');
  const emptyDiv = document.getElementById('empty');
  const contentDiv = document.getElementById('content');
  const tabs = document.querySelectorAll('.tab');
  
  let analysisData = null;
  
  analyzeBtn.addEventListener('click', async () => {
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = 'Analyzing...';
    resultsDiv.style.display = 'none';
    emptyDiv.style.display = 'none';
    loadingDiv.style.display = 'block';
    
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        function: analyzePage
      });
      
      analysisData = results[0].result;
      displayResults(analysisData);
      
      loadingDiv.style.display = 'none';
      resultsDiv.style.display = 'block';
    } catch (error) {
      alert('Error analyzing page: ' + error.message);
      loadingDiv.style.display = 'none';
      emptyDiv.style.display = 'block';
    }
    
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = 'Analyze This Page';
  });
  
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      
      if (analysisData) {
        displayContent(tab.dataset.tab, analysisData);
      }
    });
  });
  
  function displayResults(data) {
    const scoreValue = document.getElementById('scoreValue');
    const scoreCircle = document.getElementById('scoreCircle');
    
    scoreValue.textContent = data.score;
    scoreCircle.style.setProperty('--score', `${data.score * 3.6}deg`);
    
    displayContent('overview', data);
  }
  
  function displayContent(tab, data) {
    contentDiv.innerHTML = '';
    
    switch(tab) {
      case 'overview':
        showOverview(data);
        break;
      case 'title':
        showTitle(data);
        break;
      case 'meta':
        showMeta(data);
        break;
      case 'jsonld':
        showJsonLd(data);
        break;
      case 'wcag':
        showWcag(data);
        break;
    }
  }
  
  function showOverview(data) {
    const html = `
      <div class="stat-grid">
        <div class="stat-card blue">
          <div class="stat-label">Title</div>
          <div class="stat-value">${data.title.length}</div>
          <div style="font-size: 10px; margin-top: 3px;">
            <span class="status-badge ${data.title.status}">
              ${data.title.status.toUpperCase()}
            </span>
          </div>
        </div>
        <div class="stat-card green">
          <div class="stat-label">Meta Tags</div>
          <div class="stat-value">${data.metaTags.count}</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-label">JSON-LD</div>
          <div class="stat-value">${data.jsonLd.count}</div>
        </div>
        <div class="stat-card yellow">
          <div class="stat-label">WCAG Score</div>
          <div class="stat-value">${data.wcag.score}</div>
        </div>
      </div>
      
      ${data.allIssues.length > 0 ? `
        <div class="issue-box">
          <div class="issue-title">🚨 Issues Found (${data.allIssues.length})</div>
          <ul class="issue-list">
            ${data.allIssues.slice(0, 5).map(issue => `<li>${issue}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
      
      ${data.allRecommendations.length > 0 ? `
        <div class="recommendation-box">
          <div class="recommendation-title">💡 Recommendations (${data.allRecommendations.length})</div>
          <ul class="recommendation-list">
            ${data.allRecommendations.slice(0, 5).map(rec => `<li>${rec}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
      
      <button class="export-btn" id="exportBtn">📥 Export Analysis (JSON)</button>
    `;
    
    contentDiv.innerHTML = html;
    
    document.getElementById('exportBtn')?.addEventListener('click', () => {
      const dataStr = JSON.stringify(data, null, 2);
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'doctor-seo-analysis.json';
      a.click();
    });
  }
  
  function showTitle(data) {
    const title = data.title;
    contentDiv.innerHTML = `
      <div class="detail-item">
        <div class="detail-label">Current Title</div>
        <div class="detail-value">${title.content || '(Not found)'}</div>
      </div>
      
      <div class="stat-grid">
        <div class="stat-card blue">
          <div class="stat-label">Length</div>
          <div class="stat-value">${title.length}</div>
        </div>
        <div class="stat-card green">
          <div class="stat-label">Status</div>
          <div class="stat-value" style="font-size: 14px;">
            <span class="status-badge ${title.status}">${title.status}</span>
          </div>
        </div>
      </div>
      
      <div class="recommendation-box">
        <div class="recommendation-title">📏 Guidelines</div>
        <ul class="recommendation-list">
          <li>Title optimal: 30-60 karakter</li>
          <li>Sertakan keyword utama di awal</li>
          <li>Buat title yang menarik dan deskriptif</li>
          <li>Hindari keyword stuffing</li>
        </ul>
      </div>
    `;
  }
  
  function showMeta(data) {
    const meta = data.metaTags;
    contentDiv.innerHTML = `
      <div class="detail-item">
        <div class="detail-label">Meta Description (${meta.description.length} chars)</div>
        <div class="detail-value">${meta.description.content || '(Not found)'}</div>
        <div style="margin-top: 5px;">
          <span class="status-badge ${meta.description.status}">${meta.description.status}</span>
        </div>
      </div>
      
      <div class="detail-item">
        <div class="detail-label">Open Graph Title</div>
        <div class="detail-value">${meta.openGraph.title || '(Not found)'}</div>
      </div>
      
      <div class="detail-item">
        <div class="detail-label">Open Graph Image</div>
        <div class="detail-value">${meta.openGraph.image || '(Not found)'}</div>
      </div>
      
      <div class="detail-item">
        <div class="detail-label">Canonical URL</div>
        <div class="detail-value">${meta.canonical.href || '(Not found)'}</div>
      </div>
      
      <div class="detail-item">
        <div class="detail-label">Viewport</div>
        <div class="detail-value">${meta.viewport.content || '(Not found)'}</div>
      </div>
    `;
  }
  
  function showJsonLd(data) {
    const jsonld = data.jsonLd;
    
    if (jsonld.count === 0) {
      contentDiv.innerHTML = `
        <div class="issue-box">
          <div class="issue-title">No JSON-LD Found</div>
          <p style="font-size: 12px; margin-top: 8px;">
            Tambahkan structured data untuk meningkatkan rich snippets di search results.
          </p>
        </div>
      `;
      return;
    }
    
    const html = jsonld.data.map((item, idx) => `
      <div class="detail-item">
        <div class="detail-label">
          Schema #${idx + 1}: ${item.type}
          ${item.valid ? 
            '<span class="status-badge good">Valid</span>' : 
            '<span class="status-badge error">Invalid</span>'}
        </div>
        <pre style="font-size: 10px; overflow-x: auto; margin-top: 8px; white-space: pre-wrap;">${JSON.stringify(item.data || {error: item.error}, null, 2)}</pre>
      </div>
    `).join('');
    
    contentDiv.innerHTML = html;
  }
  
  function showWcag(data) {
    const wcag = data.wcag;
    contentDiv.innerHTML = `
      <div class="stat-grid">
        <div class="stat-card blue">
          <div class="stat-label">Images</div>
          <div class="stat-value">${wcag.details.imagesTotal}</div>
          <div style="font-size: 10px; margin-top: 3px; color: #666;">
            ${wcag.details.imagesWithoutAlt} without alt
          </div>
        </div>
        <div class="stat-card green">
          <div class="stat-label">H1 Tags</div>
          <div class="stat-value">${wcag.details.h1Count}</div>
        </div>
        <div class="stat-card purple">
          <div class="stat-label">Headings</div>
          <div class="stat-value">${wcag.details.headingsCount}</div>
        </div>
        <div class="stat-card yellow">
          <div class="stat-label">Links</div>
          <div class="stat-value">${wcag.details.linksTotal}</div>
        </div>
      </div>
      
      <div class="detail-item">
        <div class="detail-label">Language Attribute</div>
        <div class="detail-value">
          ${wcag.details.hasLangAttribute ? 
            `✅ ${wcag.details.langValue}` : 
            '❌ Not found'}
        </div>
      </div>
      
      ${wcag.issues.length > 0 ? `
        <div class="issue-box">
          <div class="issue-title">Accessibility Issues</div>
          <ul class="issue-list">
            ${wcag.issues.map(issue => `<li>${issue}</li>`).join('')}
          </ul>
        </div>
      ` : ''}
    `;
  }
});

// Function that runs in the page context
function analyzePage() {
  const doc = document;
  
  // Analyze Title
  const analyzeTitle = () => {
    const title = doc.querySelector('title');
    const titleText = title ? title.textContent.trim() : '';
    const length = titleText.length;
    
    return {
      exists: !!title,
      content: titleText,
      length: length,
      status: length >= 30 && length <= 60 ? 'good' : length > 0 ? 'warning' : 'error',
      score: length >= 30 && length <= 60 ? 100 : length > 0 ? 50 : 0
    };
  };
  
  // Analyze Meta Tags
  const analyzeMetaTags = () => {
    const metaTags = {
      description: doc.querySelector('meta[name="description"]'),
      viewport: doc.querySelector('meta[name="viewport"]'),
      robots: doc.querySelector('meta[name="robots"]'),
      ogTitle: doc.querySelector('meta[property="og:title"]'),
      ogDescription: doc.querySelector('meta[property="og:description"]'),
      ogImage: doc.querySelector('meta[property="og:image"]'),
      canonical: doc.querySelector('link[rel="canonical"]')
    };
    
    const desc = metaTags.description?.getAttribute('content') || '';
    const issues = [];
    const recommendations = [];
    
    const descStatus = desc.length >= 120 && desc.length <= 160 ? 'good' : desc.length > 0 ? 'warning' : 'error';
    
    if (!metaTags.description) {
      issues.push('Meta description tidak ditemukan');
      recommendations.push('Tambahkan meta description 120-160 karakter');
    } else if (desc.length < 120) {
      issues.push('Meta description terlalu pendek');
    } else if (desc.length > 160) {
      issues.push('Meta description terlalu panjang');
    }
    
    if (!metaTags.viewport) {
      issues.push('Meta viewport tidak ditemukan');
      recommendations.push('Tambahkan meta viewport untuk mobile-friendly');
    }
    
    if (!metaTags.canonical) {
      issues.push('Canonical URL tidak ditemukan');
      recommendations.push('Tambahkan canonical URL');
    }
    
    if (!metaTags.ogTitle || !metaTags.ogImage) {
      issues.push('Open Graph tags tidak lengkap');
      recommendations.push('Lengkapi Open Graph tags');
    }
    
    return {
      count: doc.querySelectorAll('meta').length,
      description: {
        content: desc,
        length: desc.length,
        status: descStatus
      },
      openGraph: {
        title: metaTags.ogTitle?.getAttribute('content') || '',
        description: metaTags.ogDescription?.getAttribute('content') || '',
        image: metaTags.ogImage?.getAttribute('content') || ''
      },
      viewport: {
        content: metaTags.viewport?.getAttribute('content') || ''
      },
      canonical: {
        href: metaTags.canonical?.getAttribute('href') || ''
      },
      issues,
      recommendations
    };
  };
  
  // Analyze JSON-LD
  const analyzeJsonLd = () => {
    const scripts = Array.from(doc.querySelectorAll('script[type="application/ld+json"]'));
    const jsonLdData = [];
    const issues = [];
    const recommendations = [];
    
    scripts.forEach((script, index) => {
      try {
        const data = JSON.parse(script.textContent);
        jsonLdData.push({
          index,
          type: data['@type'] || 'Unknown',
          data: data,
          valid: true
        });
      } catch (e) {
        jsonLdData.push({
          index,
          valid: false,
          error: e.message
        });
        issues.push(`JSON-LD #${index + 1} tidak valid`);
      }
    });
    
    if (jsonLdData.length === 0) {
      issues.push('Tidak ada structured data JSON-LD');
      recommendations.push('Tambahkan structured data untuk rich snippets');
    }
    
    return {
      count: jsonLdData.length,
      data: jsonLdData,
      issues,
      recommendations,
      status: jsonLdData.length > 0 ? 'good' : 'warning'
    };
  };
  
  // Analyze WCAG
  const analyzeWCAG = () => {
    const issues = [];
    const recommendations = [];
    let score = 100;
    
    const images = Array.from(doc.querySelectorAll('img'));
    const imagesWithoutAlt = images.filter(img => !img.hasAttribute('alt'));
    
    if (imagesWithoutAlt.length > 0) {
      issues.push(`${imagesWithoutAlt.length} gambar tanpa alt text`);
      recommendations.push('Tambahkan alt text untuk semua gambar');
      score -= 15;
    }
    
    const html = doc.querySelector('html');
    if (!html?.hasAttribute('lang')) {
      issues.push('HTML lang attribute tidak ditemukan');
      recommendations.push('Tambahkan lang attribute pada <html>');
      score -= 10;
    }
    
    const h1Count = doc.querySelectorAll('h1').length;
    const headingsCount = doc.querySelectorAll('h1, h2, h3, h4, h5, h6').length;
    
    if (h1Count === 0) {
      issues.push('Tidak ada H1 ditemukan');
      recommendations.push('Tambahkan satu H1 sebagai judul utama');
      score -= 15;
    } else if (h1Count > 1) {
      issues.push(`Ditemukan ${h1Count} H1 - sebaiknya hanya satu`);
      score -= 10;
    }
    
    const links = Array.from(doc.querySelectorAll('a'));
    const linksWithoutText = links.filter(a => !a.textContent.trim() && !a.hasAttribute('aria-label'));
    
    if (linksWithoutText.length > 0) {
      issues.push(`${linksWithoutText.length} link tanpa teks`);
      score -= 10;
    }
    
    return {
      score: Math.max(0, score),
      issues,
      recommendations,
      status: score >= 80 ? 'good' : score >= 50 ? 'warning' : 'error',
      details: {
        imagesTotal: images.length,
        imagesWithoutAlt: imagesWithoutAlt.length,
        h1Count,
        headingsCount,
        linksTotal: links.length,
        linksWithoutText: linksWithoutText.length,
        hasLangAttribute: html?.hasAttribute('lang'),
        langValue: html?.getAttribute('lang') || ''
      }
    };
  };
  
  // Calculate overall score
  const calculateScore = (results) => {
    let total = 0;
    let count = 0;
    
    total += results.title.score;
    count++;
    
    total += results.metaTags.description.status === 'good' ? 100 : 50;
    count++;
    
    total += results.jsonLd.count > 0 ? 100 : 50;
    count++;
    
    total += results.wcag.score;
    count++;
    
    return count > 0 ? Math.round(total / count) : 0;
  };
  
  // Run all analyses
  const title = analyzeTitle();
  const metaTags = analyzeMetaTags();
  const jsonLd = analyzeJsonLd();
  const wcag = analyzeWCAG();
  
  const results = {
    title,
    metaTags,
    jsonLd,
    wcag,
    allIssues: [
      ...metaTags.issues,
      ...jsonLd.issues,
      ...wcag.issues
    ],
    allRecommendations: [
      ...metaTags.recommendations,
      ...jsonLd.recommendations,
      ...wcag.recommendations
    ]
  };
  
  results.score = calculateScore(results);
  
  return results;
}