
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const base = path.resolve("src/screens/admin");
const backupRoot = path.resolve(".expo58-routeprop-backup");

let changed = 0;

function visit(dir) {
    for (const entry of fs.readdirSync(dir, {
        withFileTypes: true,
    })) {
        const file = path.join(dir, entry.name);

        if (entry.isDirectory()) {
            visit(file);
        } else if (
            entry.isFile() &&
            /\.tsx?$/.test(entry.name)
        ) {
            fix(file);
        }
    }
}

function fix(file) {
    const original = fs.readFileSync(file, "utf8");

    const tree = ts.createSourceFile(
        file,
        original,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX
    );

    const edits = [];
    let needsRouteImport = false;
    let alreadyImportsRoute = false;

    for (const node of tree.statements) {
        if (
            !ts.isImportDeclaration(node) ||
            !ts.isStringLiteral(node.moduleSpecifier)
        ) {
            continue;
        }

        const moduleName = node.moduleSpecifier.text;
        const clause = node.importClause;
        const named = clause?.namedBindings;

        if (!named || !ts.isNamedImports(named)) {
            continue;
        }

        const hasRoute = named.elements.some(
            (part) =>
                (part.propertyName?.text ??
                    part.name.text) === "RouteProp"
        );

        if (!hasRoute) continue;

        if (moduleName === "@react-navigation/native") {
            alreadyImportsRoute = true;
            continue;
        }

        if (
            moduleName !==
            "@react-navigation/native-stack"
        ) {
            continue;
        }

        needsRouteImport = true;

        const kept = named.elements.filter(
            (part) =>
                (part.propertyName?.text ??
                    part.name.text) !== "RouteProp"
        );

        const kind = clause.isTypeOnly
            ? "import type"
            : "import";

        const defaultPart = clause.name
            ? `${clause.name.text}${kept.length ? ", " : ""}`
            : "";

        const from = node.moduleSpecifier.getText(tree);

        const replacement = kept.length
            ? `${kind} ${defaultPart}{ ${kept
                .map((part) => part.getText(tree))
                .join(", ")} } from ${from};`
            : clause.name
                ? `${kind} ${clause.name.text} from ${from};`
                : "";

        edits.push({
            start: node.getStart(tree),
            end: node.getEnd(),
            text: replacement,
        });
    }

    if (!needsRouteImport) return;

    if (!alreadyImportsRoute) {
        edits.push({
            start: 0,
            end: 0,
            text:
                'import type { RouteProp } from "@react-navigation/native";\n',
        });
    }

    edits.sort(
        (a, b) =>
            b.start - a.start ||
            (b.end - b.start) - (a.end - a.start)
    );

    let updated = original;

    for (const edit of edits) {
        updated =
            updated.slice(0, edit.start) +
            edit.text +
            updated.slice(edit.end);
    }

    if (updated !== original) {
        const backup = path.join(
            backupRoot,
            path.relative(process.cwd(), file)
        );

        fs.mkdirSync(path.dirname(backup), {
            recursive: true,
        });

        fs.copyFileSync(file, backup);
        fs.writeFileSync(file, updated, "utf8");

        changed++;

        console.log(
            "Fixed:",
            path.relative(process.cwd(), file)
        );
    }
}

if (!fs.existsSync(base)) {
    console.error("Missing directory:", base);
    process.exit(1);
}

visit(base);

console.log(
    `Updated ${changed} files. Run: npx tsc --noEmit`
);
