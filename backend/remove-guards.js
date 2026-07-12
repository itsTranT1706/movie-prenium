const fs = require('fs');
const path = require('path');

function walkDir(dir, callback) {
  fs.readdirSync(dir).forEach((f) => {
    let dirPath = path.join(dir, f);
    let isDirectory = fs.statSync(dirPath).isDirectory();
    isDirectory ? walkDir(dirPath, callback) : callback(path.join(dir, f));
  });
}

walkDir('src', function (filePath) {
  if (
    filePath.endsWith('.ts') &&
    !filePath.includes('auth.module.ts') &&
    !filePath.includes('roles.guard.ts') &&
    !filePath.includes('jwt-auth.guard.ts')
  ) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // Remove decorators
    content = content.replace(
      /@UseGuards\(\s*JwtAuthGuard\s*,\s*RolesGuard\s*\)\s*\n?/g,
      '',
    );
    content = content.replace(
      /@UseGuards\(\s*RolesGuard\s*,\s*JwtAuthGuard\s*\)\s*\n?/g,
      '',
    );
    content = content.replace(/@UseGuards\(\s*JwtAuthGuard\s*\)\s*\n?/g, '');
    content = content.replace(/@UseGuards\(\s*RolesGuard\s*\)\s*\n?/g, '');

    // Remove inline commented ones
    content = content.replace(/\/\/\s*@UseGuards\(.*?\)\s*\n?/g, '');

    // If UseGuards is empty like @UseGuards()
    content = content.replace(/@UseGuards\(\s*\)\s*\n?/g, '');

    // Clean up unused JwtAuthGuard and RolesGuard imports
    content = content.replace(
      /import\s*{([^}]*)}\s*from\s*['"]([^'"]+)['"];?/g,
      (match, importsStr, modulePath) => {
        let imports = importsStr.split(',').map((s) => s.trim());
        imports = imports.filter(
          (i) => i !== 'JwtAuthGuard' && i !== 'RolesGuard',
        );
        if (imports.length === 0) return '';
        return `import { ${imports.join(', ')} } from '${modulePath}';`;
      },
    );

    if (content !== original) {
      fs.writeFileSync(filePath, content);
      console.log('Updated', filePath);
    }
  }
});
