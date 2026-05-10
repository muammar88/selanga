const fs = require('fs');
const path = require('path');

const targetDir = path.join(__dirname, 'src', 'modules', 'Sekolah');

function processDir(dir) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      if (file !== 'components') {
        processDir(fullPath);
      }
    } else if (file.endsWith('.vue')) {
      processFile(fullPath);
    }
  }
}

function processFile(filePath) {
  if (filePath.includes('Ringkasan.vue')) return;

  let content = fs.readFileSync(filePath, 'utf8');
  let originalContent = content;

  // We find the header block by looking for <h1 class="text-3xl...
  const h1MatchRegex = /<h1 class="text-3xl[^"]*">([\s\S]*?)<\/h1>/;
  const h1MatchGlobal = content.match(h1MatchRegex);
  
  if (!h1MatchGlobal) {
    console.log(`Skipping ${path.basename(filePath)} (No h1 header found)`);
    return;
  }

  // We will process text from 100 chars before the h1 up to 300 chars after it
  const h1Index = content.indexOf(h1MatchGlobal[0]);
  const startIdx = Math.max(0, h1Index - 200);
  const endIdx = h1Index + 500;
  
  let searchSpace = content.substring(startIdx, endIdx);

  // 1. Replace the first <h1 class="...">...</h1> with new classes
  // We need to keep the inner text.
  let h1Match = searchSpace.match(/<h1[^>]*>([\s\S]*?)<\/h1>/);
  if (h1Match) {
    let title = h1Match[1].trim();
    let newH1 = `<h1 class="text-3xl font-black text-[#0f2155] dark:text-white mb-2 uppercase tracking-tight font-semibold">\n        ${title}\n      </h1>`;
    searchSpace = searchSpace.replace(h1Match[0], newH1);
  }

  // 2. Replace the first <p class="...">...</p> with new classes
  let pMatch = searchSpace.match(/<p[^>]*>([\s\S]*?)<\/p>/);
  if (pMatch) {
    let subtitle = pMatch[1].trim();
    let newP = `<p class="text-xs text-gray-400 font-medium uppercase tracking-[0.2em]">\n        ${subtitle}\n      </p>`;
    searchSpace = searchSpace.replace(pMatch[0], newP);
  }

  // 3. Replace mb-6 or mb-8 with mb-10 in the first div containing the h1 (which is usually the header wrapper or its parent)
  // To avoid breaking random divs, we look for mb-6 or mb-8 in the searchSpace before the h1
  // A simple replace is fine since this is near the header
  searchSpace = searchSpace.replace(/class="([^"]*)mb-[468]([^"]*)"/i, (match, p1, p2) => {
      return `class="${p1}mb-10${p2}"`;
  });

  // Put back into content
  content = content.substring(0, startIdx) + searchSpace + content.substring(endIdx);

  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated ${path.basename(filePath)}`);
  } else {
    console.log(`No changes made to ${path.basename(filePath)}`);
  }
}

processDir(targetDir);
console.log('Done!');
