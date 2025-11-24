#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

// Dark mode replacement mappings
const replacements = [
  // Backgrounds
  [/className="([^"]*?)bg-white([^"]*?)"/g, 'className="$1bg-white dark:bg-gray-800$2"'],
  [/className="([^"]*?)bg-gray-50([^"]*?)"/g, 'className="$1bg-gray-50 dark:bg-gray-900$2"'],
  [/className="([^"]*?)bg-gray-100(?!\s*dark:)([^"]*?)"/g, 'className="$1bg-gray-100 dark:bg-gray-700$2"'],

  // Borders
  [/className="([^"]*?)border-gray-200(?!\s*dark:)([^"]*?)"/g, 'className="$1border-gray-200 dark:border-gray-700$2"'],
  [/className="([^"]*?)border-gray-300(?!\s*dark:)([^"]*?)"/g, 'className="$1border-gray-300 dark:border-gray-600$2"'],

  // Text colors
  [/className="([^"]*?)text-gray-900(?!\s*dark:)([^"]*?)"/g, 'className="$1text-gray-900 dark:text-white$2"'],
  [/className="([^"]*?)text-gray-800(?!\s*dark:)([^"]*?)"/g, 'className="$1text-gray-800 dark:text-gray-100$2"'],
  [/className="([^"]*?)text-gray-700(?!\s*dark:)([^"]*?)"/g, 'className="$1text-gray-700 dark:text-gray-200$2"'],
  [/className="([^"]*?)text-gray-600(?!\s*dark:)([^"]*?)"/g, 'className="$1text-gray-600 dark:text-gray-300$2"'],
  [/className="([^"]*?)text-gray-500(?!\s*dark:)([^"]*?)"/g, 'className="$1text-gray-500 dark:text-gray-400$2"'],
];

// Template literal replacements (for dynamic classNames)
const templateReplacements = [
  [/className=\{`([^`]*?)bg-white([^`]*?)`\}/g, 'className={`$1bg-white dark:bg-gray-800$2`}'],
  [/className=\{`([^`]*?)bg-gray-100(?!\s*dark:)([^`]*?)`\}/g, 'className={`$1bg-gray-100 dark:bg-gray-700$2`}'],
  [/className=\{`([^`]*?)text-gray-900(?!\s*dark:)([^`]*?)`\}/g, 'className={`$1text-gray-900 dark:text-white$2`}'],
  [/className=\{`([^`]*?)text-gray-600(?!\s*dark:)([^`]*?)`\}/g, 'className={`$1text-gray-600 dark:text-gray-300$2`}'],
  [/className=\{`([^`]*?)border-gray-200(?!\s*dark:)([^`]*?)`\}/g, 'className={`$1border-gray-200 dark:border-gray-700$2`}'],
];

function addDarkMode(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  // Apply string className replacements
  replacements.forEach(([pattern, replacement]) => {
    const newContent = content.replace(pattern, replacement);
    if (newContent !== content) {
      modified = true;
      content = newContent;
    }
  });

  // Apply template literal replacements
  templateReplacements.forEach(([pattern, replacement]) => {
    const newContent = content.replace(pattern, replacement);
    if (newContent !== content) {
      modified = true;
      content = newContent;
    }
  });

  if (modified) {
    fs.writeFileSync(filePath, content);
    console.log(`✓ Updated: ${filePath}`);
    return true;
  }
  return false;
}

function processDirectory(dir) {
  let totalUpdated = 0;

  function walk(directory) {
    const files = fs.readdirSync(directory);

    files.forEach(file => {
      const filePath = path.join(directory, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        walk(filePath);
      } else if (file.endsWith('.tsx') || file.endsWith('.ts')) {
        if (addDarkMode(filePath)) {
          totalUpdated++;
        }
      }
    });
  }

  walk(dir);
  return totalUpdated;
}

// Process src directory
const srcDir = path.join(__dirname, '../src');
console.log('Adding dark mode classes to components...\n');
const updated = processDirectory(srcDir);
console.log(`\n✓ Complete! Updated ${updated} files`);
