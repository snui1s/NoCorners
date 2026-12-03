import { defineRule } from "@oxlint/plugins";

import type { ESTree } from "@oxlint/plugins";

const BROWSER_GLOBALS = new Set(["window", "document", "localStorage", "sessionStorage", "navigator"]);
const HOOK_NAME = /^use[A-Z0-9]/;
const HANDLER_NAME = /^on[A-Z]/;
// APIs that only exist on the client even though their names are not hooks.
const CLIENT_ONLY_CALLS = new Set(["createContext"]);

/** Disallow the "use client" directive in files that use nothing which needs the browser. */
export const noUnneededUseClientRule = defineRule({
	meta: {
		type: "suggestion",
		docs: { description: "Disallow \"use client\" in files without hooks, event handlers or browser APIs." },
		messages: {
			unneeded:
				'This file has "use client" but uses no hooks, event handlers or browser APIs. Remove it so the component stays a server component.',
		},
		schema: [],
	},
	createOnce(context) {
		let needsClient = false;
		return {
			before() {
				needsClient = false;
			},
			CallExpression(node) {
				if (node.callee.type === "Identifier" && (HOOK_NAME.test(node.callee.name) || CLIENT_ONLY_CALLS.has(node.callee.name))) {
					needsClient = true;
				}
				if (
					node.callee.type === "MemberExpression" &&
					node.callee.property.type === "Identifier" &&
					(HOOK_NAME.test(node.callee.property.name) || CLIENT_ONLY_CALLS.has(node.callee.property.name))
				) {
					needsClient = true;
				}
			},
			// <motion.div> and similar compound components come from client libraries.
			JSXOpeningElement(node) {
				if (node.name.type === "JSXMemberExpression") needsClient = true;
			},
			JSXAttribute(node) {
				if (node.name.type === "JSXIdentifier" && HANDLER_NAME.test(node.name.name)) needsClient = true;
			},
			Identifier(node) {
				if (BROWSER_GLOBALS.has(node.name) && node.parent.type !== "Property" && node.parent.type !== "MemberExpression") {
					needsClient = true;
				}
				if (BROWSER_GLOBALS.has(node.name) && node.parent.type === "MemberExpression" && node.parent.object === node) {
					needsClient = true;
				}
			},
			"Program:exit"(program: ESTree.Program) {
				const directive = program.body.find(
					(statement) => statement.type === "ExpressionStatement" && statement.directive === "use client",
				);
				if (directive !== undefined && !needsClient) {
					context.report({ node: directive, messageId: "unneeded" });
				}
			},
		};
	},
});
