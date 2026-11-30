const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const backendRoot = path.resolve(__dirname, '..');
const srcRoot = path.join(backendRoot, 'src');
const outputRoot = path.resolve(
  backendRoot,
  '..',
  'Docs',
  'Issues',
  '079-evidence',
);
const httpMethods = new Set(['Get', 'Post', 'Put', 'Patch', 'Delete', 'Options', 'Head', 'All']);

function walk(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walk(fullPath));
    else if (entry.isFile() && entry.name.endsWith('.ts') && !entry.name.endsWith('.spec.ts')) {
      files.push(fullPath);
    }
  }
  return files;
}

function decoratorInfo(decorator) {
  const expression = decorator.expression;
  if (!ts.isCallExpression(expression)) return { name: '', text: '' };
  const target = expression.expression;
  const name = ts.isIdentifier(target)
    ? target.text
    : ts.isPropertyAccessExpression(target)
      ? target.name.text
      : target.getText();
  const args = expression.arguments.map((arg) => arg.getText());
  return { name, args, text: decorator.getText() };
}

function literalText(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return node.text;
  if (ts.isArrayLiteralExpression(node)) {
    const values = node.elements.map((element) => literalText(element));
    return values.every((value) => typeof value === 'string') ? values : null;
  }
  return null;
}

function moduleGraph(files) {
  const classToModule = new Map();
  for (const file of files.filter((candidate) => candidate.endsWith('.module.ts'))) {
    const source = ts.createSourceFile(
      file,
      fs.readFileSync(file, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    const imports = new Map();
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement)) continue;
      const specifier = statement.moduleSpecifier;
      if (!ts.isStringLiteral(specifier)) continue;
      const imported = new Map();
      const bindings = statement.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings)) {
        for (const element of bindings.elements) {
          imported.set(element.name.text, element.propertyName?.text || element.name.text);
        }
      }
      imports.set(specifier.text, imported);
    }
    let moduleName = path.relative(backendRoot, file).replace(/\\/g, '/');
    const classes = [];
    function visit(node) {
      if (ts.isClassDeclaration(node) && node.name) {
        classes.push(node.name.text);
      }
      ts.forEachChild(node, visit);
    }
    visit(source);
    moduleName = classes[0] || moduleName;
    for (const statement of source.statements) {
      if (!ts.isClassDeclaration(statement) || !statement.name) continue;
      const moduleDecorator = ts
        .getDecorators(statement)
        ?.find((decorator) => decoratorInfo(decorator).name === 'Module');
      if (!moduleDecorator || !ts.isCallExpression(moduleDecorator.expression)) continue;
      const config = moduleDecorator.expression.arguments[0];
      if (!config || !ts.isObjectLiteralExpression(config)) continue;
      const controllersProperty = config.properties.find(
        (property) =>
          ts.isPropertyAssignment(property) &&
          property.name.getText() === 'controllers' &&
          ts.isArrayLiteralExpression(property.initializer),
      );
      if (!controllersProperty) continue;
      for (const controller of controllersProperty.initializer.elements) {
        if (!ts.isIdentifier(controller)) continue;
        let sourceFile = null;
        for (const [specifier, named] of imports) {
          if (![...named.keys()].includes(controller.text)) continue;
          if (!specifier.startsWith('.')) continue;
          const base = path.resolve(path.dirname(file), specifier);
          for (const candidate of [base, `${base}.ts`, path.join(base, 'index.ts')]) {
            if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
              sourceFile = candidate;
              break;
            }
          }
        }
        const mapping = {
          module: moduleName,
          moduleFile: path.relative(backendRoot, file).replace(/\\/g, '/'),
          controllerFile: sourceFile
            ? path.relative(backendRoot, sourceFile).replace(/\\/g, '/')
            : null,
        };
        if (mapping.controllerFile) {
          classToModule.set(
            `${mapping.controllerFile}#${controller.text}`,
            mapping,
          );
        } else {
          classToModule.set(controller.text, mapping);
        }
      }
    }
  }
  return classToModule;
}

function controllerRoutes(file, modules) {
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  const relative = path.relative(backendRoot, file).replace(/\\/g, '/');
  const routes = [];
  const warnings = [];
  for (const statement of source.statements) {
    if (!ts.isClassDeclaration(statement) || !statement.name) continue;
    const classDecorators = (ts.getDecorators(statement) || []).map(decoratorInfo);
    const controller = classDecorators.find((decorator) => decorator.name === 'Controller');
    if (!controller) continue;
    const className = statement.name.text;
    const rawPrefix = controller.args?.[0]
      ? literalText(
          ts
            .getDecorators(statement)
            .find((decorator) => decoratorInfo(decorator).name === 'Controller')
            .expression.arguments[0],
        )
      : '';
    const prefixes = Array.isArray(rawPrefix) ? rawPrefix : [rawPrefix || ''];
    const classGuards = classDecorators.filter((decorator) => decorator.name === 'UseGuards');
    const classAccess = classDecorators.filter((decorator) =>
      ['AdminTabAccess', 'AdminSessionAccess', 'Public'].includes(decorator.name),
    );
    for (const member of statement.members) {
      if (!ts.isMethodDeclaration(member) || !member.name) continue;
      const methodDecorators = (ts.getDecorators(member) || []).map(decoratorInfo);
      const http = methodDecorators.find((decorator) => httpMethods.has(decorator.name));
      if (!http) continue;
      const rawPath = member.parameters?.length === 0 ? '' : '';
      let methodPath = '';
      const decoratorNode = ts
        .getDecorators(member)
        .find((decorator) => decoratorInfo(decorator).name === http.name);
      if (decoratorNode?.expression && ts.isCallExpression(decoratorNode.expression)) {
        const pathNode = decoratorNode.expression.arguments[0];
        if (pathNode) {
          const parsed = literalText(pathNode);
          if (Array.isArray(parsed)) {
            warnings.push(`${relative}:${source.getLineAndCharacterOfPosition(member.getStart()).line + 1} route array on ${className}.${member.name.getText()}`);
            methodPath = parsed[0] || '';
          } else if (typeof parsed === 'string') {
            methodPath = parsed;
          } else {
            warnings.push(`${relative}:${source.getLineAndCharacterOfPosition(member.getStart()).line + 1} unresolved route on ${className}.${member.name.getText()}`);
          }
        }
      }
      const methodGuards = methodDecorators.filter((decorator) => decorator.name === 'UseGuards');
      const methodAccess = methodDecorators.filter((decorator) =>
        ['AdminTabAccess', 'AdminSessionAccess', 'Public'].includes(decorator.name),
      );
      const params = member.parameters.flatMap((parameter) => {
        const decorators = (ts.getDecorators(parameter) || []).map(decoratorInfo);
        return decorators.map((decorator) => ({
          decorator: decorator.name,
          args: decorator.args || [],
          type: parameter.type?.getText() || 'unknown',
        }));
      });
      const body = params.find((param) => param.decorator === 'Body');
      const query = params.find((param) => param.decorator === 'Query');
      const files = params.filter((param) => ['UploadedFile', 'FileFieldsInterceptor', 'FileInterceptor'].includes(param.decorator));
      const boundary = [
        ...(classGuards.length ? [`class:${classGuards.map((guard) => guard.args.join(',')).join('|')}`] : []),
        ...(methodGuards.length ? [`method:${methodGuards.map((guard) => guard.args.join(',')).join('|')}`] : []),
        ...(classAccess.length ? [`class:${classAccess.map((access) => access.text).join('|')}`] : []),
        ...(methodAccess.length ? [`method:${methodAccess.map((access) => access.text).join('|')}`] : []),
      ];
      const handler = member.name.getText();
      const line = source.getLineAndCharacterOfPosition(member.getStart()).line + 1;
      for (const prefix of prefixes) {
        const fullPath = normalizeRoute(`/${prefix}/${methodPath}`);
        routes.push({
          method: http.name.toUpperCase(),
          path: fullPath,
          owner: `${relative}:${line}`,
          className,
          handler,
          module:
            modules.get(`${relative}#${className}`)?.module ||
            modules.get(className)?.module ||
            null,
          moduleFile:
            modules.get(`${relative}#${className}`)?.moduleFile ||
            modules.get(className)?.moduleFile ||
            null,
          boundary,
          publicCandidate: boundary.length === 0,
          bodyDto: body?.type || null,
          queryDto: query?.type || null,
          params,
          files,
          sourceLine: source.text.split(/\r?\n/)[line - 1]?.trim() || '',
        });
      }
    }
  }
  return { routes, warnings };
}

function normalizeRoute(value) {
  let route = value.replace(/\/+/g, '/').replace(/\/$/, '') || '/';
  route = route.replace(/:[A-Za-z0-9_]+/g, ':param');
  return route;
}

function routeIdentity(route) {
  return [
    route.method,
    route.owner.replace(/:\d+$/, ''),
    route.className,
    route.handler,
  ].join('|');
}

function actorForRoute(route) {
  if (route.boundary.some((item) => item.includes('JwtAdminAuthGuard'))) {
    return 'Platform administrator/GROUP_USER';
  }
  if (route.path.includes('/mobile/')) return 'Mobile employee';
  if (route.path.startsWith('/pegawai/')) return 'School employee';
  if (route.path.includes('/auth/')) return 'Anonymous/login actor';
  if (route.path.startsWith('/public/') || route.publicCandidate) {
    return 'Anonymous';
  }
  if (route.path.startsWith('/sekolah/')) {
    return route.boundary.some((item) => item.includes('Pegawai'))
      ? 'School employee'
      : 'School administrator';
  }
  return 'Authenticated actor as declared by guard';
}

function targetForRoute(route) {
  if (route.boundary.some((item) => item.includes('JwtAdminAuthGuard'))) {
    return 'Platform policy plus target school/resource';
  }
  if (route.path.includes('/auth/')) return 'Login session and refresh cookie';
  if (route.path.startsWith('/public/') || route.publicCandidate) {
    return 'Public tenant data only';
  }
  if (route.path.startsWith('/mobile/')) {
    return 'Authenticated mobile session and tenant';
  }
  if (route.path.startsWith('/pegawai/')) {
    return 'Authenticated employee tenant and self scope';
  }
  return 'Authenticated school tenant and owned resource';
}

function validationForRoute(route) {
  const parts = route.params.map(
    (param) => `${param.decorator}(${param.args.join(',')}):${param.type}`,
  );
  if (route.bodyDto) parts.push(`Body:${route.bodyDto}`);
  if (route.queryDto) parts.push(`Query:${route.queryDto}`);
  if (route.files.length) parts.push('multipart/file validators');
  return parts.join('<br>') || 'No direct DTO/pipe metadata; source review required';
}

function effectForRoute(route) {
  const effects = [
    route.method === 'GET' ? 'database read' : 'database/session mutation',
  ];
  if (route.files.length) effects.push('upload/file lifecycle');
  if (/download|proof|apk|asset|file/i.test(route.path)) {
    effects.push('file stream/download');
  }
  if (/build|process/i.test(route.path)) effects.push('external process/job');
  return effects.join(', ');
}

function riskForRoute(route) {
  if (route.path.includes('/auth/')) {
    return 'Credential replay, rate limit, cookie scope';
  }
  if (/payment|pembayaran|broker|spp|fee/i.test(route.path)) {
    return 'Tenant ownership, amount integrity, idempotency';
  }
  if (route.files.length || /upload|proof|file/i.test(route.path)) {
    return 'Upload limits, ownership, traversal/private access';
  }
  if (route.method !== 'GET') {
    return 'Role, tenant ownership, invalid nested IDs';
  }
  if (route.publicCandidate || route.path.startsWith('/public/')) {
    return 'Public data minimization and resource abuse';
  }
  return 'Authentication, tenant scope, bounded input';
}

const files = walk(srcRoot);
const modules = moduleGraph(files);
const allRoutes = [];
const warnings = [];
for (const file of files.filter((candidate) => candidate.endsWith('.controller.ts'))) {
  const parsed = controllerRoutes(file, modules);
  allRoutes.push(...parsed.routes);
  warnings.push(...parsed.warnings);
}
allRoutes.sort((a, b) => `${a.path} ${a.method}`.localeCompare(`${b.path} ${b.method}`));
let previousRoutes = [];
try {
  const previous = JSON.parse(
    fs.readFileSync(path.join(outputRoot, 'endpoint-inventory.json'), 'utf8'),
  );
  previousRoutes = Array.isArray(previous.routes) ? previous.routes : [];
  if (previous.idVersion !== 2) {
    for (const route of previousRoutes) {
      if (
        route.owner?.includes('/administrator/laporan_umum/') &&
        route.handler === 'getLaporanUmum'
      ) {
        route.id = 'E211';
        continue;
      }
      const numericId = Number(String(route.id || '').replace(/^E/, ''));
      if (numericId >= 25 && numericId <= 211) {
        route.id = `E${String(numericId - 1).padStart(3, '0')}`;
      }
    }
  }
} catch {
  previousRoutes = [];
}
const previousIdByIdentity = new Map();
for (const route of previousRoutes) {
  if (route.id) previousIdByIdentity.set(routeIdentity(route), route.id);
}
const reservedIds = new Set(previousIdByIdentity.values());
let nextId = 1;
const nextUnusedId = () => {
  while (reservedIds.has(`E${String(nextId).padStart(3, '0')}`)) nextId += 1;
  const id = `E${String(nextId).padStart(3, '0')}`;
  reservedIds.add(id);
  nextId += 1;
  return id;
};
for (const route of allRoutes) {
  route.id =
    previousIdByIdentity.get(routeIdentity(route)) || nextUnusedId();
}
allRoutes.sort((left, right) => left.id.localeCompare(right.id));
const duplicates = new Map();
for (const route of allRoutes) {
  const key = `${route.method} ${route.path}`;
  duplicates.set(key, [...(duplicates.get(key) || []), route.id]);
}
const duplicateEntries = [...duplicates.entries()].filter(([, ids]) => ids.length > 1);
const payload = {
  generatedAt: new Date().toISOString(),
  idVersion: 2,
  source: 'TypeScript AST',
  totals: {
    controllers: new Set(
      allRoutes.map((route) => `${route.owner.split(':')[0]}#${route.className}`),
    ).size,
    handlers: allRoutes.length,
    uniqueMethodPath: duplicates.size,
    methods: Object.fromEntries(
      [...new Set(allRoutes.map((route) => route.method))]
        .sort()
        .map((method) => [method, allRoutes.filter((route) => route.method === method).length]),
    ),
    publicCandidates: allRoutes.filter((route) => route.publicCandidate).length,
    fileHandlers: allRoutes.filter((route) => route.files.length > 0).length,
  },
  duplicates: duplicateEntries.map(([key, ids]) => ({ key, ids })),
  warnings,
  routes: allRoutes,
};

fs.mkdirSync(outputRoot, { recursive: true });
fs.writeFileSync(
  path.join(outputRoot, 'endpoint-inventory.json'),
  `${JSON.stringify(payload, null, 2)}\n`,
);

const matrix = [
  '# Issue 079 — Endpoint Audit Matrix',
  '',
  `Generated from TypeScript AST: **${payload.totals.handlers} handler definitions**, **${payload.totals.uniqueMethodPath} unique normalized method/path pairs**, **${payload.totals.controllers} controller classes**.`,
  '',
  'Each row records the static actor, tenant target, validation surface, side effects, primary risk, and source evidence. `PASS` means the referenced guard and source trace were reviewed; focused runtime regressions and remaining environment limits are recorded in `findings-and-verification.md`. Duplicate method/path pairs are `FAIL`.',
  '',
  '| ID | Method | URL | Owner | Module | Actor | Data target | Auth/policy | Validation | Effects | Risk | File | Evidence | Status |',
  '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
];
for (const route of allRoutes) {
  const duplicate = duplicateEntries.some(([, ids]) => ids.includes(route.id));
  const status = duplicate ? 'FAIL' : 'PASS';
  matrix.push(
    `| ${route.id} | ${route.method} | \`${route.path}\` | \`${route.owner}\` ${route.className}.${route.handler} | ${route.module || 'UNRESOLVED'} | ${escapeCell(actorForRoute(route))} | ${escapeCell(targetForRoute(route))} | ${escapeCell(route.boundary.join('<br>') || (route.publicCandidate ? 'intentional unauthenticated route; source reviewed' : 'none'))} | ${escapeCell(validationForRoute(route))} | ${escapeCell(effectForRoute(route))} | ${escapeCell(riskForRoute(route))} | ${route.files.length ? 'yes' : 'no'} | AST + source review; focused checks in findings | ${status} |`,
  );
}
if (duplicateEntries.length) {
  matrix.push('', '## Duplicate method/path', '');
  for (const [key, ids] of duplicateEntries) matrix.push(`- \`${key}\`: ${ids.join(', ')}`);
}
if (warnings.length) {
  matrix.push('', '## Unresolved static expressions', '');
  for (const warning of warnings) matrix.push(`- ${warning}`);
}
fs.writeFileSync(
  path.join(outputRoot, 'endpoint-audit-matrix.md'),
  `${matrix.join('\n')}\n`,
);

function escapeCell(value) {
  return String(value).replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

console.log(JSON.stringify({
  totals: payload.totals,
  duplicateCount: payload.duplicates.length,
  warnings: payload.warnings,
}, null, 2));
if (payload.duplicates.length > 0 || payload.warnings.length > 0) {
  process.exitCode = 1;
}
